import "server-only";
import { cache } from "react";
import { sql } from "drizzle-orm";
import type { JournalPost } from "@/content/journal";
import { getDb } from "./db";
import { defaults, type Section } from "./farm-fields";

export type SettingsRow = {
  section: Section;
  fields: Record<string, string>;
  revision: number;
  modified: string;
};
export type Photo = { slot: string; description: string; version?: string };
export type PostRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  byline: string;
  published_on: string;
  published: boolean;
  crop: string;
  revision: number;
};

export function contentEnabled() {
  return (
    process.env.SITE_CONTENT_ENABLED === "true" ||
    process.env.ADMIN_UI_ENABLED === "true"
  );
}

export const publicFarm = (hindi = false) => readFarm(hindi);
const readFarm = cache(async (hindi: boolean) => {
  const result = {
    business: { ...defaults.business },
    farm: { ...defaults.farm },
    policy: { ...defaults.policy },
    photos: [] as Photo[],
    policyDate: "",
  };
  if (!contentEnabled()) return result;
  const db = getDb();
  const [settings, photos] = await Promise.all([
    db.execute<SettingsRow>(sql`select section,
      ${hindi ? sql`(case section
        when 'farm' then case when fields->>'founded' ~ '^[0-9]{4}$' then jsonb_build_object('founded',fields->>'founded') else '{}'::jsonb end
        when 'policy' then fields - array['terms','privacy','retention']
        else fields - array['legalName','entity','postalAddress','responseTime'] end) || coalesce(hindi->'approved','{}'::jsonb)` : sql`fields`} as fields, revision,
      to_char(updated_at at time zone 'Asia/Kolkata','DD FMMonth YYYY') as modified
      from farm_settings where section in ('business','farm','policy')`),
    db.execute<Photo>(
      sql`select slot, (extract(epoch from updated_at)*1000)::bigint::text as version, ${hindi ? sql`coalesce(hindi->'approved'->>'description','मामोनी के खेत की तस्वीर')` : sql`description`} as description from farm_photos order by slot`,
    ),
  ]);
  for (const row of settings) {
    if (row.section === "operators" || row.section === "pricing") continue;
    Object.assign(result[row.section], row.fields);
    if (row.section === "policy") result.policyDate = row.modified;
  }
  result.photos = [...photos];
  return result;
});

export const publishedPosts = cache(
  async (slug?: string, hindi = false): Promise<JournalPost[]> => {
    if (!contentEnabled()) return [];
    const copy = hindi
      ? sql`hindi->'approved'->>'title' as title, hindi->'approved'->>'excerpt' as excerpt,
        ${slug ? sql`hindi->'approved'->>'body'` : sql`''`} as body, hindi->'approved'->>'byline' as byline`
      : sql`title, excerpt, ${slug ? sql`body` : sql`''`} as body, byline`;
    const rows = await getDb()
      .execute<PostRow>(sql`select slug, ${copy}, crop,
    to_char(published_on, 'YYYY-MM-DD') as published_on from farm_posts
    where published ${hindi ? sql`and hindi->'approved'->>'title' is not null` : sql``} ${slug ? sql`and slug = ${slug}` : sql``} order by published_on desc, slug`);
    return rows.map((row) => ({
      slug: row.slug,
      title: row.title,
      excerpt: row.excerpt,
      byline: row.byline,
      body: row.body.split(/\n\s*\n/),
      date: row.published_on,
      kind: "note",
      mediaId: null,
      cropSlugs: row.crop ? [row.crop] : [],
    }));
  },
);
