import { FarmView } from "@/components/FarmView";
import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { metadataFor } from "@/content/seo";
import { fileContent } from "@/content/source";

export const metadata: Metadata = metadataFor("/our-farm/story");

export default async function StoryPage() {
  const { farm, photos } = await publicFarm();
  const opening = fileContent.chapterById("farm-story");
  const [lead, ...body] = farm.story ? farm.story.split(/\n\s*\n/) : opening?.paragraphs ?? [];

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Our Farm", href: "/our-farm" },
          { label: "Our story" },
        ]}
        path="/our-farm/story"
      />
      <article className="container-page section">
        <header className="family-spread">
          <div>
            <h1 className="type-h1">{opening?.title}</h1>
            <p className="type-deck mt-7">{lead}</p>
            {(farm.founded || farm.founders) && <p className="type-caption mt-5">
              {[farm.founded && "Farming since " + farm.founded, farm.founders].filter(Boolean).join(" · ")}
            </p>}
          </div>
          <FarmView photos={photos} slot="garden" priority />
        </header>
        <div className="farm-essay">
          {body.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
          <p><Link className="text-link" href="/our-farm/practices">Meet the Gir herd</Link></p>
        </div>
      </article>
    </>
  );
}
