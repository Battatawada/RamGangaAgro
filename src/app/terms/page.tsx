import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { metadataFor } from "@/content/seo";

export const metadata: Metadata = metadataFor("/terms");

const LAST_UPDATED = "15 December 2026";

export default async function TermsPage() {
  const { policy, business, policyDate } = await publicFarm();
  return (
    <>
      <Breadcrumbs items={[{ label: "Terms" }]} path="/terms" />
      <div className="container-page section">
        <h1 className="type-h1">Terms</h1>
        <p className="type-caption mt-4">
          Last updated: {policyDate || LAST_UPDATED}
        </p>

        {business.legalName && (
          <p className="mt-5">
            {business.legalName} {business.entity}
          </p>
        )}
        {business.postalAddress && <p>{business.postalAddress}</p>}
        {business.privacyEmail && (
          <p className="mt-4">
            Privacy and grievances ·{" "}
            <a className="text-link" href={"mailto:" + business.privacyEmail}>
              {business.privacyEmail}
            </a>
          </p>
        )}
        {policy.terms ? (
          <div className="prose-page mt-8 whitespace-pre-wrap">
            {policy.terms}
          </div>
        ) : (
          <div className="prose-page mt-8">
            <h2 className="type-h2">What this site is</h2>
            <p className="mt-4 text-ink-muted">
              Ram Ganga Naturals publishes information about its farm at Mamoni,
              Baran district, Rajasthan. You can request a household booking for available packs. Enquiries and waitlist signups are not
              orders.
            </p>

            <h2 className="type-h2 mt-10">Household bookings</h2>
            <p className="mt-4 text-ink-muted">Review the grain subtotal before submitting. Where postage is estimated, we check the packed parcel and destination, then ask you to agree to the final amount including delivery and any applicable taxes. Your reference acknowledges the request. We reserve grain only after you and the farm confirm the total and availability. To request a change or cancellation, contact us with your reference before dispatch. No online payment is taken.</p>
            <h2 className="type-h2 mt-10">Enquiries and availability</h2>
            <p className="mt-4 text-ink-muted">
              Use the{" "}
              <Link href="/wholesale" className="text-link">
                wholesale form
              </Link>{" "}
              to request a quote. The farm confirms availability, quantities,
              prices and delivery arrangements in writing. An automatic reply
              acknowledges receipt only. This website does not accept payments.
            </p>

            <h2 className="type-h2 mt-10">Harvest waitlist</h2>
            <p className="mt-4 text-ink-muted">
              Joining the waitlist requests one email when the next harvest is
              ready. It does not reserve grain or guarantee a price or harvest
              date. You can{" "}
              <Link href="/unsubscribe" className="text-link">
                unsubscribe
              </Link>{" "}
              at any time.
            </p>

            <h2 className="type-h2 mt-10">Using the forms</h2>
            <p className="mt-4 text-ink-muted">
              Use your own contact details or those you have permission to
              share. Please keep messages relevant to the farm and leave out
              passwords, payment details and identity documents.
            </p>

            <h2 className="type-h2 mt-10">Content and copyright</h2>
            <p className="mt-4 text-ink-muted">
              Ask the farm before republishing text or drawings. Illustrations
              are not photographs of the farm unless labelled as such.
            </p>

            <h2 className="type-h2 mt-10">Contact and privacy</h2>
            <p className="mt-4 text-ink-muted">
              <Link href="/contact" className="text-link">
                Contact the farm
              </Link>{" "}
              with questions. Messages are handled as described on the{" "}
              <Link href="/privacy" className="text-link">
                privacy page
              </Link>
              .
            </p>
          </div>
        )}
      </div>
    </>
  );
}
