"use server";

import { sql } from "drizzle-orm";
import { z } from "zod";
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

export async function deliveryRegion(pin: string) {
  return typeof pin === "string" ? retailRegion(pin) : null;
}

const basket = z.strictObject({
  key: z.uuidv4(), revision: z.int().positive(), language: z.enum(["en","hi"]),
  grams: z.union([z.literal(500),z.literal(1000)]), packs: z.int().min(1).max(20),
  pin: z.string().regex(/^[1-8]\d{5}$/).optional(),
});

// The public test path cannot create bookings, send email, reserve stock or accept a supplied amount.
export async function shopTest(input: unknown) {
  const parsed = basket.safeParse(input);
  if (!parsed.success || !contentEnabled() || !hasPayuTest()) return { error:"invalid" } as const;
  const { key, revision, language, grams, packs, pin } = parsed.data;
  try {
    const ip = await getClientIp();
    for (const b of bucketsFor("checkout",ip)) {
      if (!await getRateLimiter().check("demo:" + b.key,b.limit,b.windowSeconds))
        return { error:"busy" } as const;
    }
    // Match the displayed retail tariff. A carrier sandbox quote may differ from it.
    const tariff = pin ? parcelQuote(pin,grams*packs) : null;
    if (pin && tariff === null) return {error:"pin"} as const;
    const result = await getDb().transaction(async tx => {
      const [pack] = await tx.execute<{price_paise:number; freight_paise:number|null; review_postage:boolean}>(sql`
        select p.price_paise,p.freight_paise,p.review_postage from retail_packs p
        join booking_availability a using(crop)
        where p.crop='raktshali-rice' and p.grams=${grams} and p.revision=${revision}
        and p.price_paise>=100 and a.accepting and a.stock_grams>=${grams*packs} for share`);
      if (!pack) return {error:"closed"} as const;
      if (pack.review_postage && !pin) return {error:"pin"} as const;
      const freight = pack.review_postage ? tariff : pack.freight_paise;
      if (freight === null || freight > 100000) return {error:"weight"} as const;
      const price = packPrice("raktshali-rice",grams,packs,pack.price_paise);
      const [test] = await tx.execute<{id:string}>(sql`
        insert into payment_tests (request_id,mode,language,grams,price,packs,freight)
        values (${key},'payu',${language},${grams},${price},${packs},${freight})
        on conflict(request_id) do nothing returning id`);
      if (test) return test;
      const [existing] = await tx.execute<{id:string}>(sql`
        select id from payment_tests where request_id=${key} and mode='payu' and recipient is null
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
