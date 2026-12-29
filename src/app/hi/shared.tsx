import type { Metadata } from "next";
import Link from "next/link";
import { hreflangAlternates } from "@/content/hreflang";
import { hindiPages } from "@/content/language";
import { publicFarm } from "@/server/farm-content";

export async function hindiFarm() {
  const data = await publicFarm(true);
  const { photos } = data;
  const views = (...slots: string[]) => slots.flatMap(slot => photos.filter(p => p.slot === slot));
  return { ...data, photos, views };
}

const searchCopy: Record<string, [string,string]> = {
  "/":["मामोनी में प्राकृतिक खेती","राजस्थान के बारां ज़िले में हम रक्तशाली धान उगाते हैं। खेत की तस्वीरें देखें और चावल की बुकिंग के बारे में जानें।"],
  "/our-farm":["मामोनी में हमारा खेत","बारां ज़िले में हमारा खेत, गिर की गायें और हमारी खेती के तौर-तरीके देखिए।"],
  "/our-farm/story":["हमने खेती क्यों शुरू की","खाने में मिलावट की चिंता हमें 2021 में खेत तक कैसे ले आई और हमने प्राकृतिक खेती क्यों अपनाई।"],
  "/our-farm/the-land":["मामोनी की ज़मीन","शाहबाद तहसील के मामोनी गाँव में हमारे खेत और वहाँ उगने वाली फ़सलों की झलक।"],
  "/our-farm/practices":["गिर की गायें और प्राकृतिक खेती","हम सुभाष पालेकर की विधि से खेती कैसे करते हैं और खेत के लिए खाद और घोल कहाँ तैयार करते हैं।"],
  "/grow":["हमारी फ़सलें","मामोनी के खेत का रक्तशाली चावल और साबुत बाजरा देखें। पैकेट का वज़न और भाव जानें।"],
  "/grow/raktshali-rice":["रक्तशाली लाल चावल","हमारे खेत के रक्तशाली चावल के दाने करीब से देखें। आधा किलो और एक किलो के पैकेट की जानकारी पाएँ।"],
  "/grow/bajra":["साबुत बाजरा","मामोनी के साबुत बाजरे की तस्वीरें देखें। खिचड़ी और रोटी बनाने का तरीका जानें और आधा किलो या एक किलो का पैकेट चुनें।"],
  "/book":["रक्तशाली चावल और बाजरे की बुकिंग","पैकेट का वज़न चुनें, डाक खर्च का अनुमान देखें और घर के लिए अनाज की बुकिंग का अनुरोध भेजें।"],
  "/wholesale":["थोक में रक्तशाली चावल और बाजरा","दुकान या रसोई के लिए अनाज का नमूना या थोक भाव जानने के लिए मात्रा और पिन कोड भेजें।"],
  "/contact":["हमसे संपर्क करें","फ़सल, बुकिंग या खेत आने के बारे में मामोनी की हमारी टीम से बात करें।"],
  "/follow":["नई फ़सल की ख़बर","चावल की नई फ़सल उपलब्ध होने पर ईमेल से सूचना पाएँ।"],
  "/privacy":["गोपनीयता नीति","संपर्क, बुकिंग और फ़सल की सूचना के लिए दी गई जानकारी का इस्तेमाल हम कैसे करते हैं।"],
  "/terms":["वेबसाइट और बुकिंग की शर्तें","बुकिंग की पुष्टि, डिलीवरी और वेबसाइट के इस्तेमाल की शर्तें पढ़ें।"],
  "/journal":["खेत की डायरी","मामोनी में खेती, फ़सलों और गिर की गायों के बारे में हमारे अनुभव पढ़ें।"],
};

export function hindiMeta(path: string, label?: string, excerpt?: string, publishedPair = false): Metadata {
  const url = path === "/" ? "/hi" : "/hi" + path;
  const title = (label ?? searchCopy[path]?.[0] ?? hindiPages.get(path) ?? "पन्ना नहीं मिला") + " | राम गंगा नैचुरल्स";
  const description = excerpt || searchCopy[path]?.[1] || title;
  const alternates = hreflangAlternates(url, publishedPair);
  return {
    title: { absolute: title }, description,
    openGraph: { title, description, locale: "hi_IN", url },
    twitter: { title, description },
    alternates: alternates ?? { canonical: url },
    ...(!alternates && {robots:{index:false,follow:true}}),
  };
}

export function Trail({ path, title = hindiPages.get(path) }: { path: string; title?: string }) {
  const parent = path.slice(0, path.lastIndexOf("/"));
  return <nav aria-label="आप यहाँ हैं" className="container-page flex flex-wrap gap-3 pt-6 text-sm">
    <Link className="text-link" href="/hi">मुख्य पृष्ठ</Link>
    {parent && <><span aria-hidden="true">/</span><Link className="text-link" href={"/hi"+parent}>{hindiPages.get(parent)}</Link></>}
    <span aria-hidden="true">/</span><span aria-current="page">{title}</span>
  </nav>;
}

export function More({ paths }: { paths: string[] }) {
  return <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
    {paths.map(path => <Link key={path} className="text-link" href={"/hi"+path}>{hindiPages.get(path)}</Link>)}
  </div>;
}

export function Reach({ business }: { business: Awaited<ReturnType<typeof publicFarm>>["business"] }) {
  return <div className="my-5 grid justify-items-start gap-2">
    {business.responseTime && <p>जवाब कब मिलेगा · {business.responseTime}</p>}
    {business.phone && <a className="text-link" href={"tel:" + business.phone.replace(/[^+0-9]/g,"")}>{business.phone}</a>}
    {business.email && <a className="text-link break-all" href={"mailto:" + business.email}>{business.email}</a>}
  </div>;
}
