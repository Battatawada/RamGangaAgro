import { after } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db";
import { authenticWebhook } from "@/server/payments/phonepe";
import { finishTest, type PaymentTest } from "@/server/payments/test-orders";
import { flushTestMail } from "@/server/payments/test-mail";

const eventSchema = z.object({
  event: z.enum(["checkout.order.completed", "checkout.order.failed"]),
  payload: z.object({ merchantOrderId: z.uuid() }),
});

export async function POST(req: Request) {
  if (!authenticWebhook(req.headers.get("authorization"))) return new Response(null, { status: 401 });
  if (Number(req.headers.get("content-length")) > 65536) return new Response(null, { status: 413 });
  const event = eventSchema.safeParse(await req.json().catch(() => null));
  if (!event.success) return new Response(null, { status: 400 });
  const [row] = await getDb().execute<PaymentTest>(sql`select * from payment_tests
    where mode='phonepe' and merchant_order=${event.data.payload.merchantOrderId}`);
  if (row) {
    try {
      // This callback only triggers a lookup. Its event and payload never decide the result.
      if (row.state === "pending" && !(await finishTest(row)))
        return new Response(null, { status: 503 });
      after(async () => {
        await flushTestMail(row.id);
      });
    } catch {
      return new Response(null, { status: 503 });
    }
  }
  return new Response(null, { status: 200 });
}
