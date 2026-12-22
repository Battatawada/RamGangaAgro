import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "drizzle-orm";
import { adminActor } from "@/server/admin-access";
import { getDb } from "@/server/db";
import { slots } from "@/server/farm-fields";
import { reviewLabels, type Review } from "@/server/hindi-review";
import { Editor } from "../Editor";
import { Refresh } from "./Refresh";

type Row = {
  kind: "post" | "photo" | "settings";
  id: string;
  name: string;
  published: boolean;
  phase: Review["phase"];
  hindi: Review;
};

const status = { approved: "Approved", pending: "Translating", failed: "Needs attention", review: "Awaiting review" };

function label(row: Row) {
  if (row.kind === "post") return row.name;
  if (row.kind === "photo") return slots[row.id as keyof typeof slots] + " photo";
  return row.id === "farm" ? "Farm and crops" : row.id === "policy" ? "Policies" : "Business details";
}

async function load(item?: string) {
  // Avoid returning article bodies or image bytes when browsing the queue.
  const columns = item ? sql`hindi` : sql`null as hindi`;
  return getDb().execute<Row>(sql`
    with items as (
      select 'post' kind, id::text, title as name, published, hindi from farm_posts
      union all select 'settings', section, section, true, hindi from farm_settings
        where section in ('farm','policy','business')
      union all select 'photo', slot, slot, true, hindi from farm_photos
    )
    select kind,id,name,published,hindi->>'phase' as phase,${columns}
    from items where hindi is not null
    ${item ? sql`and kind || '-' || id = ${item}` : sql``}
    order by (items.hindi->>'phase' = 'approved'), kind, name`);
}

function ReviewEditor({ row }: { row: Row }) {
  const { source, approved, draft, phase, version } = row.hindi;
  const labels = reviewLabels[row.kind === "settings" ? row.id : row.kind];
  const removed = Object.keys(approved ?? {}).filter(k => !(k in source));
  const busy = phase === "pending";
  return <>
    <Link href="/admin/hindi" className="text-link">← Hindi review</Link>
    <h1 className="type-h1 mt-6">{label(row)}</h1>
    <p role="status" className="my-5">{status[phase]} · {!row.published ? "This journal post is private. Approved Hindi will appear when the English post is published."
      : approved ? "The approved version stays public until you approve a replacement." : "Hindi will appear after approval."}</p>
    {busy && <Refresh />}
    {!busy && <p className="my-5 text-ink-muted">Compare each draft with the English text, especially names, quantities and dates. Automatic translations can make mistakes.</p>}
    {phase === "failed" && <p role="alert">Automatic translation stopped. Retry or fill in the missing fields yourself.</p>}
    <Editor key={version} operation="hindi" id={row.id} label="Save Hindi draft">
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="kind" value={row.kind} />
      {(phase === "failed" || busy) && <button name="intent" value="retry" type="submit" className="btn btn-quiet justify-self-start">Retry translation</button>}
      {!busy && <>
        {Object.entries(source).map(([key, text]) => (
          <section className="grid gap-5 border-t border-line py-6 md:grid-cols-2" key={key}>
            <div className="min-w-0">
              <h2 className="font-semibold">{labels[key]} · English</h2>
              <p className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words">{text}</p>
              {approved?.[key] && <details className="mt-4"><summary className="cursor-pointer text-link">Last approved Hindi</summary>
                <p lang="hi" className="mt-3 whitespace-pre-wrap break-words">{approved[key]}</p>
              </details>}
            </div>
            <label className="grid min-w-0 content-start gap-3 font-semibold">
              {labels[key]} · Hindi
              <textarea name={"hi-"+key} lang="hi" defaultValue={draft[key] ?? ""}
                className="field-input resize-y font-normal leading-loose" maxLength={160000}
                rows={Math.max(3, Math.min(18, Math.ceil(text.length / 48) + 1))} />
            </label>
          </section>
        ))}
        {removed.map(key => <p key={key}>Approval will remove the Hindi text for {labels[key]}.</p>)}
        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-6">
          <button type="submit" name="intent" value="draft" className="btn btn-quiet">Save Hindi draft</button>
          <label><input type="checkbox" name="confirmHindi" /> I’ve reviewed this Hindi text</label>
          <button type="submit" name="intent" value="approve" className="btn btn-primary">{row.published ? "Approve and publish Hindi" : "Approve for publication"}</button>
        </div>
      </>}
    </Editor>
  </>;
}

export default async function HindiReview({ searchParams }: { searchParams: Promise<{ item?: string }> }) {
  await adminActor();
  const { item } = await searchParams;
  const rows = await load(item);
  if (item && !rows.length) notFound();
  return <div className="container-page section">
    {item ? <ReviewEditor row={rows[0]} /> : <>
      <h1 className="type-h1">Hindi review</h1>
      <p className="my-5 max-w-2xl">Saving English copy prepares a private Hindi draft. Check the wording, names and numbers before approving it. You can also revise existing translations here.</p>
      {rows.some(row => row.phase === "pending") && <Refresh />}
      {!rows.length && <p>There are no translations yet.</p>}
      <ul className="mt-8">
        {rows.map(row => {
          const key = row.kind + "-" + row.id;
          return <li key={key} className="border-t border-line">
            <Link prefetch={false} href={"/admin/hindi?item="+key} className="flex flex-wrap items-center justify-between gap-4 py-5">
              <span className="text-link">{label(row)}{!row.published && " · Private post"}</span>
              <span className={row.phase === "approved" ? "text-ink-muted" : "font-semibold"}>{status[row.phase]} →</span>
            </Link>
          </li>;
        })}
      </ul>
    </>}
  </div>;
}
