import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/Button";
import { site } from "@/content/site";
import { isEnabled } from "@/server/flags";

export const metadata: Metadata = {
  title: "राम गंगा एग्रो — मामोनी, बारां",
  description: `राजस्थान के बारां ज़िले के मामोनी गाँव में राम गंगा एग्रो रक्तशाली चावल और गेहूँ उगाता है।`,
  alternates: { canonical: site.url },
  robots: { index: false, follow: true },
};

export default function HindiHomePage() {
  return (
    <div className="container-page section max-w-[40rem]">
      <p className="type-caption text-ink-muted">
        <Link href="/" className="text-link">
          English
        </Link>
      </p>
      <p className="type-eyebrow mt-6 text-green tracking-[0.14em]">
        राम गंगा एग्रो · मामोनी, बारां
      </p>
      <h1 className="type-h1 mt-4">
        मामोनी, बारां में रक्तशाली चावल और गेहूँ।
      </h1>
      <p className="mt-6 text-ink-muted">
        हम राजस्थान के बारां ज़िले की शाहबाद तहसील के मामोनी गाँव में प्राकृतिक खेती करते हैं। आप यहाँ फ़सलों के बारे में पूछ सकते हैं। ऑनलाइन बिक्री बंद है।
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button href="/hi/grow/raktshali-rice">रक्तशाली चावल</Button>
        <Button href="/hi/grow/wheat" variant="quiet">
          गेहूँ
        </Button>
        <Button href="/hi/contact" variant="quiet">
          संपर्क
        </Button>
        {isEnabled("STOREFRONT_ENABLED") ? (
          <Link href="/shop" className="btn btn-quiet min-h-11">
            The harvest (English shop)
          </Link>
        ) : null}
      </div>
    </div>
  );
}