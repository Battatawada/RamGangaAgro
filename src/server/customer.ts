import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import { sql } from "drizzle-orm";
import { getDb } from "./db";
import { publicColumns } from "./bookings";
import type { Receipt } from "@/content/bookings";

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
  if (!customer?.email) return { customer, bookings: [] };
  const bookings = await getDb().execute<Receipt & { created_at: Date; pin: string }>(sql`
    select ${publicColumns}, created_at, pin from harvest_bookings
    where email=${customer.email} order by created_at desc, id`);
  return { customer, bookings };
}
