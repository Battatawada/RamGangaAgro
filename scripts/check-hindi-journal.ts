import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { assertProductionDatabase } from "./development-branch";
import { closeDbForTests, getDb, schema } from "../src/server/db";
import { mutate } from "../src/server/admin-mutations";
import { queueHindi, finishHindi } from "../src/server/hindi-workflow";
import { type Review } from "../src/server/hindi-review";
import { translateHindi } from "../src/server/translate-hindi";

// Operator-only smoke test. Only this fixed, reviewed fixture may go live.
// Never run from CI or a web endpoint. Requires the production app role.
const slug = "journal-check-" + randomUUID();
const original = {
  slug, title: "Website check", excerpt: "A temporary test of our journal.",
  body: "We grow rice.", crop: "", byline: "Ram Ganga Naturals",
  published_on: "2021-01-01", state: "draft",
};
const edited = { ...original, title: "Website check for our farm journal",
  body: "This is a temporary website check.\n\nWe grow rice and wheat." };
const reviewed = {
  "hi-title": "वेबसाइट की जाँच · खेत की डायरी",
  "hi-excerpt": "हम अपनी डायरी के पन्ने जाँच रहे हैं।",
  "hi-body": "यह वेबसाइट की जाँच के लिए एक अस्थायी लेख है।\n\nहम धान और गेहूँ उगाते हैं।",
  "hi-byline": "राम गंगा नैचुरल्स",
};

async function page(path: string) {
  const res = await fetch("https://rgagro.me" + path, {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20000),
  });
  const html = (await res.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  return { status: res.status, html };
}

async function checkWebsite(stage: "hidden" | "English" | "both") {
  await Promise.all(["/journal", "/hi/journal"].map(async path => {
    const hindi = path.startsWith("/hi");
    const visible = stage === "both" || (!hindi && stage === "English");
    const [list, article] = await Promise.all([page(path), page(path + "/" + slug)]);
    assert.equal(list.status, 200);
    assert.equal(list.html.includes(path + "/" + slug), visible, path + " list visibility");
    const title = hindi ? reviewed["hi-title"] : edited.title;
    assert.equal(list.html.includes(title), visible, path + " title");
    assert.equal(article.html.includes(title), visible, path + " article title");
    if (stage === "hidden") {
      // Next can stream a not-found page after committing a 200.
      assert(article.status === 404 || /noindex/.test(article.html) && !article.html.includes("<article"));
    } else {
      assert.equal(article.status, 200);
      if (visible) {
        for (const p of (hindi ? reviewed["hi-body"] : edited.body).split("\n\n"))
          assert(article.html.includes(p), path + " paragraph missing");
      } else {
        assert(article.html.includes("अनुवाद अभी उपलब्ध नहीं है"));
        assert(!article.html.includes(reviewed["hi-body"].split("\n")[0]));
      }
    }
    console.log(stage, path, list.status, article.status, "verified");
  }));
}

async function run() {
  assert.deepEqual(process.argv.slice(2), ["--publish-test-post", "rgagro.me"]);
  assert.equal(process.env.NODE_ENV, "production");
  assertProductionDatabase(process.env.DATABASE_URL!, "rga_app", "pooled");
  const db = getDb();
  let id = "new";
  async function save(action: "post" | "hindi" | "delete-post", fields: Record<string, string>) {
    const form = new FormData();
    for (const [key, value] of Object.entries({ ...fields, id, operation: action })) form.set(key, value);
    const change = await db.transaction(async tx => {
      if (id !== "new") {
        const rows = await tx.execute(sql`select id from farm_posts where id=${id} and slug=${slug} for update`);
        assert.equal(rows.length, 1);
      }
      const targetId = action === "hindi" ? id : await mutate(tx, form, action);
      const job = await queueHindi(tx, action, targetId, form);
      await tx.insert(schema.auditLog).values({ action: "qa.journal." + (fields.intent ?? action), targetType: "post", targetId });
      return { targetId, job };
    });
    id = change.targetId;
    return change.job;
  }
  async function read() {
    const [row] = await db.execute<{hindi: Review; revision: number}>(sql`select hindi,revision from farm_posts where id=${id} and slug=${slug}`);
    return row;
  }
  async function translate(post: typeof original, revision: number) {
    const job = await save("post", { ...post, revision: String(revision) });
    assert(job && job.review.phase === "pending");
    assert(await finishHindi(job, translateHindi));
    const { hindi } = await read();
    console.log("Private draft", revision + 1, hindi.phase, hindi.draft);
    assert.equal(hindi.phase, "review");
    assert.equal(hindi.source.title, post.title);
    assert.equal(hindi.source.body, post.body);
    assert(!hindi.approved);
    for (const key of Object.keys(hindi.source)) assert(/[\u0900-\u097f]/.test(hindi.draft[key]));
    return hindi;
  }
  console.log("Disposable fixture", slug);
  try {
    const first = await translate(original, 0);
    const second = await translate(edited, 1);
    assert.equal(first.draft.body, "हम धान उगाते हैं।");
    assert(second.draft.body.endsWith("हम धान और गेहूँ उगाते हैं।"));
    assert.notEqual(first.draft.body, second.draft.body);
    const fields = { kind: "post", ...reviewed };
    await assert.rejects(save("hindi", { ...fields, version: first.version, intent: "approve", confirmHindi: "on" }), /changed/);
    await save("hindi", { ...fields, version: second.version, intent: "draft" });
    const { hindi } = await read();
    assert(!hindi.approved);
    assert.equal(hindi.draft.body, fields["hi-body"]);
    await assert.rejects(save("hindi", { ...fields, version: hindi.version, intent: "approve" }), /Confirm/);
    await checkWebsite("hidden");
    assert.equal(await save("post", { ...edited, state: "published", revision: "2" }), undefined);
    await checkWebsite("English");
    await save("hindi", { ...fields, version: hindi.version, intent: "approve", confirmHindi: "on" });
    assert.equal((await read()).hindi.phase, "approved");
    await checkWebsite("both");
  } finally {
    if (id !== "new") {
      await save("delete-post", { revision: String((await read()).revision), confirm: "on" });
      assert.equal(await read(), undefined);
      console.log("Removed test post and its Hindi review");
      await checkWebsite("hidden");
    }
  }
}

run().catch(error => {
  console.error(error instanceof Error ? error.message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted]") : "Check failed");
  process.exitCode = 1;
}).finally(closeDbForTests);
