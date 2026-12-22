import Link from "next/link";
import { PhotoReel } from "@/components/PhotoReel";
import { HerdGallery } from "@/components/HerdGallery";
import { NewsletterForm } from "@/components/NewsletterForm";
import { HindiCrops } from "./grow/Crops";
import { hindiPosts } from "./journal/posts";
import { hindiFarm, hindiMeta, More } from "./shared";

export const metadata = hindiMeta("/");

export default async function Home() {
  const [{ views, photos }, [latest]] = await Promise.all([hindiFarm(), hindiPosts()]);
  return <>
    <section aria-label="मामोनी में राम गंगा एग्रो" className="field-hero">
      <div className="container-page field-spread">
        <div className="field-intro">
          <p className="field-place">ज़िला बारां, राजस्थान</p>
          <h1>मामोनी के<br />हमारे खेतों से</h1>
          <p className="field-copy">साल 2021 में हमने अपनी थाली का अनाज ख़ुद उगाने की ठानी। आज हम यहाँ राजस्थान में रक्तशाली धान और गेहूँ उगाते हैं।</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/hi/grow/raktshali-rice" className="btn">हमारा चावल देखें</Link>
            <Link href="/hi/our-farm/story" className="inline-flex min-h-11 items-center underline underline-offset-6">हमारी कहानी</Link>
          </div>
          <Link href="/hi/wholesale" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm lg:hidden">थोक पूछताछ ↗</Link>
        </div>
        <PhotoReel hindi views={views("farm","path","garden","light")} hero label="मामोनी के खेत" />
      </div>
    </section>
    <section className="container-page section">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div><h2 className="type-h2">हम क्या उगाते हैं</h2>
          <p className="mt-3 text-ink-muted">मामोनी, ज़िला बारां के हमारे खेतों का रक्तशाली चावल और गेहूँ।</p></div>
        <Link className="text-link" href="/hi/wholesale">थोक में ख़रीदने के लिए पूछें</Link>
      </div>
      <HindiCrops home />
    </section>
    <section className="bg-green-soft">
      <div className="container-page section family-spread">
        <HerdGallery hindi photos={photos} />
        <div>
          <h2 className="type-h2">हमारे परिवार का हिस्सा</h2>
          <p className="mt-4">मामोनी में हम धान और गेहूँ उगाते हैं। मिट्टी में हम क्या डालते हैं, ये दिखाने के लिए हम आपको अपनी गोशाला में ले चलते हैं।</p>
          <More paths={["/our-farm/practices","/our-farm/story"]} />
        </div>
      </div>
    </section>
    <section className="container-page section grid items-start gap-16 lg:grid-cols-2">
      <div>
        <p className="type-eyebrow mb-5 text-green">खेत से</p>
        {latest ? <article><h2 className="type-h2"><Link href={"/hi/journal/"+latest.slug}>{latest.title}</Link></h2><p className="mt-4">{latest.excerpt}</p></article> : <p>अभी कोई लेख प्रकाशित नहीं हुआ है।</p>}
        <Link href="/hi/journal" className="text-link mt-6 inline-block">खेत की डायरी पढ़ें</Link>
      </div>
      <div id="follow">
        <p className="type-eyebrow mb-5 text-green">फ़सल की ख़बर</p>
        <h2 className="type-h2">कटाई के बाद हम आपको लिखेंगे</h2>
        <p className="my-5">रक्तशाली चावल या गेहूँ की अगली फ़सल तैयार होने पर एक ईमेल। आप कभी भी अपना पता हटा सकते हैं।</p>
        <NewsletterForm hindi source="homepage" />
      </div>
    </section>
  </>;
}
