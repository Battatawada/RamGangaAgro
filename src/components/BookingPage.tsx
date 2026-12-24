import Link from "next/link";
import { publicFarm } from "@/server/farm-content";
import { availability, retailPacks } from "@/server/bookings";
import { BookingDesk } from "./BookingDesk";

export type BookingPageProps = { searchParams: Promise<{ crop?: string; track?: string; size?: string }> };
export async function BookingPage({
  searchParams,
  hi = false,
}: BookingPageProps & { hi?: boolean }) {
  const [{ crop, track, size }, { photos, business }, gates, packs] = await Promise.all([
    searchParams,
    publicFarm(hi),
    availability(),
    retailPacks(),
  ]);
  const base = hi ? "/hi" : "";
  const tracking = track === "1";
  return (
    <div className="container-page booking-page pb-16 pt-3 sm:pt-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 sm:mb-6">
        <h1 className="text-sm font-medium text-green">{hi ? "घर के लिए अनाज" : "Grain for your home"}</h1>
        <Link
          href={base + "/book" + (tracking ? "" : "?track=1")}
          className="text-link inline-flex min-h-11 items-center"
        >
          {tracking
            ? hi
              ? "नई बुकिंग"
              : "New booking"
            : hi
              ? "बुकिंग की स्थिति देखें"
              : "Track a booking"}
        </Link>
      </div>
      <BookingDesk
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
      <aside className="mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-2xl bg-green-soft p-6 sm:p-9">
        <div>
          <h2 className="type-h3">
            {hi ? "दुकान या संस्था के लिए चाहिए?" : "Buying for a business or centre?"}
          </h2>
          <p className="mt-1 text-sm">
            {hi
              ? "थोक ख़रीद के लिए मात्रा और डिलीवरी की जगह बताकर भाव पूछें।"
              : "Tell us the quantity and destination for a separate wholesale quote."}
          </p>
        </div>
        <Link className="btn btn-quiet" href={base + "/wholesale"}>
          {hi ? "थोक का भाव पूछें" : "Enquire about bulk supply"}
        </Link>
      </aside>
      <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm">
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
