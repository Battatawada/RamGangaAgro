import "server-only";
import { sql } from "drizzle-orm";
import { getDb, type Database } from "./db";
import { contentEnabled } from "./farm-content";
import { packPrice, type Pack, type Grain, type Receipt } from "@/content/bookings";
import type { newBooking } from "./booking-rules";
import type { z } from "zod";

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
export const publicColumns = sql`reference,payu_invoice,crop,grams,packs,status,price_paise,freight_paise,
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
      if (pack && pack.price_paise !== null) {
        const unit = packPrice(d.crop, d.grams, d.packs, pack.price_paise);
        const [created] = await tx.execute<Receipt>(sql`
        insert into harvest_bookings(request_key,crop,grams,packs,name,email,phone,pin,language,address,price_paise,freight_paise,mail_pending,mail_queue)
        values(${d.key},${d.crop},${d.grams},${d.packs},${d.name},${d.email},${d.phone},${d.pin},${d.language},${d.address},${unit},${pack.freight_paise},true,
          ${JSON.stringify([{status:"requested", freight:pack.freight_paise, tracking:""}])}::jsonb)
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
