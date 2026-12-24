"use server";

import { sql } from "drizzle-orm";
import { getClientIp } from "./request-context";
import { getRateLimiter } from "../rate-limit";
import { bucketsFor } from "../rate-limit-policy";
import { getDb } from "../db";
import { contentEnabled } from "../farm-content";
import { createBooking, publicColumns } from "../bookings";
import { deliverBookingMail } from "../booking-mail";
import { findBooking, newBooking } from "../booking-rules";
import type { Receipt } from "@/content/bookings";

export type BookingResult =
  | { receipt: Receipt; emailed?: boolean }
  | { error: "invalid" | "busy" | "closed" | "missing" | "failed" };

export async function bookingAction(
  mode: "book" | "track",
  input: unknown,
): Promise<BookingResult> {
  if (!contentEnabled()) return { error: "closed" };
  try {
    const ip = await getClientIp();
    const limiter = getRateLimiter();
    for (const b of bucketsFor(mode === "track" ? "tracking" : "booking", ip)) {
      if (!(await limiter.check(b.key, b.limit, b.windowSeconds))) return { error: "busy" };
    }
    if (mode === "track") {
      const parsed = findBooking.safeParse(input);
      if (!parsed.success) return { error: "invalid" };
      const { reference, email } = parsed.data;
      const [receipt] = await getDb()
        .execute<Receipt>(sql`select ${publicColumns} from harvest_bookings
        where reference=${reference} and email=${email}`);
      return receipt ? { receipt } : { error: "missing" };
    }
    if (mode !== "book") return { error: "invalid" };
    const parsed = newBooking.safeParse(input);
    if (!parsed.success) return { error: "invalid" };
    const result = await createBooking(parsed.data);
    if (!result.receipt) return { error: result.closed ? "closed" : "failed" };
    if (!result.created) return { receipt: result.receipt };
    const mail = await deliverBookingMail({ reference: result.receipt.reference });
    return { receipt: result.receipt, emailed: mail.customer };
  } catch {
    return { error: "failed" };
  }
}
