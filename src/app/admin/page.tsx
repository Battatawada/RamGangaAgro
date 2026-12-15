import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { DecorativeMark } from "@/components/illustrations/DecorativeMark";
import { privacyServiceFlags } from "@/content/privacy-services";
import { adminOverview } from "@/server/admin-overview";

export const metadata: Metadata = {
  title: "Farm dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const { waitlist, enquiries } = await adminOverview();
  const { business: publicContact } = await publicFarm();
  const services = privacyServiceFlags();
  const settings = [
    ["Confirmation emails", services.transactionalEmail],
    ["Reply address", process.env.TRANSACTIONAL_REPLY_TO?.trim()],
    ["Clerk webhook secret", process.env.CLERK_WEBHOOK_SIGNING_SECRET?.trim()],
    ["Error reporting", process.env.NEXT_PUBLIC_SENTRY_DSN?.trim()],
    ["Visitor analytics", services.simpleAnalytics || services.googleAnalytics],
    ["Public email", publicContact.email],
    ["Public phone", publicContact.phone],
  ] as const;

  return (
    <div className="container-page section">
      <div className="flex items-end justify-between gap-6">
        <h1 className="type-h1">Farm dashboard</h1>
        <DecorativeMark id="seeds" className="hidden h-20 w-44 sm:block" />
      </div>
      <div className="mt-12 grid gap-12 lg:grid-cols-[3fr_2fr]">
        <section>
          <h2 className="type-h3">Enquiries and harvest signups</h2>
          <table className="mt-6 w-full text-right tabular-nums">
            <thead className="text-sm text-ink-muted">
              <tr>
                <th scope="col" className="py-3 text-left">
                  Form
                </th>
                <th scope="col">Total</th>
                <th scope="col">Last 7 days</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["Active waitlist", waitlist],
                  ["All enquiries", enquiries],
                ] as const
              ).map(([name, row]) => (
                <tr key={name} className="border-t border-line">
                  <th scope="row" className="py-5 text-left font-normal">
                    {name}
                  </th>
                  {row ? (
                    <>
                      <td className="type-h3">{row.total}</td>
                      <td>{row.recent}</td>
                    </>
                  ) : (
                    <td colSpan={2}>Unavailable</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-sm text-ink-muted">
            Recent signups include people who rejoined. General and wholesale
            messages share one inbox. Open Enquiries to read and track replies.
          </p>
          {(!waitlist || !enquiries) && (
            <p role="status" className="mt-4 text-raktshali">
              Check the database connection and the enquiry totals view, then
              reload.
            </p>
          )}
          <nav
            aria-label="Review public forms"
            className="mt-8 flex flex-wrap gap-6"
          >
            <Link className="text-link" href="/contact">
              Contact
            </Link>
            <Link className="text-link" href="/wholesale">
              Wholesale
            </Link>
            <Link className="text-link" href="/follow">
              Waitlist
            </Link>
          </nav>
        </section>
        <section className="bg-green-soft p-6 sm:p-8">
          <h2 className="type-h3">Website settings</h2>
          <dl className="my-5 grid gap-3">
            {settings.map(([name, present]) => (
              <div key={name} className="flex justify-between gap-4">
                <dt>{name}</dt>
                <dd className={present ? "text-green" : "text-raktshali"}>
                  {present ? "Set" : "Unset"}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-ink-muted">
            These checks show which settings are present. Test delivery and
            reporting separately.
          </p>
        </section>
      </div>
    </div>
  );
}
