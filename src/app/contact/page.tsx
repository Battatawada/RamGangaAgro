import { Brand } from "@/components/Brand";
import { publicFarm } from "@/server/farm-content";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ContactChannels } from "@/components/ContactChannels";
import { ContactForm } from "@/components/ContactForm";
import { TrustBlock } from "@/components/TrustBlock";
import { farmTeam } from "@/content/contact-config";
import { metadataFor } from "@/content/seo";

export const metadata: Metadata = metadataFor("/contact");

export default async function ContactPage() {
  const { business } = await publicFarm();
  return (
    <>
      <Breadcrumbs items={[{ label: "Contact" }]} path="/contact" />
      <div className="contact-page container-page section">
        <h1 className="type-h1">Contact</h1>
        <p className="type-deck prose-measure mt-6 text-ink-muted">
          Ask us about Raktshali rice, whole bajra, delivery or a visit to our farm in Mamoni.
        </p>

        <ContactChannels phone={business.phone} email={business.email} responseTime={business.responseTime} />

        <div className="mt-12 grid items-start gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(220px,0.7fr)] lg:gap-20">
          <ContactForm />
          <aside className="max-w-[36ch] border-t border-line pt-6 lg:border-t-0 lg:pt-0">
            <h2 className="type-h3">Order support</h2>
            <p className="mt-4 text-ink-muted">
              Email {farmTeam.en.orders} at{" "}
              <a className="text-link" href="mailto:orders@rgagro.me">orders@rgagro.me</a>.
              If you have an order number, include it so we can find your booking.
            </p>
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              <Link className="text-link" href="/terms#shipping">Shipping and delivery</Link>
              <Link className="text-link" href="/terms#refunds">Returns and refunds</Link>
            </p>
            <h2 className="type-h3 mt-10">Ram Ganga Naturals</h2>
            <TrustBlock />
            <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
              <Link href="/follow" className="text-link">
                Harvest waitlist
              </Link>
              <Link href="/grow" className="text-link">
                What we grow
              </Link>
              <Link href="/wholesale" className="text-link">
                Wholesale
              </Link>
            </p>
            <Brand compact />
          </aside>
        </div>
      </div>
    </>
  );
}
