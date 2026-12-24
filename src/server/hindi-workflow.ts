import "server-only";
import { sql } from "drizzle-orm";
import { getDb, type Database } from "./db";
import { prepareReview, revise, ReviewError, type Fields, type Review } from "./hindi-review";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Target = { kind: "settings" | "photo" | "post"; id: string };
export type Job = Target & { review: Review };

// Only these public content rows can be translated. No caller supplies SQL identifiers.
function target({ kind, id }: Target) {
  if (kind === "post") return { table: sql`farm_posts`, where: sql`id = ${id}::uuid` };
  if (kind === "photo") return { table: sql`farm_photos`, where: sql`slot = ${id}` };
  if (kind === "settings" && ["business", "farm", "policy"].includes(id))
    return { table: sql`farm_settings`, where: sql`section = ${id}` };
  throw new ReviewError("Unknown translation.");
}

async function writeReview(tx: Tx | Database, job: Job, expected?: string) {
  const { table, where } = target(job);
  const compare = expected ? sql`and hindi->>'version' = ${expected}` : sql``;
  const rows = await tx.execute(sql`update ${table} set hindi = ${JSON.stringify(job.review)}::jsonb
    where ${where} ${compare} returning 1`);
  return rows.length > 0;
}

// Called inside the same transaction as the English change.
export async function queueHindi(tx: Tx, action: string, id: string, form: FormData): Promise<Job | undefined> {
  if (action !== "post" && action !== "photo" && action !== "settings" && action !== "hindi") return;
  if (action === "settings" && !["farm","business","policy"].includes(id)) return;
  const kind = action === "hindi" ? String(form.get("kind")) : action;
  if (kind !== "post" && kind !== "settings" && kind !== "photo") throw new ReviewError("Invalid content type.");
  const { table, where } = target({ kind, id });
  const source = kind === "post"
    ? sql`jsonb_build_object('title',title,'excerpt',excerpt,'body',body,'byline',byline)`
    : kind === "photo" ? sql`jsonb_build_object('description',description)` : sql`fields`;
  const [record] = await tx.execute<{ hindi: Review | null; source: Fields }>(
    sql`select hindi, ${source} as source from ${table} where ${where} for update`);
  if (!record || (action === "hindi" && !record.hindi)) throw new ReviewError("This item was removed. Reload to continue.");
  const review = action === "hindi" && record.hindi
    ? revise(record.hindi, form, String(form.get("intent")))
    : prepareReview(kind === "settings" ? id : kind, record.source, record.hindi);
  if (!review) return;
  const job = { kind, id, review } satisfies Job;
  await writeReview(tx, job);
  return job;
}

// Inference runs after the English save commits, without holding a transaction.
export async function finishHindi(job: Job, translate: (value: string) => Promise<string>) {
  const { review } = job;
  const draft = { ...review.draft };
  let phase: Review["phase"] = "review";
  for (const [key, value] of Object.entries(review.source)) {
    if (draft[key]) continue;
    try {
      const translated = (await translate(value)).trim();
      if (!translated || translated.length > 160000) throw new Error("No translation");
      draft[key] = translated;
    } catch (error) {
      // Only log runtime codes, never the source text, draft or exception message.
      if (phase !== "failed") {
        const code = error instanceof Error && "code" in error ? String(error.code) : "";
        console.error("Hindi translation failed", {
          kind: job.kind, platform: process.platform, arch: process.arch,
          code: /^(ERR_[A-Z_]+|MODULE_NOT_FOUND|ENOENT|EACCES)$/.test(code) ? code : "INFERENCE",
        });
      }
      // Keep translating the other fields. A retry only fills missing text.
      phase = "failed";
    }
  }
  // A newer source edit, manual draft or approval wins over late results.
  const next = { ...review, draft, phase, version: crypto.randomUUID() };
  return writeReview(getDb(), { ...job, review: next }, review.version);
}
