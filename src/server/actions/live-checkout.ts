"use server";

import { z } from "zod";
import { newBooking } from "../booking-rules";
import { contentEnabled } from "../farm-content";
import { getRateLimiter } from "../rate-limit";
import { bucketsFor } from "../rate-limit-policy";
import { beginOrder } from "../payments/paid-orders";
import { liveMerchant } from "../payments/payu-live";
import { getClientIp } from "./request-context";

const basket = newBooking.extend({key:z.uuidv4(),pin:z.string().regex(/^[1-8]\d{5}$/),total:z.int().positive()});

export async function shopLive(input:unknown):Promise<{path:string}|{error:"busy"|"invalid"|"closed"|"pin"|"failed"}> {
  const parsed = basket.safeParse(input);
  if (!parsed.success || !contentEnabled() || !liveMerchant()) return {error:"invalid"};
  try {
    for (const b of bucketsFor("checkout",await getClientIp())) {
      if (!await getRateLimiter().check("payu:"+b.key,b.limit,b.windowSeconds)) return {error:"busy"};
    }
    return await beginOrder(parsed.data);
  } catch {
    return {error:"failed"};
  }
}
