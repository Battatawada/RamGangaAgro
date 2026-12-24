import { headers } from "next/headers";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default async function NotFound() {
  if ((await headers()).get("x-rga-language") === "hi") {
    return <div className="container-page section">
      <h1 className="type-h1">यह पन्ना नहीं मिला।</h1>
      <p className="my-6">हो सकता है कि लिंक पुराना हो या पन्ने का पता बदल गया हो।</p>
      <div className="flex flex-wrap gap-6">
        <Link href="/hi" className="text-link">मुख्य पृष्ठ</Link>
        <Link href="/hi/our-farm" className="text-link">हमारा खेत</Link>
        <Link href="/hi/grow" className="text-link">फ़सलें</Link>
      </div>
    </div>;
  }
  return (
    <div className="container-page section">
      <h1 className="type-h1">That page is not here.</h1>
      <div className="prose-page mt-8">
        <p className="text-ink-muted">
          The address may be old, or the page may not have been written yet.
        </p>
        <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/" className="text-link">
            Back to the farm
          </Link>
          <Link href="/our-farm" className="text-link">
            Our farm
          </Link>
          <Link href="/grow" className="text-link">
            What we grow
          </Link>
        </p>
      </div>
    </div>
  );
}
