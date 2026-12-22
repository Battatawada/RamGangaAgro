import HindiReview from "@/app/admin/hindi/page";
import type { Review } from "@/server/hindi-review";
import ShopPreview from "@/app/admin/preview/page";
import { renderToStaticMarkup } from "react-dom/server";
import AdminArea from "@/app/admin/[area]/page";
import Dashboard from "@/app/admin/page";
import { randomUUID } from "node:crypto";
import { expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";
import sharp from "sharp";
import { assertDevelopmentDatabase } from "../../scripts/development-branch";
import { loadEnvFile } from "../../scripts/load-env-file";
import { saveAdmin } from "@/app/admin/actions";
import { publicFarm, publishedPosts } from "@/server/farm-content";
import { sections, defaults, slots } from "@/server/farm-fields";
import { adminOverview } from "@/server/admin-overview";
import { GET } from "@/app/farm-photo/[slot]/route";
import { listDiscoveryPaths } from "@/content/discovery-paths";

const harness = vi.hoisted(() => ({ db: vi.fn(), tasks: [] as Array<() => Promise<void>>, failBody: false, actor: "dashboard-test" }));
vi.mock("@/server/db", () => ({ getDb: harness.db }));
vi.mock("@/server/flags", () => ({
  isEnabled: (flag: string) => flag === "ADMIN_UI_ENABLED",
}));
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({
    userId: harness.actor,
    factorVerificationAge: [0, 0],
    has: () => true,
  }),
  clerkClient: async () => ({
    users: {
      getUser: async () => ({
        publicMetadata: { role: "admin" },
        twoFactorEnabled: true,
      }),
    },
  }),
}));
vi.mock("@clerk/nextjs", () => ({
  useReverification: (action: unknown) => action,
}));
vi.mock("next/navigation", async importOriginal => ({
  ...await importOriginal<typeof import("next/navigation")>(),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("next/server", async importOriginal => ({
  ...await importOriginal<typeof import("next/server")>(),
  after: (task: () => Promise<void>) => harness.tasks.push(task),
}));
vi.mock("@/server/translate-hindi", () => ({ translateHindi: async (text: string) => {
  if (harness.failBody && text === "One\n\nTwo") throw new Error("Test failure");
  return "हिन्दी " + text;
} }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it("runs dashboard workflows against development and rolls back all changes", async () => {
  const url = loadEnvFile(".env.local").DATABASE_URL!;
  assertDevelopmentDatabase(url, "rga_app");
  vi.stubEnv("DATABASE_URL", url);
  vi.stubEnv("SITE_CONTENT_ENABLED", "true");
  const { getDb, closeDbForTests } =
    await vi.importActual<typeof import("@/server/db")>("@/server/db");
  const rollback = new Error("rollback successful test");
  const tag = "check-" + randomUUID();
  harness.actor = tag;
  async function save(
    operation: string,
    id: string,
    fields: Record<string, string> = {},
    file?: File,
  ) {
    const form = new FormData();
    for (const [key, value] of Object.entries({ operation, id, ...fields }))
      form.set(key, value);
    if (file) form.set("image", file);
    const result = await saveAdmin(form);
    if (!("saved" in result)) throw Error(operation + " " + id + " failed");
  }
  try {
    await getDb().transaction(async (tx) => {
      harness.db.mockReturnValue(tx);
      for (const section of [
        "business",
        "farm",
        "policy",
        "operators",
      ] as const) {
        const [old] = await tx.execute<{ revision: number }>(
          sql`select revision from farm_settings where section=${section}`,
        );
        const fields: Record<string, string> = {};
        for (const name of Object.keys(sections[section]))
          fields[name] = defaults[section][name] ?? "";
        if (section === "operators") fields.adminName = "private-" + tag;
        if (section === "farm") fields.story = tag;
        if (section === "business") fields.email = "farm@example.org";
        if (section === "policy") fields.minimum = "42";
        await save("settings", section, {
          ...fields,
          revision: String(old?.revision ?? 0),
        });
        const key = { business: "responseTime", policy: "terms", farm: "methods", operators: "team" }[section];
        await save("settings", section, {
          ...fields,
          [key]: tag,
          revision: String((old?.revision ?? 0) + 1),
        });
        const [row] = await tx.execute<{ matches: boolean }>(
          sql`select fields ->> ${key}::text = ${tag} as matches from farm_settings where section=${section}`,
        );
        expect(row.matches).toBe(true);
      }
      const [pricing] = await tx.execute<{ revision: number }>(
        sql`select revision from farm_settings where section='pricing'`,
      );
      await save("settings", "pricing", {
        loose: "123.45", packed: "678.90", revision: String(pricing?.revision ?? 0),
      });
      const preview = renderToStaticMarkup(await ShopPreview());
      expect(preview.includes("123.45")).toBe(true);
      expect(preview.includes("678.90")).toBe(true);
      const result = await publicFarm();
      expect(result).not.toHaveProperty("pricing");
      expect(result.farm.story).toBe(tag);
      expect(result.business.email).toBe("farm@example.org");
      expect(result.policy.minimum).toBe("42");
      expect(JSON.stringify(result).includes("private-" + tag)).toBe(false);
      const before = await adminOverview();
      const email = tag + "@example.org";
      await tx.execute(
        sql`insert into contact_messages(name,email,message) values('Farm test',${email},'Test message'),('Farm test',${email},'[Wholesale enquiry]')`,
      );
      const inbox = await tx.execute<{ id: string }>(
        sql`select id from farm_inbox(${harness.actor},0) where email=${email}`,
      );
      expect(inbox.length).toBe(2);
      for (const item of inbox) {
        for (const [index, status] of [
          "in_progress",
          "replied",
          "archived",
          "new",
        ].entries()) {
          await save("enquiry", item.id, {
            status,
            note: tag,
            revision: String(index + 1),
          });
          const [progress] = await tx.execute<{ matches: boolean }>(
            sql`select status=${status} and note=${tag} as matches from enquiry_progress where message_id=${item.id}`,
          );
          expect(progress.matches).toBe(true);
        }
      }
      const [sub] = await tx.execute<{ id: string }>(
        sql`insert into subscribers(email,consent_at,source,token_hash) values(${email},now(),'homepage',${tag}) returning id`,
      );
      const renderArea = async (area: string) => {
        const page = await AdminArea({
          params: Promise.resolve({ area }),
          searchParams: Promise.resolve({}),
        });
        const html = renderToStaticMarkup(page);
        expect(html.includes("Unable to load records")).toBe(false);
        return html;
      };
      expect(
        renderToStaticMarkup(await Dashboard()).includes("Farm dashboard"),
      ).toBe(true);
      expect((await renderArea("settings")).includes("private-" + tag)).toBe(
        true,
      );
      expect((await renderArea("enquiries")).includes(email)).toBe(true);
      expect((await renderArea("subscribers")).includes(email)).toBe(true);
      const after = await adminOverview();
      expect(after.waitlist?.total).toBe(before.waitlist!.total + 1);
      expect(after.enquiries?.total).toBe(before.enquiries!.total + 2);
      await save("unsubscribe", sub.id, { confirm: "on" });
      expect((await renderArea("subscribers")).includes("Delete record")).toBe(true);
      await save("delete-subscriber", sub.id, { confirm: "on" });
      expect((await renderArea("subscribers")).includes(email)).toBe(false);
      expect((await adminOverview()).waitlist?.total).toBe(
        before.waitlist!.total,
      );
      const post = {
        title: "Test",
        slug: tag,
        body: "One\n\nTwo",
        excerpt: "Summary",
        published_on: "2026-12-15",
        crop: "wheat",
        byline: "Test",
        state: "draft",
      };
      const reviewPage = async (item?: string) =>
        renderToStaticMarkup(await HindiReview({ searchParams: Promise.resolve({ item }) }));
      expect(await reviewPage()).not.toContain("private-" + tag);
      expect(harness.tasks).toHaveLength(4);
      for (const task of harness.tasks.splice(0)) await task();
      expect((await publicFarm(true)).farm.story).not.toBe("हिन्दी " + tag);
      await save("post", "new", post);
      const [row] = await tx.execute<{ id: string }>(
        sql`select id from farm_posts where slug=${tag}`,
      );
      expect((await renderArea("journal")).includes(tag)).toBe(true);
      expect(await publishedPosts(tag)).toHaveLength(0);
      await save("post", row.id, {
        ...post,
        revision: "1",
        title: "Edited " + tag,
        state: "published",
      });
      expect((await publishedPosts(tag))[0].title).toBe("Edited " + tag);
      expect((await publishedPosts(tag))[0].body).toEqual(["One", "Two"]);
      const readReview = async () => (await tx.execute<{hindi: Review}>(
        sql`select hindi from farm_posts where id=${row.id}`
      ))[0].hindi;
      harness.failBody = true;
      await harness.tasks.pop()!();
      harness.failBody = false;
      await harness.tasks.pop()!(); // late completion for revision 1 must lose
      const failed = await readReview();
      expect(failed.phase).toBe("failed");
      expect(failed.draft.body).toBeUndefined();
      expect(failed.draft.excerpt).toBe("हिन्दी Summary");
      expect(await reviewPage("post-" + row.id)).toContain("Retry empty fields");
      await save("hindi", row.id, { kind: "post", intent: "retry", version: failed.version, "hi-excerpt": "कहानी" });
      await harness.tasks.pop()!();
      expect((await readReview()).draft).toMatchObject({ body: "हिन्दी One\n\nTwo", excerpt: "कहानी" });
      expect((await readReview()).draft.title).toBe("हिन्दी Edited " + tag);
      expect(await reviewPage("post-" + row.id)).toContain("Approve and publish Hindi");
      expect(await publishedPosts(tag, true)).toHaveLength(0);
      const fields = { kind: "post", "hi-title": "हमारा खेत", "hi-body": "एक\n\nदो", "hi-excerpt": "कहानी", "hi-byline": "हम" };
      await save("hindi", row.id, { ...fields, intent: "draft", version: (await readReview()).version });
      expect(await publishedPosts(tag, true)).toHaveLength(0);
      await save("hindi", row.id, { ...fields, intent: "approve", version: (await readReview()).version, confirmHindi: "on" });
      expect((await publishedPosts(tag, true))[0]).toMatchObject({ title: "हमारा खेत", body: ["एक","दो"] });
      expect(await reviewPage("post-" + row.id)).toContain('href="/hi/journal/' + tag + '"');
      expect(await listDiscoveryPaths()).toContain("/journal/" + tag);
      await save("post", row.id, { ...post, revision: "2" });
      expect(await publishedPosts(tag, true)).toHaveLength(0);
      expect((await readReview()).approved?.title).toBe("हमारा खेत");
      expect(await listDiscoveryPaths()).not.toContain("/journal/" + tag);
      await save("delete-post", row.id, { revision: "3", confirm: "on" });
      expect((await renderArea("journal")).includes(tag)).toBe(false);
      for (const slot of Object.keys(slots)) {
        const photo = () =>
          GET(new Request("http://localhost/farm-photo/" + slot), {
            params: Promise.resolve({ slot }),
          });
        for (const background of ["green", "blue"]) {
          const bytes = await sharp({
            create: { width: 12, height: 8, channels: 3, background },
          })
            .png()
            .toBuffer();
          await save(
            "photo",
            slot,
            { description: tag + background },
            new File([new Uint8Array(bytes)], "test.png", { type: "image/png" }),
          );
          expect((await renderArea("photos")).includes(tag + background)).toBe(true);
          const response = await photo();
          expect(response.status).toBe(200);
          expect(
            (await sharp(await response.arrayBuffer()).metadata()).format,
          ).toBe("webp");
        }
        if (slot === "rice") {
          await harness.tasks.pop()!();
          expect(await reviewPage("photo-rice")).toContain("Approve and publish Hindi");
        }
        await save("delete-photo", slot, { confirm: "on" });
        expect((await photo()).status).toBe(404);
      }
      const [audit] = await tx.execute<{ count: number; retries: number }>(
        sql`select count(*)::int as count, count(*) filter (where action='admin.hindi.retry')::int as retries
          from audit_log where actor_clerk_user_id=${harness.actor} and action like 'admin.%'`,
      );
      expect(audit.retries).toBe(1);
      expect(audit.count).toBe(26 + 3 * Object.keys(slots).length);
      throw rollback;
    });
  } catch (error) {
    if (error !== rollback) throw error;
  } finally {
    await closeDbForTests();
    vi.unstubAllEnvs();
  }
}, 480000);
