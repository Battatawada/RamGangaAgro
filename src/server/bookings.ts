import "server-only";
import { sql } from "drizzle-orm";
import { getDb, type Database } from "./db";
import { contentEnabled } from "./farm-content";
import { grains, weight, type Pack, type Grain, type Receipt } from "@/content/bookings";
import type { newBooking } from "./booking-rules";
import type { z } from "zod";
import { sendTransactionalEmail } from "./mail";

export type Availability = { crop: Grain; accepting: boolean; revision: number; stock_grams: number };
export async function availability() {
  if (!contentEnabled()) return [];
  return getDb().execute<Availability>(sql`select * from booking_availability order by crop`);
}
export async function retailPacks() {
  if (!contentEnabled()) return [];
  return getDb().execute<Pack>(sql`select p.crop,p.grams,p.price_paise,p.freight_paise,p.review_postage,p.revision,
    a.stock_grams / p.grams as stock from retail_packs p join booking_availability a using(crop)
    order by p.crop,p.grams`);
}
export const publicColumns = sql`reference,crop,grams,packs,status,price_paise,freight_paise,
  case when status in ('dispatched','delivered') then tracking else '' end as tracking`;

export async function createBooking(
  d: z.infer<typeof newBooking>,
  db: Pick<Database, "transaction"> = getDb(),
) {
  return db.transaction(async (tx) => {
    const [gate] = await tx.execute(
      sql`select accepting from booking_availability where crop=${d.crop}
        and stock_grams >= ${d.packs * d.grams} for share`,
    );
    if (gate?.accepting) {
      const [pack] =
        await tx.execute<Pick<Pack, "price_paise" | "freight_paise">>(sql`select price_paise,freight_paise from retail_packs where crop=${d.crop} and grams=${d.grams}
        and revision=${d.revision} and price_paise is not null and (freight_paise is not null or review_postage) for share`);
      if (pack) {
        const [created] = await tx.execute<Receipt>(sql`
        insert into harvest_bookings(request_key,crop,grams,packs,name,email,phone,pin,language,address,price_paise,freight_paise)
        values(${d.key},${d.crop},${d.grams},${d.packs},${d.name},${d.email},${d.phone},${d.pin},${d.language},${d.address},${pack.price_paise},${pack.freight_paise})
        on conflict(request_key) do nothing returning ${publicColumns}`);
        if (created) return { created: true, receipt: created };
      }
    }
    // A lost response can be retried safely, even after bookings close.
    const [existing] = await tx.execute<Receipt>(sql`select ${publicColumns} from harvest_bookings
      where request_key=${d.key} and email=${d.email} and crop=${d.crop} and grams=${d.grams} and packs=${d.packs} and address=${d.address}
      and pin=${d.pin} and name=${d.name} and phone=${d.phone}`);
    return { created: false, receipt: existing, closed: true };
  });
}

export function sendReceipt(d: z.infer<typeof newBooking>, reference: string) {
  const hi = d.language === "hi";
  return sendTransactionalEmail({
    to: d.email,
    subject:
      (hi ? "राम गंगा नैचुरल्स · बुकिंग अनुरोध " : "Ram Ganga Naturals · Booking request ") + reference,
    text: [
      hi ? "आपका अनुरोध मिल गया है।" : "Thank you. We received your request.",
      grains[d.crop][hi ? 1 : 0] + " · " + d.packs + " × " + weight(d.grams, hi),
      (hi ? "बुकिंग नंबर " : "Reference ") + reference,
      hi
        ? "हम स्टॉक और डिलीवरी जाँचकर आपसे संपर्क करेंगे। अभी बुकिंग पक्की नहीं हुई है और कोई भुगतान नहीं लिया गया है।"
        : "We’ll check stock and delivery with you. No grain has been reserved and no payment has been taken.",
      hi
        ? "इसी ईमेल पते और बुकिंग नंबर से स्थिति देखें।"
        : "Check progress with this email address and your reference.",
      "https://rgagro.me" + (hi ? "/hi" : "") + "/book?track=1",
    ].join("\n\n"),
  });
}
