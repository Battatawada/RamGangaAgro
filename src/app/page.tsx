import { FieldHero } from "@/components/FieldHero";
import { FarmView } from "@/components/FarmView";
import { CropIndex } from "@/components/CropIndex";
import { publicFarm, publishedPosts } from "@/server/farm-content";
import Link from "next/link";
import { JournalEmpty } from "@/components/JournalEmpty";
import { NewsletterForm } from "@/components/NewsletterForm";
import { metadataFor } from "@/content/seo";
import { fileContent } from "@/content/source";
import { isEnabled } from "@/server/flags";

export const metadata = metadataFor("/");

export default async function HomePage() {
  const [[latest], { farm, photos }] = await Promise.all([publishedPosts(), publicFarm()]);
  const views = ["farm", "path", "garden", "light"].flatMap(slot => photos.filter(p => p.slot === slot));
  const crops = fileContent.listCrops().map(crop => {
    const wheat = crop.slug === "wheat";
    const update = wheat ? farm.wheatStatus : farm.riceStatus;
    return {
      ...crop,
      name: wheat || update ? crop.name : "Raktshali, still in the field.",
      summary: update || (wheat ? "We grow wheat alongside our rice in Mamoni. Ask us about the next harvest." : crop.summary),
      status: update ? null : crop.status,
    };
  });
  const intro = fileContent.chapterById("home-intro");

  return (
    <>
      <FieldHero views={views} />
      <section className="container-page section">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h2 className="type-h2">What we grow</h2>
            <p className="mt-3 text-ink-muted">Raktshali rice and wheat grown at Mamoni, Baran district, Rajasthan.</p>
          </div>
          <Link className="text-link" href="/wholesale">Ask about a bulk purchase</Link>
        </div>
        <CropIndex crops={crops} photos={photos} />
      </section>
      <section className="bg-green-soft">
        <div className="container-page section grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <FarmView photos={photos} slot="calves" portrait />
          <div>
            <h2 className="type-h2">{intro?.title}</h2>
            {intro?.paragraphs.map(text => <p key={text} className="mt-4 text-ink-muted">{text}</p>)}
            <Link className="text-link mt-5 inline-block" href="/our-farm/story">Meet our family</Link>
            <h2 className="type-h2 mt-12">Natural farming.</h2>
            <p className="mt-4 text-ink-muted">Ganga, Yamuna and Santoshi are three of our Gir cows. We make our own preparations for the fields with what our cows give us.</p>
            <Link className="text-link mt-5 inline-block" href="/our-farm/practices">How we farm</Link>
          </div>
        </div>
      </section>
      <section className="border-t border-line">
        <div className="container-page section grid items-start gap-16 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="type-eyebrow mb-5 text-green">From the farm</p>
            {latest ? <article><h2 className="type-h2"><Link href={"/journal/"+latest.slug}>{latest.title}</Link></h2><p className="mt-4">{latest.excerpt}</p></article> : <JournalEmpty />}
            <p className="mt-6">
              <Link href="/journal" className="text-link">
                Read the farm journal
              </Link>
            </p>
          </div>
          <div id="follow">
            <p className="type-eyebrow mb-5 text-green">Harvest notes</p>
            <h2 className="type-h2">Hear from us at harvest.</h2>
            <p className="mt-5 max-w-[36ch] text-ink-muted">
              One email when the next harvest of Raktshali rice or wheat is
              ready. You can remove your address any time.
            </p>
            <div className="mt-8">
              <NewsletterForm source="homepage" />
            </div>
          </div>
        </div>
      </section>

      {isEnabled("STOREFRONT_ENABLED") && (
        <div className="container-page pb-10"><Link href="/shop" className="text-link">The harvest</Link></div>
      )}
    </>
  );
}
