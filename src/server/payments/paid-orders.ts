import "server-only";
import { sql } from "drizzle-orm";
import type { z } from "zod";
import { packPrice, type ShopGrain } from "@/content/bookings";
import { getDb } from "../db";
import { parcelQuote } from "../postal";
import type { newBooking } from "../booking-rules";
import { flushBookingMail } from "../booking-mail";
import { checkLink, createLink, invoiceFor, liveMerchant, type Charge } from "./payu-live";

type Attempt = Charge & { crop:ShopGrain; state:"starting"|"pending"|"paid"|"expired"; grams:number; language:"hi"|"en" };
type Basket = z.output<typeof newBooking> & { total:number };
export const receiptPath = (id:string) => "/order/" + id;

// Only the winner of the request-key insert reserves grain. No network calls inside a transaction.
export async function beginOrder(b:Basket) {
  const merchant = liveMerchant();
  if (!merchant) return {error:"closed"} as const;
  const {crop,grams,packs,pin,language,key,name,address,email,phone} = b;
  const delivery = JSON.stringify({name,address,email,phone,pin});
  const mass = grams*packs;
  const db = getDb();
  const result = await db.transaction(async tx => {
    const [stock] = await tx.execute(sql`select accepting,stock_grams from booking_availability where crop=${crop} for update`);
    const [prior] = await tx.execute<{id:string}>(sql`select id from payu_checkouts where request_key=${key}
      and merchant=${merchant} and crop=${crop} and grams=${grams} and packs=${packs} and price*packs+freight=${b.total}
      and (delivery=${delivery}::jsonb or state in ('paid','expired'))`);
    if (prior) return {path:receiptPath(prior.id)};
    if (!stock?.accepting || Number(stock.stock_grams)<mass) return {error:"closed"} as const;
    const [pack] = await tx.execute<{price_paise:number;freight_paise:number|null;review_postage:boolean}>(sql`
      select price_paise,freight_paise,review_postage from retail_packs where crop=${crop}
      and grams=${grams} and revision=${b.revision} and price_paise>=100 for share`);
    if (!pack) return {error:"closed"} as const;
    const price = packPrice(b.crop,grams,packs,pack.price_paise);
    const freight = pack.review_postage ? parcelQuote(pin,mass) : pack.freight_paise;
    if (freight===null) return {error:"pin"} as const;
    if (price*packs+freight!==b.total) return {error:"closed"} as const;
    const [row] = await tx.execute<Attempt>(sql`insert into payu_checkouts
      (merchant,request_key,crop,language,grams,packs,price,freight,delivery,next_check)
      values (${merchant},${key},${crop},${language},${grams},${packs},${price},${freight},${delivery}::jsonb,now()+interval '2 minutes')
      returning *`);
    await tx.execute(sql`update booking_availability set stock_grams=stock_grams-${mass},revision=revision+1 where crop=${crop}`);
    return {row};
  });
  if (!result.row) return result;
  const row = result.row;
  try {
    // No delivery by PayU. A link can only leave this process after the pending state commits.
    const path = await createLink(row);
    const active = await db.execute(sql`update payu_checkouts set state='pending',updated_at=now(),next_check=now()
      where id=${row.id} and state='starting' returning id`);
    if (active.length) return {path};
  } catch {
    await release(row);
  }
  return {path:receiptPath(row.id)};
}

async function release(row:Attempt) {
  await getDb().transaction(async tx => {
    const changed = await tx.execute(sql`update payu_checkouts set state='expired',updated_at=now(),delivery=null
      where id=${row.id} and state=${row.state} and state in ('starting','pending') returning id`);
    if (changed.length) await tx.execute(sql`update booking_availability set stock_grams=stock_grams+${row.grams*row.packs},
      revision=revision+1 where crop=${row.crop}`);
  });
}

async function confirm(row:Attempt) {
  const saved = await getDb().transaction(async tx => {
    const [current] = await tx.execute(sql`select id from payu_checkouts where id=${row.id} and state='pending' for update`);
    if (!current) return;
    const [booking] = await tx.execute<{id:string;revision:number}>(sql`
      insert into harvest_bookings(request_key,crop,grams,packs,name,email,phone,pin,language,address,status,
        price_paise,freight_paise,payu_invoice,mail_pending,mail_queue)
      select id,crop,grams,packs,delivery->>'name',delivery->>'email',delivery->>'phone',delivery->>'pin',
        language,delivery->>'address','confirmed',price,freight,${invoiceFor(row.id)},true,
        jsonb_build_array(jsonb_build_object('status','confirmed','freight',freight,'tracking',''))
      from payu_checkouts where id=${row.id} returning id,revision`);
    await tx.execute(sql`update payu_checkouts set state='paid',booking_id=${booking.id},updated_at=now(),delivery=null where id=${row.id}`);
    return booking;
  });
  if (saved) await flushBookingMail(saved);
}

// Callback fields never establish success. Lease checks across redirects and the background job.
export async function reconcile(id:string) {
  const [row] = await getDb().execute<Attempt>(sql`update payu_checkouts set next_check=now()+interval '30 seconds'
    where id=${id} and state in ('pending','starting') and next_check<=now() returning *`);
  if (!row) return;
  if (row.state==="starting") return release(row);
  const result = await checkLink(row);
  if (result.state==="expired") await release(row);
  if (result.state==="paid") await confirm(row);
  if (result.state==="pending") return result.url;
}

export async function receipt(id:string) {
  const [row] = await getDb().execute<Omit<Attempt,"merchant"> & {reference:string|null;status:string|null}>(sql`
    select c.id,c.crop,c.state,c.grams,c.packs,c.price,c.freight,c.language,b.reference,b.status from payu_checkouts c
    left join harvest_bookings b on b.id=c.booking_id where c.id=${id}`);
  return row;
}

export async function sweepOrders() {
  const due = await getDb().execute<{id:string}>(sql`select id from payu_checkouts
    where state in ('starting','pending') and next_check<=now() order by next_check limit 20`);
  for (const {id} of due) {
    try { await reconcile(id); }
    catch { console.error("PayU verification deferred",invoiceFor(id)); }
  }
}
