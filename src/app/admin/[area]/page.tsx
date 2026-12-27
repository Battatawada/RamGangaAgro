import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "drizzle-orm";
import { adminActor } from "@/server/admin-access";
import { getDb } from "@/server/db";
import { auditLog } from "@/server/db/schema";
import {
  defaults,
  longFields,
  sections,
  slots,
  type Section,
} from "@/server/farm-fields";
import type { PostRow, SettingsRow, Photo } from "@/server/farm-content";
import { Editor } from "../Editor";
import Bookings from "../Bookings";
import Payments from "../Payments";

type Message = {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
  status: string;
  revision: number;
  note: string;
};
type Subscriber = {
  id: string;
  email: string;
  source: string;
  joined: string;
  left_on: string | null;
};
const titles = {
  settings: "Site details",
  photos: "Farm photos",
  journal: "Journal posts",
  enquiries: "Enquiries",
  subscribers: "Harvest waitlist",
};
const headings = {
  business: "Contact and business",
  farm: "Farm and crops",
  policy: "Policies and wholesale",
  operators: "Private operator directory",
  pricing: "Private shop prices",
};
const statuses = {
  new: "New",
  in_progress: "In progress",
  replied: "Replied",
  archived: "Archived",
};

function Settings({ rows }: { rows: SettingsRow[] }) {
  return (Object.keys(sections) as Section[]).map((section) => {
    const row = rows.find((r) => r.section === section);
    const fields = { ...defaults[section], ...row?.fields };
    return (
      <details key={section} className="border-t border-line py-6">
        <summary className="type-h3 cursor-pointer">
          {headings[section]}
        </summary>
        <p className="my-5 text-ink-muted">
          {section === "pricing"
            ? "These figures appear only in the administrator shop preview. They do not enable sales."
            : section === "operators"
            ? "Visible only to administrators. Invitations, access and MFA are managed in Clerk."
            : section === "policy"
              ? "Full notices replace the standard text. Leave blank for the built-in policy. Retention text describes your practice and does not schedule deletion."
              : "Saved fields appear publicly. Leave optional fields blank to omit them."}
        </p>
        <Editor
          operation="settings"
          id={section}
          revision={row?.revision}
          label={"Save " + headings[section].toLowerCase()}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            {Object.entries(sections[section]).map(([key, label]) => (
              <label
                key={key}
                className={
                  longFields.has(key)
                    ? "grid gap-2 sm:col-span-2"
                    : "grid gap-2"
                }
              >
                {label}
                {key === "gst" ? (
                  <select
                    name={key}
                    defaultValue={fields[key]}
                    className="field-input"
                  >
                    <option value="required">Required</option>
                    <option value="optional">Optional</option>
                  </select>
                ) : longFields.has(key) ? (
                  <textarea
                    name={key}
                    defaultValue={fields[key]}
                    rows={key === "privacy" || key === "terms" ? 10 : 4}
                    maxLength={20000}
                    className="field-input"
                  />
                ) : (
                  <input
                    name={key}
                    className="field-input"
                    defaultValue={fields[key]}
                    maxLength={300}
                    type={
                      key === "minimum"
                        ? "number"
                        : key.toLowerCase().endsWith("email")
                          ? "email"
                          : label.endsWith("URL")
                            ? "url"
                            : "text"
                    }
                    required={key === "minimum"}
                    min={1}
                  />
                )}
              </label>
            ))}
          </div>
        </Editor>
      </details>
    );
  });
}

function Post({ post }: { post?: PostRow }) {
  return (
    <details className="border-t border-line py-6">
      <summary className="type-h3 cursor-pointer break-words">
        {post
          ? (post.published ? "Published · " : "Draft · ") + post.title
          : "Write a new post"}
      </summary>
      <div className="mt-6 grid gap-8">
        {post?.published && (
          <Link className="text-link" href={"/journal/" + post.slug}>
            View public post
          </Link>
        )}
        <Editor
          id={post?.id ?? "new"}
          revision={post?.revision}
          operation="post"
          label="Save post"
        >
          <p className="text-sm text-ink-muted">Publication here controls English. Saving new text prepares a private Hindi draft. Review and approve Hindi separately.</p>
          <label>
            Title
            <input
              required
              className="field-input"
              name="title"
              defaultValue={post?.title}
              maxLength={160}
            />
          </label>
          <label>
            URL slug
            <input
              required
              className="field-input"
              name="slug"
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              placeholder="a-note-from-mamoni"
              defaultValue={post?.slug}
              maxLength={100}
            />
          </label>
          <label>
            Summary
            <textarea
              required
              className="field-input"
              name="excerpt"
              defaultValue={post?.excerpt}
              maxLength={500}
            />
          </label>
          <label>
            Post text (blank line between paragraphs)
            <textarea
              required
              className="field-input"
              rows={10}
              name="body"
              defaultValue={post?.body}
              maxLength={50000}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              Author
              <input
                required
                className="field-input"
                name="byline"
                defaultValue={post?.byline ?? "Ram Ganga Naturals"}
                maxLength={100}
              />
            </label>
            <label>
              Display date
              <input
                required
                type="date"
                className="field-input"
                name="published_on"
                defaultValue={
                  post?.published_on ??
                  new Date().toLocaleDateString("en-CA", {
                    timeZone: "Asia/Kolkata",
                  })
                }
              />
            </label>
            <label>
              Related crop
              <select
                name="crop"
                className="field-input"
                defaultValue={post?.crop}
              >
                <option value="">Whole farm</option>
                <option value="raktshali-rice">Raktshali rice</option>
                <option value="wheat">Wheat</option>
              </select>
            </label>
            <label>
              Visibility
              <select
                name="state"
                className="field-input"
                defaultValue={post?.published ? "published" : "draft"}
              >
                <option value="draft">Private draft</option>
                <option value="published">Publish immediately</option>
              </select>
            </label>
          </div>
        </Editor>
        {post && (
          <Editor
            operation="delete-post"
            id={post.id}
            revision={post.revision}
            label="Delete post"
          />
        )}
      </div>
    </details>
  );
}

async function loadArea(area: string, actor: string, offset: number) {
  const db = getDb();
  if (area === "settings") {
    const rows = await db.execute<SettingsRow>(
      sql`select section,fields,revision from farm_settings`,
    );
    return <Settings rows={rows} />;
  }
  if (area === "photos") {
    const photos = await db.execute<Photo>(
      sql`select slot,description from farm_photos`,
    );
    return (
      <>
        <p className="mb-6">
          Photos appear on Our Farm. The rice photo also appears on the homepage and rice pages. Choose a JPEG, PNG or WebP up to 25 MB. Large photos are resized automatically.
          Saving replaces the current photo.
        </p>
        <div className="grid items-start gap-8 md:grid-cols-2">
          {Object.entries(slots).map(([key, label]) => {
            const photo = photos.find((p) => p.slot === key);
            return (
              <section
                key={key}
                className="grid gap-5 border-t border-line pt-5"
              >
                <h2 className="type-h3">{label}</h2>
                {photo && (
                  <a className="text-link" href={"/farm-photo/" + key}>
                    View {photo.description}
                  </a>
                )}
                <Editor operation="photo" id={key} label="Save photo">
                  <input
                    required
                    name="image"
                    type="file"
                    aria-label={label}
                    accept="image/png,image/jpeg,image/webp"
                    className="field-input"
                  />
                  <label>
                    Image description
                    <input
                      className="field-input"
                      name="description"
                      defaultValue={photo?.description}
                      required
                      maxLength={250}
                    />
                  </label>
                </Editor>
                {photo && (
                  <Editor
                    operation="delete-photo"
                    id={key}
                    label="Remove photo"
                  />
                )}
              </section>
            );
          })}
        </div>
      </>
    );
  }
  const rows =
    area === "journal"
      ? await db.execute<PostRow>(sql`select id, slug,title,excerpt,body,byline,crop,published,revision,
        to_char(published_on,'YYYY-MM-DD') as published_on from farm_posts order by updated_at desc,id limit 21 offset ${offset}`)
      : await db.transaction(async (tx) => {
          if (area === "enquiries") {
            // The function logs this read. Do not render anything until commit.
            return tx.execute<Message>(sql`select m.*, coalesce(p.status,'new') as status, coalesce(p.revision,0) as revision, p.note
            from public.farm_inbox(${actor},${offset}) m left join enquiry_progress p on p.message_id=m.id
            order by m.created_at desc,m.id desc`);
          }
          await tx
            .insert(auditLog)
            .values({
              actorClerkUserId: actor,
              action: "subscribers.list",
              targetType: "subscribers",
              note: { offset },
            });
          return tx.execute<Subscriber>(sql`select id,email,source,
          to_char(consent_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as joined,
          to_char(unsubscribed_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as left_on
          from subscribers order by consent_at desc,id desc limit 21 offset ${offset}`);
        });
  return (
    <>
      {area === "journal" && <Post />}
      {rows.length === 0 && <p>No records on this page.</p>}
      {rows.slice(0, 20).map((row) => {
        if ("slug" in row) return <Post key={row.id} post={row} />;
        if ("message" in row)
          return (
            <details key={row.id} className="border-t border-line py-6">
              <summary className="cursor-pointer break-words">
                <strong>{row.name}</strong> ·{" "}
                {row.message.startsWith("[Wholesale enquiry]")
                  ? "Wholesale"
                  : "Contact"}{" "}
                · {statuses[row.status as keyof typeof statuses]} ·{" "}
                {new Date(row.created_at).toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}
              </summary>
              <div className="my-5 grid gap-4 break-words">
                <a
                  className="text-link"
                  href={
                    "mailto:" +
                    encodeURIComponent(row.email).replace("%40", "@")
                  }
                >
                  {row.email}
                </a>
                <p className="whitespace-pre-wrap">{row.message}</p>
              </div>
              <Editor
                operation="enquiry"
                id={row.id}
                revision={row.revision}
                label="Save enquiry"
              >
                <label>
                  Status
                  <select
                    name="status"
                    className="field-input"
                    defaultValue={row.status}
                  >
                    {Object.entries(statuses).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Private follow-up note
                  <textarea
                    name="note"
                    maxLength={2000}
                    defaultValue={row.note ?? ""}
                    className="field-input"
                  />
                </label>
              </Editor>
            </details>
          );
        return (
          <section
            key={row.id}
            className="grid gap-4 border-t border-line py-5"
          >
            <strong className="break-all">{row.email}</strong>
            <p>
              Joined {row.joined} · {row.source} ·{" "}
              {row.left_on ? "Unsubscribed " + row.left_on : "Active"}
            </p>
            {row.left_on ? (
              <Editor
                id={row.id}
                operation="delete-subscriber"
                label="Delete record"
              />
            ) : (
              <Editor id={row.id} operation="unsubscribe" label="Unsubscribe">
                <label>
                  <input required type="checkbox" name="confirm" /> Confirm
                  unsubscribe
                </label>
              </Editor>
            )}
          </section>
        );
      })}
      <nav className="mt-8 flex gap-8">
        {offset > 0 && (
          <Link
            prefetch={false}
            className="text-link"
            href={"?page=" + offset / 20}
          >
            Previous
          </Link>
        )}
        {rows.length > 20 && (
          <Link
            prefetch={false}
            className="text-link"
            href={"?page=" + (offset / 20 + 2)}
          >
            Next
          </Link>
        )}
      </nav>
    </>
  );
}

export default async function AdminArea({
  params,
  searchParams,
}: {
  params: Promise<{ area: string }>;
  searchParams: Promise<{ page?: string; stage?: string; ref?: string }>;
}) {
  const actor = await adminActor();
  const { area } = await params;
  if (area === "bookings") return <Bookings searchParams={searchParams} />;
  if (area === "payments") return <Payments reference={(await searchParams).ref} />;
  const page = Number((await searchParams).page ?? 1);
  if (
    !Object.hasOwn(titles, area) ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 100000
  )
    notFound();
  const content = await loadArea(area, actor, (page - 1) * 20).catch(() => (
    <p role="alert">
      Unable to load records. Check the database migration and inbox
      permissions, then reload.
    </p>
  ));
  return (
    <div className="container-page section">
      <h1 className="type-h1">{titles[area as keyof typeof titles]}</h1>
      <div className="mt-10 max-w-3xl">{content}</div>
    </div>
  );
}
