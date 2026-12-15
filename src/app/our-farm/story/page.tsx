import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JourneyAhead, WhatComesNext } from "@/components/story/StorySections";
import { metadataFor } from "@/content/seo";
import { fileContent } from "@/content/source";

export const metadata: Metadata = metadataFor("/our-farm/story");

export default async function StoryPage() {
  const { farm } = await publicFarm();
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
          {farm.founded && (
            <p className="mt-5 whitespace-pre-line">
              <strong>Established</strong> {farm.founded}
            </p>
          )}
          {farm.founders && (
            <p className="mt-5 whitespace-pre-line">
              <strong>Founders</strong> {farm.founders}
            </p>
          )}
          {farm.story && (
            <p className="mt-5 whitespace-pre-line">
              <strong>Farm history</strong> {farm.story}
            </p>
          )}
          {opening?.paragraphs.map((paragraph) => (
            <p key={paragraph} className="type-deck mt-6 text-ink-muted">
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
                text: "Ram Ganga Agro practices natural farming.",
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
