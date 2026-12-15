import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { WholesaleForm } from "@/components/WholesaleForm";
import { farmLocation } from "@/content/contact-config";
import { metadataFor } from "@/content/seo";

export const metadata: Metadata = metadataFor("/wholesale");

export default async function WholesalePage() {
  const { policy } = await publicFarm();
  return (
    <>
      <Breadcrumbs items={[{ label: "Wholesale" }]} path="/wholesale" />
      <div className="container-page section">
        <h1 className="type-h1">Wholesale enquiries</h1>
        <p className="type-deck prose-measure mt-6 text-ink-muted">
          Request a quote for Raktshali rice or wheat from {farmLocation}. This form
          accepts enquiries from {policy.minimum} kg{policy.gst === "required" ? " and requires a GSTIN" : ""}. For other questions, use the{" "}
          <Link href="/contact" className="text-link">contact form</Link>.
        </p>
        <p className="mt-4 text-sm text-ink-muted">
          Nothing on this form is an order or a contract. The farm confirms
          availability on reply. Read our <Link href="/privacy" className="text-link">privacy policy</Link> before sending.
        </p>
        <div className="mt-10 max-w-[40rem]">
          <WholesaleForm minimum={Number(policy.minimum)} gstRequired={policy.gst === "required"} />
        </div>
        <p className="mt-8">
          <Link href="/contact" className="text-link">
            General contact
          </Link>
        </p>
      </div>
    </>
  );
}