import { FarmView } from "@/components/FarmView";
import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JourneyAhead, WhatComesNext } from "@/components/story/StorySections";
import { metadataFor } from "@/content/seo";
import { fileContent } from "@/content/source";

export const metadata: Metadata = metadataFor("/our-farm/story");

export default async function StoryPage() {
  const { farm, photos } = await publicFarm();
  const opening = fileContent.chapterById("farm-story");
  const next = fileContent.chapterById("farm-story-gap");

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Our Farm", href: "/our-farm" },
          { label: "Our story" },
        ]}
        path="/our-farm/story"
      />
      <div className="container-page section">
        <div className="max-w-[40rem]">
          <h1 className="type-h1">{opening?.title ?? "Our story"}</h1>
          {(farm.founded || farm.founders) && (
            <p className="mt-6 border-l-2 border-grain pl-4 text-green">
              {[farm.founded && "Farming since " + farm.founded, farm.founders]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          {(farm.story
            ? farm.story.split(/\n\s*\n/)
            : opening?.paragraphs
          )?.map((paragraph, index) => (
            <p
              key={index}
              className={
                index === 0
                  ? "type-deck mt-8"
                  : "mt-6 leading-relaxed text-ink-muted"
              }
            >
              {paragraph}
            </p>
          ))}
          {opening?.href && opening.linkLabel ? (
            <p className="mt-6">
              <Link href={opening.href} className="text-link">
                {opening.linkLabel}
              </Link>
            </p>
          ) : null}
        </div>

        <div className="my-10 max-w-3xl"><FarmView photos={photos} slot="garden" /></div>
        {next ? (
          <WhatComesNext
            title={next.title}
            paragraphs={next.paragraphs}
            href={next.href}
            linkLabel={next.linkLabel}
          />
        ) : null}

        <div className="mt-16 max-w-[40rem]">
          <JourneyAhead
            title="Elsewhere on the farm."
            steps={[
              {
                href: "/our-farm/the-land",
                label: "The land",
                text: "Mamoni, Shahbad tehsil, Baran district.",
              },
              {
                href: "/our-farm/practices",
                label: "Natural farming",
                text: "How our cows are part of growing grain.",
              },
              {
                href: "/grow",
                label: "What we grow",
                text: "Raktshali rice and wheat.",
              },
            ]}
          />
        </div>
      </div>
    </>
  );
}
