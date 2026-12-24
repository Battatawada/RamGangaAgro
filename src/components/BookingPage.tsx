import Link from "next/link";
import Image from "next/image";
import { publicFarm } from "@/server/farm-content";
import { availability, retailPacks } from "@/server/bookings";
import { BookingDesk } from "./BookingDesk";
import { customerIdentity } from "@/server/customer";
import { flags } from "@/server/flags";

export type BookingPageProps = { searchParams: Promise<{ crop?: string; track?: string; size?: string }> };
export async function BookingPage({
  searchParams,
  hi = false,
}: BookingPageProps & { hi?: boolean }) {
  const [{ crop, track, size }, { photos, business }, gates, packs, identity] = await Promise.all([
    searchParams,
    publicFarm(hi),
    availability(),
    retailPacks(),
    flags.ACCOUNTS_ENABLED ? customerIdentity().catch(() => null) : null,
  ]);
  const base = hi ? "/hi" : "";
  const tracking = track === "1";
  const field = photos.find(p => p.slot === "rows") ?? photos.find(p => p.slot === "farm");
  return (
    <div className="container-page booking-page pb-12">
      {tracking && <Link href={base + "/book"} className="text-link mb-3 inline-flex min-h-11 items-center">
        {hi ? "नई बुकिंग" : "New booking"}
      </Link>}
      <BookingDesk
        account={flags.ACCOUNTS_ENABLED}
        profile={identity?.email ? { name: identity.name, email: identity.email } : undefined}
        key={String(tracking) + crop + size}
        initialSize={size === "500" ? 500 : 1000}
        hi={hi}
        tracking={tracking}
        initial={crop === "wheat" ? "wheat" : "raktshali-rice"}
        photos={photos.filter((p) =>
          ["rice", "grain", "rows", "farm", "wheat", "path"].includes(p.slot),
        )}
        packs={packs.map((p) => ({
          ...p,
          stock: gates.find((g) => g.crop === p.crop)?.accepting ? Math.min(20, p.stock) : 0,
        }))}
      />
      {!tracking && <aside className="booking-wholesale">
        {field && <Image src={"/farm-photo/" + field.slot} alt={field.description}
          width={400} height={260} unoptimized className="object-cover" />}
        <div>
          <h2 className="type-h3">
            {hi ? "थोक में रक्तशाली चावल" : "Raktshali for trade"}
          </h2>
          <p className="mt-2 max-w-[50ch] text-ink-muted">
            {hi
              ? "अपनी दुकान या रसोई के लिए पहले चावल आज़माना चाहें तो हम नमूना भेज सकते हैं। आप मामोनी आकर हमारा खेत भी देख सकते हैं।"
              : "Try a sample in your kitchen or visit us in Mamoni. For a delivered price, tell us how many kilos you need and where to send them."}
          </p>
        </div>
        <Link href={base + "/wholesale"}>
          {hi ? "थोक का भाव पूछें" : "Wholesale enquiry"}
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
        </Link>
      </aside>}
      <div className="booking-support mt-4 flex flex-wrap gap-x-6 text-sm">
        <a className="text-link" href="mailto:orders@rgagro.me">orders@rgagro.me</a>
        <Link className="text-link" href={base + "/contact"}>
          {hi
            ? "बुकिंग बदलने या रद्द करने के लिए संपर्क करें"
            : "Contact us to change or cancel a booking"}
        </Link>
        {business.phone && (
          <a className="text-link" href={"tel:" + business.phone.replace(/[^+0-9]/g, "")}>
            {business.phone}
          </a>
        )}
        <Link className="text-link" href={base + "/terms"}>
          {hi ? "शर्तें" : "Booking terms"}
        </Link>
      </div>
    </div>
  );
}
