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
  slug: string | null;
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
      select 'post' kind, id::text, title as name, slug, published, hindi from farm_posts
      union all select 'settings', section, section, null, true, hindi from farm_settings
        where section in ('farm','policy','business')
      union all select 'photo', slot, slot, null, true, hindi from farm_photos
    )
    select kind,id,name,slug,published,hindi->>'phase' as phase,${columns}
    from items where hindi is not null
    ${item ? sql`and kind || '-' || id = ${item}` : sql``}
    order by case items.hindi->>'phase' when 'failed' then 0 when 'review' then 1 when 'pending' then 2 else 3 end, kind, name`);
}

function Status({ phase }: { phase: Row["phase"] }) {
  const tone = phase === "approved" ? "bg-green-soft text-green" :
    phase === "failed" ? "bg-raktshali-soft text-raktshali" : "bg-paper text-clay-deep";
  return <span className={"inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium " + tone}>
    <span aria-hidden className="size-1.5 rounded-full bg-current" />{status[phase]}
  </span>;
}

function ReviewEditor({ row }: { row: Row }) {
  const { source, approved, draft, phase, version } = row.hindi;
  const labels = reviewLabels[row.kind === "settings" ? row.id : row.kind];
  const removed = Object.keys(approved ?? {}).filter(k => !(k in source));
  const busy = phase === "pending";
  const publicCopy = row.published && approved;
  const fields = Object.keys(labels).filter(key => key in source);

  return <>
    <Link href="/admin/hindi" className="text-link">← Hindi review</Link>
    <h1 className="type-h2 mt-6 max-w-4xl break-words text-green">{label(row)}</h1>
    <div role="status" className="my-5 flex flex-wrap items-center gap-3 text-base">
      <Status phase={phase} />
      <span>{!row.published ? "Private post. Both languages will stay private until you publish the English post."
        : publicCopy ? (phase === "approved" ? "The approved translation is live." : "The previous translation stays live until you approve these edits.")
        : "Hindi will appear after approval."}</span>
      {publicCopy && row.slug && <a className="text-link" href={"/hi/journal/" + row.slug} target="_blank" rel="noopener">View live Hindi ↗</a>}
    </div>
    {busy && <Refresh />}
    {!busy && <p className="mb-6 text-base text-ink-muted">Read both versions side by side. Check names, quantities and dates before approving.</p>}
    {phase === "failed" && <p role="alert" className="mb-6 border-l-2 border-raktshali bg-raktshali-soft p-4 text-raktshali">
      Some fields couldn’t be translated. Type your own wording or retry the empty fields. Your corrections will be kept.
    </p>}
    <Editor key={row.kind + row.id} operation="hindi" id={row.id} label="Save Hindi draft">
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="kind" value={row.kind} />
      {busy && <details>
        <summary className="cursor-pointer text-link">Taking longer than expected?</summary>
        <p className="my-3 text-base">If the draft hasn’t appeared after five minutes, restart translation.</p>
        <button name="intent" value="retry" type="submit" className="btn btn-quiet">Retry translation</button>
      </details>}
      {!busy && <div key={version}>
        {fields.map(key => (
          <section className="grid gap-4 border-t border-line py-6 md:grid-cols-2 md:gap-10" key={key}>
            <div className="min-w-0">
              <h2 className="font-semibold text-green">{labels[key]} · English</h2>
              <p className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words pr-3 leading-relaxed">{source[key]}</p>
              {approved?.[key] && <details className="mt-4"><summary className="cursor-pointer text-link text-base">Last approved Hindi</summary>
                <p lang="hi" className="mt-3 whitespace-pre-wrap break-words font-devanagari leading-loose">{approved[key]}</p>
              </details>}
            </div>
            <label className="grid min-w-0 content-start gap-3 font-semibold text-green">
              <span>{labels[key]} · Hindi{!draft[key] && <span className="ml-2 text-sm text-raktshali">Needs text</span>}</span>
              <textarea name={"hi-"+key} lang="hi" defaultValue={draft[key] ?? ""}
                className="field-input resize-y bg-paper font-devanagari text-lg font-normal leading-loose text-ink focus:bg-paper-raised" maxLength={160000}
                rows={Math.max(2, Math.min(14, Math.ceil(source[key].length / 48) + 1))} />
            </label>
          </section>
        ))}
        {removed.map(key => <p key={key}>Approval will remove the Hindi text for {labels[key]}.</p>)}
        <div className="flex flex-wrap items-center gap-4 border-t border-line-strong bg-paper-raised py-5">
          <button type="submit" name="intent" value="draft" className="btn btn-quiet">Save Hindi draft</button>
          {phase === "failed" && <button name="intent" value="retry" type="submit" className="btn btn-quiet">Retry empty fields</button>}
          <label className="flex min-h-11 items-center gap-3 text-base md:ml-auto">
            <input className="size-5 accent-green" type="checkbox" name="confirmHindi" /> I’ve reviewed this Hindi text
          </label>
          <button type="submit" name="intent" value="approve" className="btn btn-primary">{row.published ? "Approve and publish Hindi" : "Approve for publication"}</button>
        </div>
      </div>}
    </Editor>
  </>;
}

export default async function HindiReview({ searchParams }: { searchParams: Promise<{ item?: string }> }) {
  await adminActor();
  const { item } = await searchParams;
  const rows = await load(item);
  if (item && !rows.length) notFound();
  return <div className="container-page py-10 md:py-14">
    {item ? <ReviewEditor row={rows[0]} /> : <>
      <h1 className="type-h2 text-green">Hindi review</h1>
      <p className="my-5 max-w-2xl">Save your English edits and we’ll prepare a private Hindi draft here. You decide when it goes live.</p>
      {rows.some(row => row.phase === "pending") && <Refresh />}
      {!rows.length && <p>There are no translations yet.</p>}
      <ul className="mt-8">
        {rows.map(row => {
          const key = row.kind + "-" + row.id;
          return <li key={key} className="border-t border-line">
            <Link prefetch={false} href={"/admin/hindi?item="+key} className="flex flex-wrap items-center justify-between gap-4 rounded-md px-3 py-5 transition-colors hover:bg-green-soft">
              <span className="grid min-w-0 gap-1 break-words font-medium text-green"><span className="text-sm font-normal text-ink-muted">{row.kind === "post" ? (row.published ? "Journal" : "Private post") : row.kind === "photo" ? "Photography" : "Site details"}</span>{label(row)}</span>
              <span className="flex items-center gap-4"><Status phase={row.phase} /><span aria-hidden>→</span></span>
            </Link>
          </li>;
        })}
      </ul>
    </>}
  </div>;
}
