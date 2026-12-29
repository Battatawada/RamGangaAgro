import { PhotoReel } from "@/components/PhotoReel";
import { bajraPhotos } from "@/content/bajra";
import { GrainPacks } from "@/components/RicePacks";
import { RiceGallery } from "@/components/RiceGallery";
import { publicFarm } from "@/server/farm-content";
import { publishedPosts } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FarmView } from "@/components/FarmView";
import { Brand } from "@/components/Brand";
import { HarvestStatus } from "@/components/HarvestStatus";
import { MediaFrame } from "@/components/MediaFrame";
import { mediaById, type MediaAsset } from "@/content/media";
import { publishableParagraphs } from "@/content/placeholders";
import { cropDescription, cropTitle, metadataForPath } from "@/content/seo";
import { fileContent } from "@/content/source";

type Params = { params: Promise<{ slug: string }> };

// No generateStaticParams: the strict CSP nonce makes every page render on
// the request anyway, and a prerendered shell would 500 on an unknown slug
// instead of answering 404.

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const crop = fileContent.getCrop(slug);
  if (!crop) {
    return { title: "Page not found", robots: { index: false, follow: true } };
  }
  const {farm} = await publicFarm();
  const update = slug === "bajra" ? null : slug === "wheat" ? farm.wheatStatus : farm.riceStatus;
  const path = `/grow/${crop.slug}`;
  return metadataForPath(path, {
    title: cropTitle(crop.slug, crop.name),
    description: update || cropDescription(crop.slug, crop.summary),
    absoluteTitle: true,
  });
}

function Prose({ paragraphs }: { paragraphs: string[] }) {
  return (
    <>
      {paragraphs.map((paragraph) => (
        <p key={paragraph} className="mt-4 text-ink-muted">
          {paragraph}
        </p>
      ))}
    </>
  );
}

function isAsset(value: MediaAsset | undefined): value is MediaAsset {
  return value !== undefined;
}

export default async function CropPage({ params }: Params) {
  const { slug } = await params;
  const crop = fileContent.getCrop(slug);
  if (!crop) notFound();


  const notes = (await publishedPosts()).filter(p => p.cropSlugs.includes(crop.slug));
  const { farm, photos } = await publicFarm();
  const rice = slug === "raktshali-rice" && photos.find(p => p.slot === "rice");
  const bajra = slug === "bajra";
  const wheat = crop.slug === "wheat";
  const view = (wheat ? ["wheat", "rows", "farm"] : ["grain", "farm"]).find(slot => photos.some(p => p.slot === slot));
  const update = bajra ? null : wheat ? farm.wheatStatus : farm.riceStatus;
  const season = bajra ? null : wheat ? farm.wheatSeason : farm.riceSeason;
  const siblings = fileContent.otherCrops(crop.slug);
  const photographs = crop.photographIds.map((id) => mediaById(id)).filter(isAsset);
  const field = crop.fieldMediaId ? mediaById(crop.fieldMediaId) : undefined;

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "What we grow", href: "/grow" },
          { label: crop.name },
        ]}
        path={`/grow/${crop.slug}`}
      />

      <div className="container-page crop-feature">
        <div className="crop-lead">
          {!update && crop.status ? <HarvestStatus status={crop.status} /> : null}
          <h1 className="type-h1 mt-3">{crop.name}</h1>
          {update && <p className="mt-5">{update}</p>}
          {wheat && farm.wheat && <p className="mt-4">Variety · {farm.wheat}</p>}
          {season && <p className="mt-4">Harvest · {season}</p>}
          <p className="type-deck mt-5 text-ink-muted">{crop.summary}</p>
          {!wheat && <GrainPacks crop={bajra ? "bajra" : "raktshali-rice"} />}
          <div className="mt-7 flex flex-wrap items-center gap-5">
            <Link className="btn btn-primary" href={"/book?crop="+crop.slug}>{bajra ? "Shop bajra" : wheat ? "View packs and prices" : "Book Raktshali rice"}</Link>
            <Link className="text-link" href={"/wholesale?crop=" + crop.slug + "#quote"}>Wholesale enquiry</Link>
            <Link className="text-link" href="/follow">Harvest updates</Link>
          </div>
          {crop.season ? (
            <p className="mt-4 text-ink-muted">Season: {crop.season}</p>
          ) : null}
        </div>
        {bajra ? <PhotoReel views={bajraPhotos()} product label="Whole bajra from Mamoni" /> : rice ? <RiceGallery secondary={photos.some(p => p.slot === "grain")} description={rice.description} /> : (
          view ? <FarmView photos={photos} slot={view} priority /> : <Brand compact />
        )}
      </div>

      <div className="container-page pb-16">
        {photographs.length > 0 || field?.kind === "image" ? (
          <ul className="mb-16 grid list-none gap-8 p-0 md:grid-cols-2">
            {field?.kind === "image" ? (
              <li>
                <MediaFrame asset={field} aspect="landscape" />
              </li>
            ) : null}
            {photographs.map((asset) => (
              <li key={asset.id}>
                <MediaFrame
                  asset={asset}
                  aspect={asset.kind === "image" ? "landscape" : "detail"}
                />
              </li>
            ))}
          </ul>
        ) : null}

        <div className="crop-notes">
          {crop.description ? (
            <section className="mb-16">
              <h2 className="type-h2">{crop.essayTitle}</h2>
              <Prose paragraphs={crop.description} />
              {crop.facts ? (
                <dl className="mt-8">
                  {crop.facts.map((fact) => (
                    <div
                      key={fact.label}
                      className="grid gap-2 border-t border-line py-4 sm:grid-cols-[180px_1fr] sm:gap-4"
                    >
                      <dt className="text-sm text-clay-deep">{fact.label}</dt>
                      <dd>{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </section>
          ) : null}

          {crop.story ? (
            <section className="mb-16">
              <h2 className="type-h2">The story.</h2>
              <Prose paragraphs={crop.story} />
            </section>
          ) : null}

          {crop.chapters.map((chapter) =>
            chapter.paragraphs ? (
              <section key={chapter.id} className="mb-16">
                <h2 className="type-h2">{chapter.title}</h2>
                <Prose paragraphs={chapter.paragraphs} />
              </section>
            ) : null,
          )}

          {crop.onThisFarm ? (
            <section className="mb-16">
              <h2 className="type-h2">On this farm</h2>
              <Prose paragraphs={publishableParagraphs(crop.onThisFarm)} />
              <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                <Link href="/our-farm/practices" className="text-link">
                  {crop.slug === "wheat"
                    ? "The farm’s natural farming practice"
                    : "Natural farming at Ram Ganga Naturals"}
                </Link>
                <Link href="/our-farm/the-land" className="text-link">
                  The land
                </Link>
                <Link href="/journal" className="text-link">
                  The journal
                </Link>
              </p>
            </section>
          ) : (
            <p className="mb-16 flex flex-wrap gap-x-6 gap-y-2">
              <Link href="/our-farm/practices" className="text-link">
                Natural farming at Ram Ganga Naturals
              </Link>
              <Link href="/our-farm/the-land" className="text-link">
                The land
              </Link>
            </p>
          )}

          {crop.inTheField ? (
            <section className="mb-16">
              <h2 className="type-h2">In the field.</h2>
              <Prose paragraphs={crop.inTheField} />
            </section>
          ) : null}

          {crop.updates.length > 0 ? (
            <section className="mb-16">
              <h2 className="type-h2">Growing updates.</h2>
              {crop.updates.map((update) => (
                <div key={update.title} className="mt-8 border-t border-line pt-6">
                  <h3 className="type-h3">{update.title}</h3>
                  <Prose paragraphs={update.paragraphs} />
                </div>
              ))}
            </section>
          ) : null}

          {crop.observations ? (
            <section className="mb-16">
              <h2 className="type-h2">Observations.</h2>
              <Prose paragraphs={crop.observations} />
            </section>
          ) : null}

          {crop.harvest ? (
            <section id="harvest" className="mb-16 scroll-mt-24">
              <h2 className="type-h2">Harvest.</h2>
              <Prose paragraphs={crop.harvest} />
            </section>
          ) : null}

          {crop.preparation ? (
            <section id="preparation" className="mb-16 scroll-mt-24">
              <h2 className="type-h2">Preparation.</h2>
              <Prose paragraphs={crop.preparation} />
            </section>
          ) : null}

          {crop.laterNote ? (
            <section className="mb-16">
              <h2 className="type-h2">From this harvest, later.</h2>
              <Prose paragraphs={crop.laterNote} />
            </section>
          ) : null}

          {notes.length > 0 ? (
            <section className="mb-16">
              <h2 className="type-h2">From the journal</h2>
              <ul className="mt-4 list-none p-0">
                {notes.map((post) => (
                  <li key={post.slug} className="border-t border-line py-4">
                    <Link href={`/journal/${post.slug}`} className="text-link">
                      {post.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="border-t border-line pt-8">
            <h2 className="type-h2">{crop.availability.title}</h2>
            <Prose paragraphs={crop.availability.paragraphs} />
            <p className="mt-4">
              <Link href={wheat ? "/follow" : "/book?crop=" + slug} className="text-link">{wheat ? "Follow the farm" : "Choose a pack"}</Link>
            </p>
          </section>

          {siblings.length > 0 ? (
            <section className="mt-16">
              <h2 className="type-h2">Also grown here</h2>
              <ul className="mt-4 list-none p-0">
                {siblings.map((sibling) => (
                  <li key={sibling.slug} className="border-t border-line py-4">
                    <Link href={`/grow/${sibling.slug}`} className="text-link">
                      {sibling.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/grow" className="text-link">
              All crops
            </Link>
            <Link href="/our-farm" className="text-link">
              Our farm
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
