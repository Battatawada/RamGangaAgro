import { FarmView } from "@/components/FarmView";
import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { DecorativeMark } from "@/components/illustrations/DecorativeMark";
import { metadataFor } from "@/content/seo";
import { fileContent } from "@/content/source";

export const metadata: Metadata = metadataFor("/our-farm/practices");

export default async function PracticesPage() {
  const { farm, photos } = await publicFarm();
  const opening = fileContent.chapterById("farm-practices");
  const sections = fileContent
    .chaptersFor("practices")
    .filter((chapter) => chapter.id !== "farm-practices");

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Our Farm", href: "/our-farm" },
          { label: "Natural farming" },
        ]}
        path="/our-farm/practices"
      />
      <div className="container-page section">
        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,36rem)_160px]">
          <div>
            <p className="type-eyebrow mb-5 text-green">{opening?.eyebrow}</p>
            <h1 className="type-h1">{opening?.title ?? "Natural farming."}</h1>
            {opening?.paragraphs.map((paragraph) => (
              <p key={paragraph} className="type-deck mt-6 text-ink-muted">
                {paragraph}
              </p>
            ))}
          </div>
          <DecorativeMark id="seeds" className="h-20 w-44" />
        </div>

        <section className="mt-12 grid items-center gap-10 border-t border-line pt-10 md:grid-cols-2">
          <FarmView photos={photos} slot="calves" portrait />
          <div className="max-w-[35rem]">
            <h2 className="type-h2">Ganga, Yamuna and Santoshi</h2>
            <p className="type-deck mt-6">These are three of the names you’ll hear in our cowshed. Our Gir cows, their calves and our Gir bull are part of the family.</p>
            <p className="mt-5 leading-relaxed">At home we say Gau Mata. For us, that means looking after them every day, whether we’re sowing a field or waiting for the next season. We don’t sell our cows or their products.</p>
          </div>
        </section>
        <div className="mt-12 max-w-[40rem]">
          {[
            ["Our first steps with vermicompost", farm.motivation],
            ["From the cows to the field", farm.methods],
          ].map(
            ([title, body]) =>
              body && (
                <section key={title} className="border-t border-line py-8">
                  <h2 className="type-h3">{title}</h2>
                  <p className="mt-3 whitespace-pre-line leading-relaxed text-ink-muted">
                    {body}
                  </p>
                </section>
              ),
          )}
          {sections.map((section) => (
            <section key={section.id} className="border-t border-line py-8">
              <h2 className="type-h3">{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-3 text-ink-muted">
                  {paragraph}
                </p>
              ))}
              {section.href && section.linkLabel ? (
                <p className="mt-4">
                  <Link href={section.href} className="text-link">
                    {section.linkLabel}
                  </Link>
                </p>
              ) : null}
            </section>
          ))}
        </div>

        <p className="mt-10 flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/grow" className="text-link">
            What we grow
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
