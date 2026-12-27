import { WholesaleRates } from "@/components/WholesaleRates";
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
        <h1 className="type-h1">थोक में रक्तशाली चावल</h1>
        <p className="mt-5">कितने किलो चावल चाहिए और कहाँ भेजना है, यह पिन कोड के साथ बताएँ। हम पैकिंग और भाड़ा जोड़कर भाव बताएँगे।</p>
        <WholesaleRates hi />
        <p className="trade-sample">पहले चावल चखना चाहें तो नमूना माँगें। मामोनी में हमारा खेत देखने के लिए भी समय तय कर सकते हैं।</p>
        <a href="#quote" className="btn btn-primary mt-6 lg:hidden">भाव पूछें</a>
        <div className="mt-8"><PhotoReel hindi views={views("rice","farm","grain","path")} label="मामोनी के खेत और अनाज" /></div>
        <div className="mt-3 border-t border-line pt-6">
          <h2 className="type-h3">हमसे बात करें</h2>
          {business.dispatchPin && <p className="mt-2 text-sm">माल मामोनी, ज़िला बारां, राजस्थान (पिन {business.dispatchPin}) से भेजा जाएगा।</p>}
          <Reach business={{ ...business, email: "wholesale@rgagro.me" }} />
        </div>
      </aside>
      <section id="quote" className="quote-sheet scroll-mt-28">
        <a className="text-link mb-4 inline-block" href="/hi/book">घर के लिए पैकेट देखें</a>
        <h2 className="type-h2">भाव पूछें</h2>
        <p className="mb-7 mt-3 text-sm">{policy.minimum === "1" ? "आप एक किलो का भाव भी पूछ सकते हैं।" : `आप ${policy.minimum} किलो या उससे ज़्यादा का भाव पूछ सकते हैं।`} {gstRequired ? "जीएसटी नंबर देना ज़रूरी है।" : "जीएसटी नंबर देना ज़रूरी नहीं है।"} यह फ़ॉर्म सिर्फ़ पूछताछ के लिए है। यहाँ न ऑर्डर दर्ज होता है, न भुगतान लिया जाता है।</p>
        <WholesaleForm hindi minimum={Number(policy.minimum)} gstRequired={gstRequired}
          product={crop === "wheat" ? "wheat" : "raktshali-rice"} />
        <More paths={["/privacy","/contact","/grow/raktshali-rice"]} />
      </section>
    </div>
  </>;
}
