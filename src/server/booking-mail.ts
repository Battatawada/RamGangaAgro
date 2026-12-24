import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "./db";
import { wholesaleRecipients } from "./actions/core/wholesale";
import { bookingMessage, bookingSender } from "./booking-message";
import { sendTransactionalEmail } from "./mail";
import type { Receipt } from "@/content/bookings";

type Row = Receipt & {
  email: string;
  language: string;
  test_name: boolean;
  mail_sent: Record<string, boolean>;
};

export async function sendStage(row: Row) {
  const team = wholesaleRecipients();
  const test = row.test_name && team.includes(row.email);
  const accepted = { ...row.mail_sent };
  const config = { key: process.env.BOOKING_BREVO_API_KEY ?? "", from: bookingSender };
  const send = async (to: string, internal: boolean) => {
    const key = internal ? createHash("sha256").update(to).digest("hex") : "customer";
    if (accepted[key]) return true;
    const result = await sendTransactionalEmail({ to, ...bookingMessage(row, internal, test) }, config);
    if (result.sent) accepted[key] = true;
    return result.sent;
  };
  const results = await Promise.all([send(row.email, false), ...team.map(to => send(to, true))]);
  return { customer: results[0], complete: team.length > 0 && results.every(Boolean), accepted };
}

// Claim only the current stage after commit. An interrupted send can be retried
// from the dashboard after the lease expires. Never surface provider errors as a lost booking.
export async function deliverBookingMail(target: { reference: string } | { id: string; revision: number }) {
  try {
    const where = "reference" in target
      ? sql`reference=${target.reference} and status='requested'`
      : sql`id=${target.id} and revision=${target.revision}`;
    const db = getDb();
    const [row] = await db.execute<Row>(sql`update harvest_bookings set mail_until=now()+interval '1 minute'
      where ${where} and mail_pending and (mail_until is null or mail_until < now())
      returning reference,crop,grams,packs,status,price_paise,freight_paise,tracking,email,language,
        name='RGN Test Booking' as test_name,mail_sent`);
    if (!row) return { customer: false, complete: false };
    const result = await sendStage(row);
    await db.execute(sql`update harvest_bookings set mail_sent=${JSON.stringify(result.accepted)}::jsonb,
      mail_pending=${!result.complete},mail_until=null where reference=${row.reference} and status=${row.status}`);
    return { customer: result.customer, complete: result.complete };
  } catch {
    console.error("Booking email could not be completed. Check pending mail in Bookings.");
    return { customer: false, complete: false };
  }
}
