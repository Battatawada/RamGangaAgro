import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import { sql } from "drizzle-orm";
import { getDb } from "./db";
import { publicColumns } from "./bookings";
import type { Receipt } from "@/content/bookings";
import type { PaymentTest } from "./payments/test-orders";

export async function customerIdentity() {
  const user = await currentUser();
  if (!user) return null;
  const primary = user.primaryEmailAddress;
  return {
    id: user.id,
    name: user.fullName ?? "",
    email: primary?.verification?.status === "verified"
      ? primary.emailAddress.trim().toLowerCase() : null,
  };
}

// The browser cannot supply an email or customer ID to this query.
export async function customerHistory() {
  const customer = await customerIdentity();
  if (!customer?.email) return { customer, bookings: [], testOrders: [] };
  const db = getDb();
  const [bookings, testOrders] = await Promise.all([
    db.execute<Receipt & { created_at: Date; pin: string }>(sql`
    select ${publicColumns}, created_at, pin from harvest_bookings
    where email=${customer.email} order by created_at desc, id`),
    db.execute<Pick<PaymentTest, "id" | "crop" | "price" | "freight" | "packs" | "grams" | "created_at" | "state">>(sql`
      select id, crop, price, freight, packs, grams, created_at, state from payment_tests
      where recipient=${customer.email} and delivery is not null and mode='payu'
      order by created_at desc limit 20`),
  ]);
  return { customer, bookings, testOrders };
}
