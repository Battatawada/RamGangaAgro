import type { Metadata } from "next";
import Link from "next/link";
import { hindiPages } from "@/content/language";
import { publicFarm } from "@/server/farm-content";

export async function hindiFarm() {
  const data = await publicFarm(true);
  const { photos } = data;
  const views = (...slots: string[]) => slots.flatMap(slot => photos.filter(p => p.slot === slot));
  return { ...data, photos, views };
}

export function hindiMeta(path: string, label = hindiPages.get(path)): Metadata {
  const title = (label ?? "पन्ना नहीं मिला") + " | राम गंगा नैचुरल्स";
  const description = "हम राजस्थान के बारां ज़िले में मामोनी गाँव के किसान हैं। यहाँ हम रक्तशाली धान और गेहूँ की प्राकृतिक खेती करते हैं।";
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
