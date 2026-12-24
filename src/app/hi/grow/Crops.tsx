import { CropEntry } from "@/components/CropEntry";
import { hindiFarm } from "../shared";

export async function HindiCrops({ home = false }: { home?: boolean }) {
  const { views, farm } = await hindiFarm();
  const shared = { hindi: true, status: null, pricePaise: null, purchasable: false, titleAs: home ? "h3" as const : "h2" as const };
  return <ul className="mt-9 grid list-none gap-10 p-0 md:grid-cols-2">
    <li><CropEntry {...shared} name="रक्तशाली चावल" href="/hi/grow/raktshali-rice"
      photo={views("rice","grain")[0]}
      summary={farm.riceStatus || (home ? "पास से देखिए, ताँबई दानों के बीच हल्के भूरे और हरे दाने भी दिखेंगे।" : "अभी चावल की बिक्री शुरू नहीं हुई है। आप चाहें तो नई फ़सल की ख़बर ईमेल से पा सकते हैं।")} /></li>
    <li><CropEntry {...shared} name="गेहूँ" tone="wheat" href="/hi/grow/wheat"
      photo={views("wheat","rows","farm")[0]}
      summary={farm.wheatStatus || (home ? "हमारी रोज़ की रोटी का गेहूँ यहीं मामोनी में उगता है।" : "हम अपना गेहूँ कैसे उगाते हैं और खेत के लिए खाद कहाँ से आती है, इसकी कहानी पढ़िए।")} /></li>
  </ul>;
}
