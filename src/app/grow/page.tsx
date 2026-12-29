import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CropIndex } from "@/components/CropIndex";
import { GrowingNow } from "@/components/story/StorySections";
import { metadataFor } from "@/content/seo";
import { fileContent } from "@/content/source";

export const metadata: Metadata = metadataFor("/grow");

export default async function GrowPage() {
  const { farm, photos } = await publicFarm();
  const crops = fileContent.listCrops().map(crop => {
    if (crop.slug === "bajra") return crop;
    const update = crop.slug === "wheat" ? farm.wheatStatus : farm.riceStatus;
    return update ? { ...crop, status: null, summary: update } : crop;
  });
  const intro = fileContent.chapterById("grow-now");

  return (
    <>
      <Breadcrumbs items={[{ label: "What we grow" }]} path="/grow" />
      <div className="container-page section">
        {intro ? (
          <GrowingNow title={intro.title} paragraphs={intro.paragraphs} />
        ) : (
          <h1 className="type-h1">What we grow.</h1>
        )}

        <div className="mt-4">
          {crops.length > 0 ? (
            <CropIndex crops={crops} photos={photos} titleAs="h2" />
          ) : (
            <p className="mt-12 text-ink-muted">The farm has not published a crop yet.</p>
          )}
        </div>

        <p className="mt-16 flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/our-farm/practices" className="text-link">
            How natural farming is practiced here
          </Link>
          <Link href="/our-farm/the-land" className="text-link">
            The land
          </Link>
          <Link href="/journal" className="text-link">
            The journal
          </Link>
          <Link href="/our-farm" className="text-link">
            Back to Our farm
          </Link>
        </p>
      </div>
    </>
  );
}
