import { CropEntry } from "@/components/CropEntry";
import { hindiFarm } from "../shared";

export async function HindiCrops({ home = false }: { home?: boolean }) {
  const { views, farm } = await hindiFarm();
  const shared = { hindi: true, status: null, pricePaise: null, purchasable: false, titleAs: home ? "h3" as const : "h2" as const };
  return <ul className="mt-9 grid list-none gap-10 p-0 md:grid-cols-2">
    <li><CropEntry {...shared} name="रक्तशाली चावल" href="/hi/grow/raktshali-rice"
      photo={views("rice","grain")[0]}
      summary={farm.riceStatus || (home ? "तस्वीरों में ताँबई, शहद जैसे सुनहरे और हल्के हरे दानों को पास से देखिए।" : "हमारे खेत का चावल अभी बिक्री के लिए उपलब्ध नहीं है।")} /></li>
    <li><CropEntry {...shared} name="गेहूँ" tone="wheat" href="/hi/grow/wheat"
      photo={views("wheat","rows","farm")[0]}
      summary={farm.wheatStatus || (home ? "रोज़ की रोटी के आटे के लिए हम गेहूँ उगाते हैं।" : "हम राम गंगा एग्रो में गेहूँ भी उगाते हैं।")} /></li>
  </ul>;
}
