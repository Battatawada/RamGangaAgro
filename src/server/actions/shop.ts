"use server";

import { sql } from "drizzle-orm";
import { z } from "zod";
import { createHash } from "node:crypto";
import { newBooking } from "../booking-rules";
import { packPrice } from "@/content/bookings";
import { testPath } from "@/content/payment-test";
import { getDb } from "../db";
import { contentEnabled } from "../farm-content";
import { getRateLimiter } from "../rate-limit";
import { bucketsFor } from "../rate-limit-policy";
import { hasPayuTest } from "../payments/payu-test";
import { findTest, resumeTest, startTest } from "../payments/test-orders";
import { retailRegion } from "@/content/postal-region";
import { parcelQuote } from "../postal";
import { getClientIp } from "./request-context";
import { adminActor } from "../admin-access";

export async function deliveryRegion(pin: string) {
  return typeof pin === "string" ? retailRegion(pin) : null;
}

const basket = newBooking.extend({
  key: z.uuidv4(),
  pin: z.string().regex(/^[1-8]\d{5}$/),
});

// The dashboard preview uses the shop layout, but can only create sandbox orders.
export async function shopTest(input: unknown) {
  await adminActor();
  const parsed = basket.safeParse(input);
  if (!parsed.success || !contentEnabled() || !hasPayuTest()) return { error:"invalid" } as const;
  const { key, crop, revision, language, grams, packs, pin, name, address, phone, email } = parsed.data;
  const delivery = JSON.stringify({ name, address, phone, pin });
  try {
    const ip = await getClientIp();
    for (const b of bucketsFor("checkout",ip)) {
      if (!await getRateLimiter().check("demo:" + b.key,b.limit,b.windowSeconds))
        return { error:"busy" } as const;
    }
    const mailbox = createHash("sha256").update(email).digest("hex");
    if (!await getRateLimiter().check("demo:inbox:" + mailbox, 5, 3600))
      return { error:"busy" } as const;
    // Match the displayed retail tariff. A carrier sandbox quote may differ from it.
    const tariff = parcelQuote(pin,grams*packs);
    const result = await getDb().transaction(async tx => {
      const [pack] = await tx.execute<{price_paise:number; freight_paise:number|null; review_postage:boolean}>(sql`
        select p.price_paise,p.freight_paise,p.review_postage from retail_packs p
        join booking_availability a using(crop)
        where p.crop=${crop} and p.grams=${grams} and p.revision=${revision}
        and p.price_paise>=100 and a.accepting and a.stock_grams>=${grams*packs} for share`);
      if (!pack) return {error:"closed"} as const;
      if (pack.review_postage && tariff === null) return {error:"pin"} as const;
      const freight = pack.review_postage ? tariff : pack.freight_paise;
      if (freight === null || freight > 300000) return {error:"weight"} as const;
      const price = packPrice(crop,grams,packs,pack.price_paise);
      const [test] = await tx.execute<{id:string}>(sql`
        insert into payment_tests (request_id,crop,mode,language,grams,price,packs,freight,recipient,delivery)
        values (${key},${crop},'payu',${language},${grams},${price},${packs},${freight},${email},${delivery}::jsonb)
        on conflict(request_id) do nothing returning id`);
      if (test) return test;
      const [existing] = await tx.execute<{id:string}>(sql`
        select id from payment_tests where request_id=${key} and crop=${crop} and mode='payu'
        and recipient=${email} and delivery=${delivery}::jsonb
        and language=${language} and grams=${grams} and price=${price} and packs=${packs}
        and freight=${freight}`);
      return existing ?? {error:"closed"} as const;
    });
    if ("error" in result) return result;
    // Commit before contacting PayU. Only the first request can claim attempt zero.
    const { id } = result;
    const receipt = testPath(id, language === "hi");
    try {
      const url = await startTest(id, 0);
      if (url) return { path: url };
      const row = await findTest(id);
      return { path: row ? resumeTest(row) ?? receipt : receipt };
    } catch {
      // The gateway may have created an invoice already. Recover on the same receipt.
      return { path: receipt };
    }
  } catch {
    return {error:"failed"} as const;
  }
}
