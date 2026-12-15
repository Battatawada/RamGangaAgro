import { PhotoReel } from "@/components/PhotoReel";
import { FarmView } from "@/components/FarmView";
import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { metadataFor } from "@/content/seo";
import { fileContent } from "@/content/source";

export const metadata: Metadata = metadataFor("/our-farm");

export default async function OurFarmPage() {
  const { farm, photos } = await publicFarm();
  const opening = fileContent.chapterById("farm-opening");
  const chapters = fileContent.chaptersFor("farm-index");

  return (
    <>
      <Breadcrumbs items={[{ label: "Our Farm" }]} path="/our-farm" />
      <div className="container-page section">
        <div className="family-spread">
        <div>
          {opening?.eyebrow ? (
            <p className="type-eyebrow mb-5 text-green">{opening.eyebrow}</p>
          ) : null}
          <h1 className="type-h1">{opening?.title ?? "Our farm"}</h1>
          {opening?.paragraphs.map((paragraph) => (
            <p key={paragraph} className="type-deck mt-6 text-ink-muted">
              {paragraph}
            </p>
          ))}
        </div>

        <PhotoReel label="Around Mamoni" views={photos.filter(p => ["farm","path","light","garden","rows"].includes(p.slot))} />
        </div>
        {farm.others && (
          <p className="mt-5 whitespace-pre-line">
            Other crops · {farm.others}
          </p>
        )}
        <ul className="mt-16 grid list-none gap-x-16 gap-y-12 p-0 md:grid-cols-2 lg:mt-20">
          {chapters.map((chapter) => (
            <li key={chapter.id} className="border-t border-line pt-6">
              <h2 className="type-h3">{chapter.title}</h2>
              {chapter.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-3 max-w-[36ch] text-ink-muted">
                  {paragraph}
                </p>
              ))}
              {chapter.href && chapter.linkLabel ? (
                <p className="mt-4">
                  <Link href={chapter.href} className="text-link">
                    {chapter.linkLabel}
                  </Link>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="mt-14 grid items-start gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {photos.filter(p => !["farm","path","light","garden","rows"].includes(p.slot)).map(p => (
            <FarmView key={p.slot} photos={photos} slot={p.slot} portrait={p.slot === "calves"} />
          ))}
        </div>
      </div>
    </>
  );
}
