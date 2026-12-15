import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "संपर्क — राम गंगा एग्रो",
  description: `मामोनी, बारां में राम गंगा एग्रो से संपर्क करें।`,
  alternates: { canonical: `${site.url}/contact` },
  robots: { index: false, follow: true },
};

export default function HindiContactPage() {
  return (
    <div className="container-page section max-w-[40rem]">
      <p className="type-caption text-ink-muted">
        <Link href="/contact" className="text-link">
          English contact form
        </Link>
      </p>
      <h1 className="type-h1 mt-6">संपर्क</h1>
      <p className="mt-6 text-ink-muted">
        रक्तशाली चावल, गेहूँ या प्राकृतिक खेती के बारे में अपना सवाल लिखें।
        हम आपके ईमेल पते पर जवाब दे सकते हैं।
      </p>
      <div className="mt-8">
        <ContactForm hindi />
      </div>
      <Link className="text-link mt-8 inline-block" href="/hi">मुख्य पृष्ठ</Link>
    </div>
  );
}