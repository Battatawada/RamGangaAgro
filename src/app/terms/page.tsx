import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { metadataFor } from "@/content/seo";
import { farmTeam } from "@/content/contact-config";

export const metadata: Metadata = metadataFor("/terms");

const LAST_UPDATED = "29 December 2026";

export default async function TermsPage() {
  const { policy, business, policyDate } = await publicFarm();
  return (
    <>
      <Breadcrumbs items={[{ label: "Terms" }]} path="/terms" />
      <div className="container-page section">
        <h1 className="type-h1">Terms</h1>
        <p className="type-caption mt-4">
          Last updated: {(policy.terms && policyDate) || LAST_UPDATED}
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
            <h2 className="type-h2">Business and order enquiries</h2>
            <p className="mt-4 text-ink-muted">
              {farmTeam.en.owner} owns Ram Ganga Naturals. We ship Raktshali rice and
              whole bajra from Mamoni, Shahbad, Baran district, Rajasthan 325217.
              For help with an order, contact {farmTeam.en.orders} at{" "}
              <a className="text-link" href="mailto:orders@rgagro.me">orders@rgagro.me</a>
              {business.phone && <> or call <a className="text-link" href={"tel:" + business.phone.replace(/[^+0-9]/g, "")}>{business.phone}</a></>}.
            </p>

            <h2 className="type-h2 mt-10">Household bookings</h2>
            <p className="mt-4 text-ink-muted">
              Check the pack size, quantity, address and postage before you order.
              For paid orders we reserve grain during checkout and email confirmation
              once PayU verifies payment. For unpaid bookings we confirm postage
              and reserve stock once you agree.
            </p>
            <h2 className="type-h2 mt-10 scroll-mt-28" id="shipping">Shipping and delivery</h2>
            <p className="mt-4 text-ink-muted">
              Enter your PIN at checkout to see the delivery charge. We dispatch
              paid orders by India Post within 2–3 business days of confirmation.
              Delivery usually takes another 3–10 business days, depending on your PIN.
            </p>
            <h2 className="type-h2 mt-10 scroll-mt-28" id="refunds">Cancellations, returns and refunds</h2>
            <p className="mt-4 text-ink-muted">
              To change or cancel an order, email <a href="mailto:orders@rgagro.me" className="text-link">orders@rgagro.me</a>{" "}
              with your order number before dispatch. We refund the full amount if you cancel before dispatch.
              If your order arrives damaged or you receive the wrong item, contact us
              with your order number so we can arrange a replacement or refund. Please contact us before returning a parcel.
            </p>
            <p className="mt-4 text-ink-muted">
              We initiate refunds to your original payment method within 5 business days of approval.
              Your bank may take additional time to credit the money. If you were debited
              without receiving confirmation, email us the payment reference before trying again.
            </p>
            <h2 className="type-h2 mt-10">Enquiries and availability</h2>
            <p className="mt-4 text-ink-muted">
              Use the{" "}
              <Link href="/wholesale" className="text-link">
                wholesale form
              </Link>{" "}
              to request a quote. The farm confirms availability, quantities,
              prices and delivery arrangements in writing. An automatic reply
              acknowledges receipt only. No payment is required for an enquiry.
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
