import Link from "next/link";
import { FieldHero } from "@/components/FieldHero";
import { HerdGallery } from "@/components/HerdGallery";
import { NewsletterForm } from "@/components/NewsletterForm";
import { HindiCrops } from "./grow/Crops";
import { hindiPosts } from "./journal/posts";
import { hindiFarm, hindiMeta, More } from "./shared";

export const metadata = hindiMeta("/");

export default async function Home() {
  const [{ views, photos }, [latest]] = await Promise.all([hindiFarm(), hindiPosts()]);
  return <>
    <FieldHero hi views={views("farm","path","garden","light")} rice={views("rice","grain")[0]} />
    <section className="container-page section">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h2 className="type-h2">हम क्या उगाते हैं</h2>
        <Link className="text-link" href="/hi/wholesale">थोक का भाव पूछें</Link>
      </div>
      <HindiCrops home />
    </section>
    <section className="bg-green-soft">
      <div className="container-page section family-spread">
        <HerdGallery hindi photos={photos} />
        <div>
          <h2 className="type-h2">हमारी गिर गायें</h2>
          <p className="mt-4">खेत की खाद कहाँ से आती है? इसका जवाब हमारी गोशाला में है। जिन गायों के गोबर और गोमूत्र से हम खाद और घोल बनाते हैं, वे हमारे परिवार का हिस्सा हैं।</p>
          <More paths={["/our-farm/practices","/our-farm/story"]} />
        </div>
      </div>
    </section>
    <section className="container-page section grid items-start gap-16 lg:grid-cols-2">
      <div>
        <p className="type-eyebrow mb-5 text-green">डायरी से</p>
        {latest ? <article><h2 className="type-h2"><Link href={"/hi/journal/"+latest.slug}>{latest.title}</Link></h2><p className="mt-4">{latest.excerpt}</p></article> : <p>अभी कोई लेख प्रकाशित नहीं हुआ है।</p>}
        <Link href="/hi/journal" className="text-link mt-6 inline-block">खेत की डायरी पढ़ें</Link>
      </div>
      <div id="follow">
        <p className="type-eyebrow mb-5 text-green">ईमेल से सूचना</p>
        <h2 className="type-h2">नई फ़सल की ख़बर चाहिए?</h2>
        <p className="my-5">नई फ़सल का रक्तशाली चावल या गेहूँ उपलब्ध होने पर हम आपको एक बार ईमेल भेजेंगे।</p>
        <NewsletterForm hindi source="homepage" />
      </div>
    </section>
  </>;
}
