import Link from "next/link";
import { RiceGallery } from "@/components/RiceGallery";
import { FarmView } from "@/components/FarmView";
import { hindiFarm, More, Trail } from "../shared";
import { hindiPosts } from "../journal/posts";

export async function Crop({ wheat = false }: { wheat?: boolean }) {
  const slug = wheat ? "wheat" : "raktshali-rice";
  const { photos, views, farm } = await hindiFarm();
  const update = wheat ? farm.wheatStatus : farm.riceStatus;
  const season = wheat ? farm.wheatSeason : farm.riceSeason;
  const [photo] = wheat ? views("wheat","rows","farm") : views("rice","grain");
  const [article] = await hindiPosts(wheat ? "from-vermicompost-to-natural-farming" : "why-we-started-growing-grain");
  return <>
    <Trail path={"/grow/"+slug} />
    <div className="container-page crop-feature">
      <div className="crop-lead">
        {!wheat && <p className="type-status">खेत में उग रही फ़सल</p>}
        <h1 className="type-h1 mt-3">{wheat ? "गेहूँ" : "रक्तशाली चावल"}</h1>
        {update && <p className="mt-5">{update}</p>}
        {wheat && farm.wheat && <p className="mt-4">किस्म · {farm.wheat}</p>}
        {season && <p className="mt-4">कटाई · {season}</p>}
        <p className="type-deck mt-5 text-ink-muted">{wheat ? "हम राम गंगा एग्रो में गेहूँ उगाते हैं।" : "हमारे खेत का रक्तशाली चावल अभी बिक्री के लिए उपलब्ध नहीं है।"}</p>
        <div className="mt-7 flex flex-wrap items-center gap-5">
          <Link className="btn btn-primary" href={"/hi/wholesale?crop="+slug+"#quote"}>थोक पूछताछ</Link>
          <Link className="text-link" href="/hi/follow">फ़सल की ख़बर</Link>
        </div>
      </div>
      {photo?.slot === "rice" ? <RiceGallery hindi description={photo.description} secondaryDescription={views("grain")[0]?.description} secondary={!!views("grain").length} /> :
        photo && <FarmView photos={photos} slot={photo.slot} priority />}
    </div>
    <div className="container-page pb-16">
      <div className="crop-notes">
        <div>
          <section className="mb-16">
            <h2 className="type-h2">{wheat ? "रोटी का गेहूँ" : "मामोनी से एक मुट्ठी चावल"}</h2>
            <p className="mt-4">{wheat ? "रोटी किसने बनाई है, ये तो हमें हमेशा मालूम था। मगर बरसों तक हम ये नहीं बता सकते थे कि गेहूँ किसने उगाया।" : "मुट्ठी भर रक्तशाली चावल रोशनी में रखकर देखें तो हर दाने का रंग अलग दिखता है। कोई ताँबे जैसा है, कोई हल्का भूरा। बीच में कहीं-कहीं हल्का हरा भी दिखता है।"}</p>
            <p className="mt-4">{wheat ? "अब मामोनी में हम ख़ुद गेहूँ उगाते हैं। शुरुआत केंचुआ खाद से हुई थी। फिर हमने प्राकृतिक खेती अपनाई। अपनी गिर गायों से मिलने वाली चीज़ों से हम खेत के लिए खाद और घोल ख़ुद बनाते हैं।" : "हम चाहते थे कि आप चावल को वैसे ही देखें जैसे हम यहाँ देखते हैं। इसलिए हमने एक तस्वीर बिल्कुल पास से ली और दूसरी ज़रा दूर से।"}</p>
          </section>
          <h2 className="type-h2">हमारे खेत में</h2>
          <p className="mt-4">हम प्राकृतिक खेती से रक्तशाली धान और गेहूँ उगाते हैं।{!wheat && " अंग्रेज़ी में रक्तशाली के तीन प्रचलित हिज्जे हैं, Raktshali, Rakthashali और Raktashali।"}</p>
          <More paths={["/our-farm/practices","/our-farm/the-land","/journal"]} />
          {article && <p className="mt-8">डायरी से · <Link className="text-link" href={"/hi/journal/"+article.slug}>{article.title}</Link></p>}
        </div>
        <aside>
          <h2 className="type-h3">{wheat ? "उपलब्धता" : "फ़सल तैयार होने की ख़बर"}</h2>
          <p className="mt-4">{wheat ? "गेहूँ की उपलब्धता के लिए हमसे संपर्क करें या फ़सल की सूचना के लिए अपना ईमेल दें।" : "चावल अभी बिक्री के लिए उपलब्ध नहीं है। इसकी ख़बर पाने के लिए अपना ईमेल दें।"}</p>
          <Link className="text-link my-5 inline-block" href="/hi/follow">फ़सल की सूची में शामिल हों</Link>
          <h3 className="type-h3 mt-6">हमारी दूसरी फ़सल</h3>
          <More paths={[wheat ? "/grow/raktshali-rice" : "/grow/wheat","/grow","/our-farm"]} />
        </aside>
      </div>
    </div>
  </>;
}
