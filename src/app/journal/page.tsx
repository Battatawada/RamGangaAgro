import { journalCovers } from "@/content/journal-covers";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JournalCard } from "@/components/JournalCard";
import { JournalEmpty } from "@/components/JournalEmpty";
import { publishedPosts, publicFarm } from "@/server/farm-content";

import { hreflangAlternates } from "@/content/hreflang";
import { metadataFor } from "@/content/seo";

export async function generateMetadata(): Promise<Metadata> {
  const base = metadataFor("/journal");
  if (!(await publishedPosts()).length) return base;
  const translated = (await publishedPosts(undefined, true)).length > 0;
  return { ...base, alternates: translated ? hreflangAlternates("/journal", true) : base.alternates, robots: { index: true, follow: true } };
}

export default async function JournalPage() {
  const [journalPosts, { photos }] = await Promise.all([publishedPosts(), publicFarm()]);
  return (
    <>
      <Breadcrumbs items={[{ label: "Journal" }]} path="/journal" />
      <div className="container-page section">
        <h1 className="type-h1">The journal.</h1>
        <p className="type-deck prose-measure mt-6 text-ink-muted">
          Family stories and field notes from Mamoni, Rajasthan.
        </p>

        <div className="mt-12">
          {journalPosts.length === 0 ? (
            <JournalEmpty>
              <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                <Link href="/grow" className="text-link">
                  Raktshali and wheat grown here
                </Link>
                <Link href="/our-farm/practices" className="text-link">
                  The natural farming practice
                </Link>
                <Link href="/our-farm" className="text-link">
                  Our farm
                </Link>
                <Link href="/follow" className="text-link">
                  First-harvest waitlist
                </Link>
              </p>
            </JournalEmpty>
          ) : (
            <ul className="grid list-none gap-8 p-0">
              {journalPosts.map((post) => {
                const photo = photos.find(p => p.slot === journalCovers.get(post.slug));
                return (
                <li key={post.slug}>
                  <JournalCard
                    title={post.title}
                    href={`/journal/${post.slug}`}
                    date={post.date}
                    kind={post.kind}
                    excerpt={post.excerpt}
                    media={photo ? { src: "/farm-photo/" + photo.slot, alt: photo.description } : null}
                  />
                </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
