import { bajraPhotos } from "@/content/bajra";
import { CropEntry } from "@/components/CropEntry";
import { hindiFarm } from "../shared";

export async function HindiCrops({ home = false }: { home?: boolean }) {
  const { views, farm } = await hindiFarm();
  const shared = { hindi: true, status: null, pricePaise: null, purchasable: false, titleAs: home ? "h3" as const : "h2" as const };
  return <ul className="mt-9 grid list-none gap-10 p-0 md:grid-cols-2">
    <li><CropEntry {...shared} name="रक्तशाली चावल" href="/hi/grow/raktshali-rice"
      photo={views("rice","grain")[0]}
      summary={farm.riceStatus || (home ? "पास से देखिए, ताँबई दानों के बीच हल्के भूरे और हरे दाने भी दिखेंगे।" : "हम मामोनी में रक्तशाली धान उगाते हैं। चावल के लिए 500 ग्राम या 1 किलो का पैकेट चुनें।")} /></li>
    <li><CropEntry {...shared} name="साबुत बाजरा" href="/hi/grow/bajra" photo={bajraPhotos(true)[0]}
      summary="खिचड़ी के लिए साबुत बाजरा लें या रोटी के लिए ताज़ा पिसवाएँ। आधा किलो और एक किलो के पैकेट देखें।" /></li>
  </ul>;
}
