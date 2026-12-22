import type { Metadata } from "next";
import Link from "next/link";
import { hindiPages } from "@/content/language";
import { publicFarm } from "@/server/farm-content";

const captions = new Map([
  ["farm", "मामोनी के खेत में हरे अंकुरों की कतारें।"],
  ["rows", "नन्हे पौधों के बीच से गुज़रती सिंचाई की नलियाँ।"],
  ["garden", "पेड़ों के बीच ढलता सूरज और बगीचे के किनारे नारंगी फूल।"],
  ["light", "खेत के उस पार पेड़ों पर पड़ती धूप।"],
  ["path", "बेलों की दो कतारों के बीच हरी पट्टी।"],
  ["cows", "मामोनी की गोशाला में साथ चारा खाती गिर गायें।"],
  ["calves", "चारे पर सुस्ताते हुए दो नन्हे साथी।"],
  ["fodder", "गोशाला की नाँद में कटा हुआ हरा चारा।"],
  ["rice", "रक्तशाली चावल के ताँबई, हल्के भूरे और हल्के हरे दाने।"],
  ["grain", "थोड़ी दूर से दिखते रक्तशाली चावल के दाने।"],
  ["wheat", "मामोनी का गेहूँ।"],
]);

export async function hindiFarm() {
  const data = await publicFarm();
  const photos = data.photos.map(photo => ({ ...photo, description: captions.get(photo.slot) ?? "मामोनी के खेत की तस्वीर" }));
  const views = (...slots: string[]) => slots.flatMap(slot => photos.filter(p => p.slot === slot));
  return { ...data, photos, views };
}

export function hindiMeta(path: string, label = hindiPages.get(path)): Metadata {
  const title = (label ?? "पन्ना नहीं मिला") + " | राम गंगा एग्रो";
  const description = "मामोनी, ज़िला बारां, राजस्थान में हम प्राकृतिक खेती से रक्तशाली धान और गेहूँ उगाते हैं।";
  return {
    title: { absolute: title }, description,
    openGraph: { title, description, locale: "hi_IN", url: path === "/" ? "/hi" : "/hi" + path },
    twitter: { title, description },
    alternates: { canonical: path },
    robots: { index: false, follow: true },
  };
}

export function Trail({ path, title = hindiPages.get(path) }: { path: string; title?: string }) {
  const parent = path.slice(0, path.lastIndexOf("/"));
  return <nav aria-label="पन्ने का रास्ता" className="container-page flex flex-wrap gap-3 pt-6 text-sm">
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
    {business.phone && <a className="text-link" href={"tel:" + business.phone.replace(/[^+0-9]/g,"")}>{business.phone}</a>}
    {business.email && <a className="text-link break-all" href={"mailto:" + business.email}>{business.email}</a>}
  </div>;
}
