import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";

const path = "/grow/wheat";

export const metadata: Metadata = {
  title: "गेहूँ — राम गंगा एग्रो",
  alternates: { canonical: `${site.url}${path}` },
  robots: { index: false, follow: true },
};

export default function HindiWheatPage() {
  return (
    <div className="container-page section max-w-[40rem]">
      <Link href={path} className="text-link">
        English
      </Link>
      <h1 className="type-h1 mt-6">गेहूँ</h1>
      <p className="mt-6 text-ink-muted">हम मामोनी गाँव, शाहबाद तहसील, बारां ज़िला, राजस्थान में गेहूँ और रक्तशाली चावल उगाते हैं। गेहूँ की अगली कटाई या उपलब्धता के बारे में जानने के लिए हमें लिखें।</p>
      <p className="mt-8 flex flex-wrap gap-6">
        <Link href="/hi/contact" className="text-link">खेत के बारे में पूछें</Link>
        <Link href="/hi" className="text-link">मुख्य पृष्ठ</Link>
      </p>
    </div>
  );
}