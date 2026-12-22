import { PhotoReel } from "@/components/PhotoReel";
import { WholesaleForm } from "@/components/WholesaleForm";
import { hindiFarm, hindiMeta, More, Reach, Trail } from "../shared";

export const metadata = hindiMeta("/wholesale");

export default async function Wholesale({ searchParams }: { searchParams: Promise<{ crop?: string }> }) {
  const { crop } = await searchParams;
  const { policy, business, views } = await hindiFarm();
  const gstRequired = policy.gst === "required";
  return <>
    <Trail path="/wholesale" />
    <div className="container-page trade-layout">
      <aside className="trade-desk">
        <h1 className="type-h1">थोक पूछताछ</h1>
        <p className="mt-5">हम मामोनी, तहसील शाहबाद, ज़िला बारां, राजस्थान में रक्तशाली धान और गेहूँ उगाते हैं। पहली बार थोड़ी मात्रा चाहिए या नियमित आपूर्ति? अपनी ज़रूरत बताइए। हम उपलब्धता, पैकिंग और भाड़ा जाँचकर बताएँगे।</p>
        <a href="#quote" className="btn btn-primary mt-6 lg:hidden">भाव पूछें</a>
        <div className="mt-8"><PhotoReel hindi views={views("rice","farm","grain","path")} label="मामोनी के खेत और अनाज" /></div>
        <div className="mt-3 border-t border-line pt-6">
          <h2 className="type-h3">हमसे बात करें</h2>
          {business.dispatchPin && <p className="mt-2 text-sm">माल भेजने का स्थान · {business.dispatchPin}, राजस्थान</p>}
          <Reach business={business} />
        </div>
      </aside>
      <section id="quote" className="quote-sheet scroll-mt-28">
        <h2 className="type-h2">भाव पूछें</h2>
        <p className="mb-7 mt-3 text-sm">{policy.minimum} किलो से पूछताछ कर सकते हैं। जीएसटीआईएन {gstRequired ? "ज़रूरी" : "वैकल्पिक"} है। यहाँ सिर्फ़ पूछताछ होती है। कोई ऑर्डर या भुगतान नहीं लिया जाता।</p>
        <WholesaleForm hindi minimum={Number(policy.minimum)} gstRequired={gstRequired}
          product={crop === "wheat" || crop === "raktshali-rice" ? crop : ""} />
        <More paths={["/privacy","/contact","/grow/raktshali-rice"]} />
      </section>
    </div>
  </>;
}
