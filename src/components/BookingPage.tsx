import { liveMerchant } from "@/server/payments/payu-live";
import { adminActor } from "@/server/admin-access";
import { notFound } from "next/navigation";
import { hasPayuTest } from "@/server/payments/payu-test";
import { headers } from "next/headers";
import { requestNonce } from "@/server/request-nonce";
import { jsonLd } from "@/content/structured-data";
import { site } from "@/content/site";
import { bajraPhotos } from "@/content/bajra";
import { grains, ready, rupees, shopGrain, shopGrains } from "@/content/bookings";
import Link from "next/link";
import { farmImage } from "@/content/farm-image";
import Image from "next/image";
import { publicFarm } from "@/server/farm-content";
import { availability, retailPacks } from "@/server/bookings";
import { BookingDesk } from "./BookingDesk";
import { customerIdentity } from "@/server/customer";
import { flags } from "@/server/flags";

export type BookingPageProps = { searchParams: Promise<{ crop?: string; track?: string; size?: string; sandbox?: string }> };
export async function BookingPage({
  searchParams,
  hi = false,
}: BookingPageProps & { hi?: boolean }) {
  const { crop, track, size, sandbox } = await searchParams;
  const grain = shopGrain(crop);
  const preview = sandbox === "1";
  if (preview) {
    await adminActor();
    if (!hasPayuTest()) notFound();
  }
  const [{ photos, business }, gates, packs, identity] = await Promise.all([
    publicFarm(hi),
    availability(),
    retailPacks(),
    flags.ACCOUNTS_ENABLED ? customerIdentity().catch(() => null) : null,
  ]);
  const base = hi ? "/hi" : "";
  const tracking = track === "1";
  const nonce = requestNonce(await headers());
  const rice = photos.find(p => p.slot === "rice" || p.slot === "grain");
  const bajra = bajraPhotos(hi);
  const cover = grain === "bajra" ? bajra[0] : rice;
  const offers = packs.filter(p => p.crop === grain && ready(p) && gates.some(g => g.crop === p.crop && g.accepting));
  const field = photos.find(p => p.slot === "rows") ?? photos.find(p => p.slot === "farm");
  return (
    <div className="container-page booking-page pb-12">
      {nonce && !tracking && !preview && cover && offers.length > 0 && (
        <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
          "@context": "https://schema.org", "@type": "Product",
          name: grains[grain][hi ? 1 : 0],
          image: site.url + farmImage(cover, 800),
          brand: { "@type": "Brand", name: site.name },
          offers: offers.map(pack => ({
            "@type": "Offer", priceCurrency: "INR", price: pack.price_paise! / 100,
            name: hi ? pack.grams + " ग्राम" : pack.grams + " g",
            url: site.url + base + "/book?crop=" + grain + "&size=" + pack.grams,
            availability: "https://schema.org/InStock",
          })),
        }) }} />
      )}
      {!tracking && <div className="shop-nav">
        <Link href={base + "/grow"}>{hi ? "हमारी फ़सलें" : "Our crops"}</Link>
        <Link href={base + "/book?track=1"}>{hi ? "बुकिंग देखें" : "Track booking"}</Link>
      </div>}
      {!tracking && <nav className="grain-switch" aria-label={hi ? "अनाज चुनें" : "Choose your grain"}>
        {shopGrains.map(slug => {
          const photo = slug === "bajra" ? bajra[0] : rice;
          const price = packs.find(p => p.crop === slug && p.grams === 1000)?.price_paise;
          return <Link key={slug} scroll={false} prefetch={false}
            href={base + "/book?crop=" + slug + (preview ? "&sandbox=1" : "")}
            aria-current={grain === slug ? "page" : undefined}>
            <Image alt="" width={52} height={52} unoptimized src={photo ? farmImage(photo, 320) : "/rg-logo.png"} />
            <span>{grains[slug][hi ? 1 : 0]}
              {price != null && <small>{rupees(price)}{hi ? " / किलो" : " / kg"}</small>}
            </span>
          </Link>;
        })}
      </nav>}
      {tracking && <Link href={base + "/book"} className="text-link mb-3 inline-flex min-h-11 items-center">
        {hi ? "नई बुकिंग" : "New booking"}
      </Link>}
      <BookingDesk
        live={!preview && Boolean(liveMerchant())}
        sandbox={preview}
        account={flags.ACCOUNTS_ENABLED}
        profile={identity?.email ? { name: identity.name, email: identity.email } : undefined}
        key={[tracking, crop, size, preview].join(":")}
        initialSize={size === "500" ? 500 : 1000}
        hi={hi}
        tracking={tracking}
        initial={grain}
        photos={[...bajra, ...photos.filter((p) =>
          ["rice", "grain", "rows", "farm", "wheat", "path"].includes(p.slot),
        )]}
        packs={packs.filter(p => p.crop === grain).map((p) => ({
          ...p,
          stock: gates.find((g) => g.crop === p.crop)?.accepting ? Math.min(20, p.stock) : 0,
        }))}
      />
      {!tracking && <aside className="booking-wholesale">
        {field && <Image src={farmImage(field, 800)} alt={field.description}
          width={400} height={260} unoptimized className="object-cover" />}
        <div>
          <h2 className="type-h3">
            {hi ? "थोक में अनाज" : "Buying in bulk?"}
          </h2>
          <p className="mt-2 max-w-[50ch] text-ink-muted">
            {hi
              ? "अपनी दुकान या रसोई के लिए नमूना माँगें या भाड़े सहित भाव पूछें।"
              : "Request a sample or a delivered price for your shop or kitchen."}
          </p>
        </div>
        <Link href={base + "/wholesale?crop=" + grain + "#quote"}>
          {hi ? "थोक का भाव पूछें" : "Wholesale enquiry"}
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
        </Link>
      </aside>}
      <div className="booking-support mt-4 flex flex-wrap gap-x-6 text-sm">
        <a className="text-link" href="mailto:orders@rgagro.me">orders@rgagro.me</a>
        <Link className="text-link" href={base + "/contact"}>
          {hi ? "बुकिंग में मदद" : "Order support"}
        </Link>
        {business.phone && (
          <a className="text-link" href={"tel:" + business.phone.replace(/[^+0-9]/g, "")}>
            {business.phone}
          </a>
        )}
        <Link className="text-link" href={base + "/terms"}>
          {hi ? "शर्तें" : "Booking terms"}
        </Link>
        <Link className="text-link" href={base + "/terms#shipping"}>
          {hi ? "डिलीवरी और रिफ़ंड" : "Shipping and refunds"}
        </Link>
      </div>
    </div>
  );
}
