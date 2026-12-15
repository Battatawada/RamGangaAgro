import { RiceGallery } from "@/components/RiceGallery";
import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";

const path = "/grow/raktshali-rice";

export const metadata: Metadata = {
  title: "रक्तशाली चावल — राम गंगा एग्रो",
  alternates: { canonical: `${site.url}${path}` },
  robots: { index: false, follow: true },
};

export default async function HindiRaktshaliPage() {
  const { photos } = await publicFarm();
  const rice = photos.find(p => p.slot === "rice");
  return (
    <div className="container-page section max-w-[40rem]">
      <Link href={path} className="text-link">
        English
      </Link>
      <h1 className="type-h1 mt-6">रक्तशाली चावल</h1>
      <p className="mt-6 text-ink-muted">मामोनी गाँव में हम रक्तशाली धान उगाते हैं। हम प्राकृतिक खेती करते हैं। यह चावल अभी बिक्री के लिए उपलब्ध नहीं है।</p>
      {rice && <div className="mt-8"><RiceGallery secondary={photos.some(p => p.slot === "grain")} hindi description={rice.description} /></div>}
      <p className="mt-8 flex flex-wrap gap-6">
        <Link href="/hi/contact" className="text-link">खेत के बारे में पूछें</Link>
        <Link href="/hi" className="text-link">मुख्य पृष्ठ</Link>
      </p>
    </div>
  );
}