import Link from "next/link";
import { RicePacks } from "@/components/RicePacks";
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
        {!wheat && <p className="type-status">हमारे खेत का अनाज</p>}
        <h1 className="type-h1 mt-3">{wheat ? "गेहूँ" : "रक्तशाली चावल"}</h1>
        {update && <p className="mt-5">{update}</p>}
        {wheat && farm.wheat && <p className="mt-4">किस्म · {farm.wheat}</p>}
        {season && <p className="mt-4">कटाई · {season}</p>}
        <p className="type-deck mt-5 text-ink-muted">{wheat ? "हम अपनी रोज़ की रोटी के लिए मामोनी में गेहूँ उगाते हैं।" : "हम मामोनी में रक्तशाली धान उगाते हैं। पैकेट का भाव और बुकिंग की जानकारी यहाँ देखें।"}</p>
        {!wheat && <RicePacks hi />}
          <div className="mt-7 flex flex-wrap items-center gap-5">
          <Link className="btn btn-primary" href={"/hi/book?crop="+slug}>{wheat ? "पैकेट और भाव देखें" : "चावल बुक करें"}</Link>
          <Link className="text-link" href={"/hi/wholesale?crop="+slug+"#quote"}>थोक का भाव पूछें</Link>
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
            <h2 className="type-h2">{wheat ? "हमारी रोटी का गेहूँ" : "मुट्ठी भर रक्तशाली"}</h2>
            <p className="mt-4">{wheat ? "घर में रोटी किसने बेली, यह तो हम बता देते थे। कोई पूछ ले कि उसका गेहूँ किसने उगाया, तो हमारे पास जवाब नहीं था।" : "एक मुट्ठी चावल हथेली पर फैलाकर रोशनी में देखिए। कुछ दाने ताँबे की तरह चमकते हैं, कुछ हल्के भूरे हैं। बीच-बीच में हल्के हरे दाने भी नज़र आते हैं।"}</p>
            <p className="mt-4">{wheat ? "अब हम बता सकते हैं कि गेहूँ किस खेत में उगा और उसमें कौन सी खाद पड़ी। शुरुआत में हम केंचुआ खाद डालते थे। प्राकृतिक खेती अपनाने के बाद हम अपनी गिर गायों के गोबर और गोमूत्र से यहीं खाद और घोल बनाने लगे।" : "पहली तस्वीर में आप एक-एक दाना देख सकते हैं। दूसरी तस्वीर थोड़ी दूर से ली है, ताकि सारे दाने एक साथ भी दिखें।"}</p>
          </section>
          <h2 className="type-h2">खेती का हमारा तरीक़ा</h2>
          <p className="mt-4">हम सुभाष पालेकर की प्राकृतिक खेती की विधियाँ अपनाते हैं।{!wheat && " धान के खेत के लिए भी हम अपनी गोशाला से मिले गोबर और गोमूत्र से खाद और घोल बनाते हैं।"}</p>
          <More paths={["/our-farm/practices","/our-farm/the-land","/journal"]} />
          {article && <p className="mt-8">डायरी से · <Link className="text-link" href={"/hi/journal/"+article.slug}>{article.title}</Link></p>}
        </div>
        <aside>
          <h2 className="type-h3">{wheat ? "गेहूँ कब मिलेगा?" : "घर के लिए चावल"}</h2>
          <p className="mt-4">{wheat ? "अभी गेहूँ मिल सकता है या नहीं, यह जानने के लिए हमसे पूछें। नई फ़सल की ख़बर हम ईमेल से भी भेजते हैं।" : "500 ग्राम या 1 किलो का पैकेट चुनें। हम डाक खर्च जाँचकर आपको कुल रकम बताएँगे। आपकी सहमति के बाद ही बुकिंग पक्की होगी।"}</p>
          <Link className="text-link my-5 inline-block" href={wheat ? "/hi/follow" : "/hi/book?crop=raktshali-rice"}>{wheat ? "ईमेल से ख़बर पाएँ" : "चावल का पैकेट चुनें"}</Link>
          <h3 className="type-h3 mt-6">और जानें</h3>
          <More paths={[wheat ? "/grow/raktshali-rice" : "/grow/wheat","/grow","/our-farm"]} />
        </aside>
      </div>
    </div>
  </>;
}
