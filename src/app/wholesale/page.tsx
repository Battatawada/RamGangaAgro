import { WholesaleRates } from "@/components/WholesaleRates";
import { PhotoReel } from "@/components/PhotoReel";
import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { WholesaleForm } from "@/components/WholesaleForm";
import { farmLocation } from "@/content/contact-config";
import { metadataFor } from "@/content/seo";

export const metadata: Metadata = metadataFor("/wholesale");

export default async function WholesalePage({ searchParams }: { searchParams: Promise<{ crop?: string }> }) {
  const { policy, business, photos } = await publicFarm();
  const { crop } = await searchParams;
  const views = ["rice", "farm", "grain", "path"].flatMap(slot => photos.filter(p => p.slot === slot));
  return (
    <>
      <Breadcrumbs items={[{ label: "Wholesale" }]} path="/wholesale" />
      <div className="container-page trade-layout">
        <aside className="trade-desk">
          <h1 className="type-h1">Raktshali rice in bulk</h1>
          <p className="mt-5">We grow our rice in {farmLocation}. Send us your quantity and delivery PIN for a quote including packing and freight.</p>
          <WholesaleRates />
          <p className="trade-sample">If you’d like to cook a trial batch, ask for a sample. You’re welcome to visit the farm too.</p>
          <a href="#quote" className="btn btn-primary mt-6 lg:hidden">Request a quote</a>
          <div className="mt-8"><PhotoReel views={views} label="Grain and fields in Mamoni" /></div>
          <div className="mt-3 grid justify-items-start gap-2 border-t border-line pt-6">
            <h2 className="type-h3">Talk to the farm</h2>
            {business.dispatchPin && <p className="text-sm">Dispatch from {business.dispatchPin}, Rajasthan</p>}
            {business.phone && <a className="text-link" href={"tel:" + business.phone.replace(/[^+0-9]/g, "")}>{business.phone}</a>}
            <a className="text-link" href="mailto:wholesale@rgagro.me">wholesale@rgagro.me</a>
          </div>
        </aside>
        <section id="quote" className="quote-sheet scroll-mt-28">
          <h2 className="type-h2">Request a quote</h2>
          <p className="mb-7 mt-3 text-sm">Enquiries from {policy.minimum} kg. {policy.gst === "required" ? "GSTIN required." : "GSTIN optional."} This is an enquiry only. No order or payment is taken.</p>
          <WholesaleForm minimum={Number(policy.minimum)} gstRequired={policy.gst === "required"}
            product={crop === "wheat" ? "wheat" : "raktshali-rice"} />
          <div className="mt-6 flex flex-wrap gap-5 text-sm">
            <Link href="/book" className="text-link">Household packs</Link>
            <Link href="/privacy" className="text-link">Privacy policy</Link>
            <Link href="/contact" className="text-link">General contact</Link>
            <Link href="/grow/raktshali-rice" className="text-link">View rice</Link>
          </div>
        </section>
      </div>
    </>
  );
}
