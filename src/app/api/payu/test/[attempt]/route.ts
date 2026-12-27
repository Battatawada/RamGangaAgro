import { after } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { testPath } from "@/content/payment-test";
import { getDb } from "@/server/db";
import { getRateLimiter } from "@/server/rate-limit";
import { finishTest, type PaymentTest } from "@/server/payments/test-orders";
import { flushTestMail } from "@/server/payments/test-mail";

// Ignore all browser-supplied payment fields. Only the server verification can settle an attempt.
export async function POST(_request: Request, ctx: { params: Promise<{ attempt: string }> }) {
  const { attempt } = await ctx.params;
  if (!z.uuid().safeParse(attempt).success) return new Response(null, { status: 404 });
  const [row] = await getDb().execute<PaymentTest>(sql`select * from payment_tests
    where mode='payu' and merchant_order=${attempt}`);
  if (!row) return new Response(null, { status: 404 });
  if (row.state === "pending") {
    try {
      if (await getRateLimiter().check("payu-test:" + attempt, 8, 60)) {
        await finishTest(row);
        after(async () => { await flushTestMail(row.id); });
      }
    } catch {
      // A transient failure leaves the order pending. The receipt retries verification.
    }
  }
  return new Response(null, {
    status: 303,
    headers: {
      Location: "https://rgagro.me" + testPath(row.id, row.language === "hi"),
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export const GET = POST;
