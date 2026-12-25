import { permanentRedirect } from "next/navigation";
import { journalCovers } from "@/content/journal-covers";
import { HerdGallery } from "@/components/HerdGallery";
import { FarmView } from "@/components/FarmView";
import { publicFarm } from "@/server/farm-content";
import { publishedPosts } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JournalEntry } from "@/components/story/StorySections";
import { hreflangAlternates } from "@/content/hreflang";
import { pageMeta } from "@/content/meta";
import { articleStructuredData, jsonLd } from "@/content/structured-data";
import { fileContent } from "@/content/source";
import { requestNonce } from "@/server/request-nonce";

type Params = { params: Promise<{ slug: string }> };

// Rendered on the request, like every other page under the strict CSP. A slug
// with no post calls notFound() below.

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = (await publishedPosts(slug))[0];
  if (!post) {
    return { title: "Page not found", robots: { index: false, follow: true } };
  }
  const meta = pageMeta({
    title: post.title,
    description: post.excerpt,
    path: `/journal/${post.slug}`,
    type: "article",
  });
  if ((await publishedPosts(slug, true)).length) meta.alternates = hreflangAlternates(`/journal/${slug}`, true);
  return meta;
}

export default async function JournalEntryPage({ params }: Params) {
  const { slug } = await params;
  if (slug === "ganga-yamuna-and-santoshi") permanentRedirect("/journal/gir-herd");
  const post = (await publishedPosts(slug))[0];
  if (!post) notFound();

  const { photos } = await publicFarm();
  const cover = journalCovers.get(slug);
  const nonce = requestNonce(await headers());
  const relatedCrops = post.cropSlugs
    .map((slug) => fileContent.getCrop(slug))
    .filter((crop) => crop !== undefined);

  return (
    <>
      <Breadcrumbs
        items={[{ label: "Journal", href: "/journal" }, { label: post.title }]}
        path={`/journal/${post.slug}`}
      />
      {nonce ? (
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: jsonLd(
              articleStructuredData({
                title: post.title,
                excerpt: post.excerpt,
                date: post.date,
                path: `/journal/${post.slug}`,
              }),
            ),
          }}
        />
      ) : null}
      <JournalEntry
        cover={cover === "calves" ? <HerdGallery photos={photos} /> : cover && <FarmView photos={photos} slot={cover} priority />}
        title={post.title}
        date={post.date}
        byline={post.byline}
        paragraphs={post.body}
      />
      <div className="container-page pb-16">
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          {relatedCrops.map((crop) => (
            <Link key={crop.slug} href={`/grow/${crop.slug}`} className="text-link">
              {crop.name}
            </Link>
          ))}
          <Link href="/grow" className="text-link">
            What we grow
          </Link>
          <Link href="/our-farm/practices" className="text-link">
            Natural farming
          </Link>
          <Link href="/journal" className="text-link">
            The journal
          </Link>
        </p>
      </div>
    </>
  );
}
