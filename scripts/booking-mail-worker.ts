// Windows Task Scheduler invokes this once per interval from the project root.
// Import only the settings required for this job. Never load operator credentials.
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { sql } from "drizzle-orm";
import { assertProductionDatabase } from "../src/server/db/connection-policy";
import { getDb, closeDbForTests } from "../src/server/db";
import { deliverBookingMail } from "../src/server/booking-mail";
import { wholesaleRecipients } from "../src/server/actions/core/wholesale";

async function main() {
  const local = parseEnv(readFileSync(".env.local", "utf8"));
  const prod = parseEnv(readFileSync(".env.production.local", "utf8"));
  const url = prod.DATABASE_URL ?? "";
  assertProductionDatabase(url, "rga_app", "pooled");
  if (!local.BREVO_API_KEY?.trim() || wholesaleRecipients(local.WHOLESALE_ALERT_EMAILS ?? "").length !== 4)
    throw Error("Missing booking mail settings.");
  Object.assign(process.env, {
    DATABASE_URL: url, NODE_ENV: "production",
    WHOLESALE_ALERT_EMAILS: local.WHOLESALE_ALERT_EMAILS,
    BOOKING_BREVO_API_KEY: local.BREVO_API_KEY,
    BOOKING_SMTP_LOGIN: "", BOOKING_SMTP_KEY: "",
  });
  const pending = await getDb().execute<{ id: string; revision: number }>(sql`
    select id,revision from harvest_bookings where mail_pending
    and (mail_until is null or mail_until < now()) order by updated_at limit 20`);
  console.log("Pending bookings:", pending.length);
  if (process.argv[2] !== "--send") return;
  for (const target of pending) {
    for (let i = 0; i < 6; i++) {
      const result = await deliverBookingMail(target);
      if (result.more) continue;
      if (!result.complete) process.exitCode = 1;
      break;
    }
  }
}

main().catch(() => {
  console.error("Booking mail check failed. Check the private configuration and network.");
  process.exitCode = 1;
}).finally(closeDbForTests);
