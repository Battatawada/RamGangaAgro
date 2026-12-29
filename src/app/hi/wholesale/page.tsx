import { shopGrain } from "@/content/bookings";
import { bajraPhotos } from "@/content/bajra";
import { WholesaleRates } from "@/components/WholesaleRates";
import { PhotoReel } from "@/components/PhotoReel";
import { WholesaleForm } from "@/components/WholesaleForm";
import { hindiFarm, hindiMeta, More, Reach, Trail } from "../shared";

export const metadata = hindiMeta("/wholesale");

export default async function Wholesale({ searchParams }: { searchParams: Promise<{ crop?: string }> }) {
  const initial = shopGrain((await searchParams).crop);
  const { policy, business, views } = await hindiFarm();
  const gstRequired = policy.gst === "required";
  return <>
    <Trail path="/wholesale" />
    <div className="container-page trade-layout">
      <aside className="trade-desk">
        <h1 className="type-h1">थोक में चावल और बाजरा</h1>
        <p className="mt-5">कौन सा अनाज कितने किलो चाहिए और कहाँ भेजना है, यह पिन कोड के साथ बताएँ। हम पैकिंग और भाड़ा जोड़कर भाव बताएँगे।</p>
        <WholesaleRates hi />
        <p className="trade-sample">नमूना भी माँग सकते हैं। मामोनी में हमारा खेत देखने के लिए भी समय तय कर सकते हैं।</p>
        <a href="#quote" className="btn btn-primary mt-6 lg:hidden">भाव पूछें</a>
        <div className="mt-8"><PhotoReel hindi views={[bajraPhotos(true)[0], ...views("rice","farm","grain","path")]} label="मामोनी के खेत और अनाज" /></div>
        <div className="mt-3 border-t border-line pt-6">
          <h2 className="type-h3">हमसे बात करें</h2>
          {business.dispatchPin && <p className="mt-2 text-sm">मामोनी, राजस्थान · {business.dispatchPin}</p>}
          <Reach business={{ ...business, email: "wholesale@rgagro.me" }} />
        </div>
      </aside>
      <section id="quote" className="quote-sheet scroll-mt-28">
        <a className="text-link mb-4 inline-block" href="/hi/book">घर के लिए पैकेट देखें</a>
        <h2 className="type-h2">भाव पूछें</h2>
        <p className="mb-7 mt-3 text-sm">{policy.minimum === "1" ? "आप एक किलो का भाव भी पूछ सकते हैं।" : `आप ${policy.minimum} किलो या उससे ज़्यादा का भाव पूछ सकते हैं।`} {gstRequired ? "जीएसटी नंबर देना ज़रूरी है।" : "जीएसटी नंबर देना ज़रूरी नहीं है।"}</p>
        <WholesaleForm initial={initial} key={initial} hindi minimum={Number(policy.minimum)} gstRequired={gstRequired} />
        <More paths={["/privacy","/contact","/grow/raktshali-rice","/grow/bajra"]} />
      </section>
    </div>
  </>;
}
