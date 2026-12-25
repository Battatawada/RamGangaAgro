import { HerdGallery } from "@/components/HerdGallery";
import { publicFarm, publishedPosts } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { metadataFor } from "@/content/seo";
import { fileContent } from "@/content/source";

export const metadata: Metadata = metadataFor("/our-farm/practices");

export default async function PracticesPage() {
  const [{ farm, photos }, [herd]] = await Promise.all([publicFarm(), publishedPosts("gir-herd")]);
  const opening = fileContent.chapterById("farm-practices");

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Our Farm", href: "/our-farm" },
          { label: "Natural farming" },
        ]}
        path="/our-farm/practices"
      />
      <article className="container-page section">
        <header className="family-spread">
          <div>
            <h1 className="type-h1">{opening?.title}</h1>
            <p className="type-deck mt-6">{opening?.paragraphs[0]}</p>
            <h2 className="type-h3 mt-8">Our Gir herd</h2>
            <p className="mt-3">Six Gir cows share our cowshed with two heifer calves, a bull calf and an adult Gir bull. We call our cows <em>Gau Mata</em>. They’re family.</p>
            <p className="mt-5">Feeding time gives us a chance to look in on each of them. In one of these photographs, a calf has found a comfortable spot to curl up, right in the middle of the fodder.</p>
            {herd && <Link className="text-link mt-5 inline-block" href="/journal/gir-herd">{herd.title}</Link>}
          </div>
          <HerdGallery photos={photos} />
        </header>
        <div className="farm-essay">
          <h2 className="type-h2 mb-6">How we tend the soil</h2>
          {[farm.motivation, farm.methods].filter(Boolean).map((body,i) =>
            <p key={i} className="whitespace-pre-line">{body}</p>)}
          <p><Link className="text-link" href="/grow">Explore the crops we grow</Link></p>
        </div>
      </article>
    </>
  );
}
