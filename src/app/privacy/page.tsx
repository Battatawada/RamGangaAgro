import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { privacyServiceFlags } from "@/content/privacy-services";
import { metadataFor } from "@/content/seo";
import { farmTeam } from "@/content/contact-config";

export const metadata: Metadata = metadataFor("/privacy");

const LAST_UPDATED = "29 December 2026";

export default async function PrivacyPage() {
  const { policy, business, policyDate } = await publicFarm();
  const { googleAnalytics, simpleAnalytics, transactionalEmail } =
    privacyServiceFlags();

  return (
    <>
      <Breadcrumbs items={[{ label: "Privacy" }]} path="/privacy" />
      <div className="container-page section">
        <h1 className="type-h1">Privacy</h1>
        <p className="type-caption mt-4">
          Last updated: {(policy.privacy && policyDate) || LAST_UPDATED}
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
        {policy.privacy ? (
          <div className="prose-page mt-8 whitespace-pre-wrap">
            {policy.privacy}
          </div>
        ) : (
          <div className="prose-page mt-8">
            <p className="text-ink-muted">
              This page explains what Ram Ganga Naturals collects on rgagro.me, why
              it is kept, and how you can ask for removal.
            </p>

            <h2 className="type-h2 mt-10">Who we are</h2>
            <p className="mt-4 text-ink-muted">
              {farmTeam.en.owner} owns Ram Ganga Naturals in Mamoni, Shahbad tehsil,
              Baran district, Rajasthan 325217. {farmTeam.en.orders} handles order enquiries.
              You can reach us through the{" "}
              <Link href="/contact" className="text-link">
                contact page
              </Link>
              .
            </p>

            <h2 className="type-h2 mt-10">What we collect</h2>
            <p className="mt-4 text-ink-muted"><strong>Household bookings.</strong> We store your name, contact details, delivery address and PIN, selected pack, quantity, charges, booking reference, progress and shipping details to manage your request and arrange delivery. We use the reference and email address to show your status. Wholesale enquiries may be emailed to our farm team for follow-up.</p>
            <p className="mt-4 text-ink-muted">
              <strong>Contact form.</strong> When you send a message, we store
              your name, email address, message text, and the time it arrived.
            </p>
            <p className="mt-4 text-ink-muted">
              <strong>Harvest waitlist.</strong> When you join the list, we
              store your email (in lower case), which form you used, the time
              you gave consent, and a hashed token so an unsubscribe link can be
              matched later.
            </p>
            <p className="mt-4 text-ink-muted">
              <strong>Wholesale enquiries.</strong> We store your name and email
              with your company, phone number, crop, quantity, destination,
              and any GSTIN, buyer requirements or sample request you provide so the farm can respond to your
              enquiry.
            </p>
            {process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() ? (
              <p className="mt-4 text-ink-muted">
                We use Sentry to diagnose errors. Reports can include the page
                address, browser information and technical details of the error.
              </p>
            ) : null}
            {simpleAnalytics ? (
              <p className="mt-4 text-ink-muted">
                <strong>Analytics.</strong> Simple Analytics records page views
                and events such as contact submits, waitlist signups, and taps
                on published phone or email links. It does not set a cookie and
                it does not build a profile of you. We do not sell this data.
              </p>
            ) : null}
            {googleAnalytics ? (
              <p className="mt-4 text-ink-muted">
                <strong>Analytics.</strong> If you accept analytics cookies,
                Google Analytics 4 may record page views and basic events such
                as contact submits, waitlist signups, and taps on published
                phone or email links. We do not sell this data.
              </p>
            ) : null}

            <h2 className="type-h2 mt-10">Why we use it</h2>
            <ul className="mt-4 list-disc pl-5 text-ink-muted">
              <li>Contact messages — so the farm can read and reply to you.</li>
              <li>
                Waitlist addresses — to send one email when the next harvest is
                available, if you asked for that.
              </li>
              {simpleAnalytics || googleAnalytics ? (
                <li>
                  Analytics — to understand how the site is used and fix
                  problems.
                </li>
              ) : null}
              <li>
                Short-lived technical records — to limit spam on forms (about
                one hour, tied to your network address, not your email).
              </li>
            </ul>

            <h2 className="type-h2 mt-10">Email we send</h2>
            <p className="mt-4 text-ink-muted">
              We use Brevo to email you a booking receipt and updates when the status changes.
              Our team receives separate alerts with a booking reference. Booking does not
              subscribe you to harvest news.
            </p>
            {transactionalEmail ? (
              <p className="mt-4 text-ink-muted">
                After a contact or wholesale enquiry we request an automatic
                confirmation through our email provider (Brevo). Waitlist
                members may receive one email for the next harvest when grain is
                ready. You can unsubscribe any time on the{" "}
                <Link href="/unsubscribe" className="text-link">
                  unsubscribe page
                </Link>
                .
              </p>
            ) : (
              <p className="mt-4 text-ink-muted">
                We keep your enquiry for the farm to answer by email. You can
                unsubscribe any time on the{" "}
                <Link href="/unsubscribe" className="text-link">
                  unsubscribe page
                </Link>
                .
              </p>
            )}

            <h2 className="type-h2 mt-10">Cookies</h2>
            <p className="mt-4 text-ink-muted">
              After a successful waitlist signup, a short-lived cookie (
              <code>rga_followed</code>) for about ten minutes lets the next
              page confirm the form worked. It does not contain your email.
              {simpleAnalytics
                ? " Simple Analytics is on for this deployment. It does not set an analytics cookie."
                : googleAnalytics
                  ? " If you accept analytics, Google Analytics may set its own cookies. You can change your choice from the cookie notice on the site."
                  : " No analytics cookies are configured on this deployment."}
            </p>

            <h2 className="type-h2 mt-10">Who can see your data</h2>
            <p className="mt-4 text-ink-muted">
              Oracle Cloud hosts the site and Cloudflare routes traffic to it.
              We store orders, enquiries and waitlist entries in a database hosted by Neon.
              Clerk handles customer and staff sign-in and may use cookies to keep you signed in.
              You can use the public forms without an account.
              {transactionalEmail
                ? " Brevo processes outbound confirmation mail."
                : null}
              {simpleAnalytics
                ? " Simple Analytics processes those page views."
                : null}
              {googleAnalytics
                ? " Google processes analytics data you consent to."
                : null}
            </p>

            <p className="mt-4 text-ink-muted">
              PayU processes payments on its own checkout page. We share the order reference,
              description and amount and record the payment status. We do not collect your
              card number or UPI PIN. We give India Post the delivery details needed to ship your parcel.
            </p>
            <h2 className="type-h2 mt-10">How long we keep it</h2>
            <p className="mt-4 text-ink-muted">
              {policy.retention ||
                "We keep enquiries until the farm deletes them."}{" "}
              Unsubscribing marks your address as inactive and records when you
              left the list. It does not erase your enquiry or delete the
              subscription record. You can request deletion separately.
            </p>

            <h2 className="type-h2 mt-10">Your choices</h2>
            <p className="mt-4 text-ink-muted">
              You can unsubscribe from harvest emails on the{" "}
              <Link href="/unsubscribe" className="text-link">
                unsubscribe page
              </Link>
              . To ask about, correct or delete your information, use the{" "}
              <Link href="/contact" className="text-link">
                contact form
              </Link>{" "}
              and include the email address you used.
            </p>

            <h2 className="type-h2 mt-10">Changes</h2>
            <p className="mt-4 text-ink-muted">
              If this policy changes, we will update the date at the top of this
              page.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
