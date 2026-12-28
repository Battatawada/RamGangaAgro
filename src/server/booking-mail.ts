import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "./db";
import { wholesaleRecipients } from "./actions/core/wholesale";
import { bookingMessage, bookingSender } from "./booking-message";
import { sendTransactionalEmail } from "./mail";
import type { Receipt } from "@/content/bookings";

export async function submit(to: string, message: ReturnType<typeof bookingMessage>) {
  const pass = process.env.BOOKING_SMTP_KEY?.trim();
  const user = process.env.BOOKING_SMTP_LOGIN?.trim();
  if (!pass && !user) {
    return (await sendTransactionalEmail({ to, ...message }, {
      key: process.env.BOOKING_BREVO_API_KEY ?? "", from: bookingSender,
    })).sent;
  }
  if (!pass || !user) return false;
  try {
    const { createTransport } = await import("nodemailer");
    const relay = createTransport({
      host: "smtp-relay.brevo.com", port: 587, requireTLS: true, auth: { user, pass },
      connectionTimeout: 6000, greetingTimeout: 6000, socketTimeout: 10000,
      disableFileAccess: true, disableUrlAccess: true,
    });
    const result = await relay.sendMail({
      from: bookingSender, replyTo: bookingSender, to: { name: "", address: to }, ...message,
    });
    return result.accepted.length === 1;
  } catch (e) {
    console.error("Booking relay failed.", e instanceof Error && "code" in e ? e.code : "unknown");
    return false;
  }
}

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
  const send = async (to: string, internal: boolean) => {
    const key = internal ? createHash("sha256").update(to).digest("hex") : "customer";
    if (accepted[key]) return true;
    const sent = await submit(to, bookingMessage(row, internal, test));
    if (sent) accepted[key] = true;
    return sent;
  };
  const results = await Promise.all([send(row.email, false), ...team.map(to => send(to, true))]);
  return { customer: results[0], complete: team.length > 0 && results.every(Boolean), accepted };
}

type MailTarget = { reference: string } | { id: string; revision: number };

// A later status can be waiting behind an undelivered receipt. Never skip ahead.
export async function flushBookingMail(target: MailTarget) {
  let result = await deliverBookingMail(target);
  for (let i = 1; i < 6 && result.more; i++) {
    result = await deliverBookingMail(target);
  }
  return result;
}

// Claim the oldest event. A concurrent stage change can append but cannot replace it.
export async function deliverBookingMail(target: MailTarget) {
  if (!process.env.BOOKING_BREVO_API_KEY?.trim() && !process.env.BOOKING_SMTP_KEY?.trim())
    return { customer: false, complete: false };
  try {
    const where = "reference" in target
      ? sql`reference=${target.reference} and status='requested'`
      : sql`id=${target.id} and revision=${target.revision}`;
    const db = getDb();
    const [row] = await db.execute<Row>(sql`update harvest_bookings set mail_until=now()+interval '1 minute'
      where ${where} and mail_pending and (mail_until is null or mail_until < now())
      returning reference,payu_invoice,crop,grams,packs,coalesce(mail_queue->0->>'status',status) as status,price_paise,
        case when mail_queue='[]'::jsonb then freight_paise else (mail_queue->0->>'freight')::int end as freight_paise,
        coalesce(mail_queue->0->>'tracking',tracking) as tracking,email,language,
        name='RGN Test Booking' as test_name,mail_sent`);
    if (!row) return { customer: false, complete: false };
    const result = await sendStage(row);
    const [saved] = await db.execute<{ mail_pending: boolean }>(sql`update harvest_bookings set
      mail_sent=${JSON.stringify(result.complete ? {} : result.accepted)}::jsonb,
      mail_pending=${!result.complete} or jsonb_array_length(mail_queue)>1,
      mail_queue=case when ${result.complete} then mail_queue - 0 else mail_queue end,
      mail_until=null where reference=${row.reference} and coalesce(mail_queue->0->>'status',status)=${row.status}
      returning mail_pending`);
    return { customer: result.customer, complete: saved?.mail_pending === false, more: result.complete && saved?.mail_pending };
  } catch {
    console.error("Booking email could not be completed. Check pending mail in Bookings.");
    return { customer: false, complete: false };
  }
}
