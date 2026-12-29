import "server-only";
import { packPrice, shopGrains, type ShopGrain } from "@/content/bookings";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { testPath, testTotal, type TestMode, type TestState } from "@/content/payment-test";
import { getDb, type Database } from "../db";
import { wholesaleRecipients } from "../actions/core/wholesale";
import { checkoutUrl, hasUat, initiate, orderStatus } from "./phonepe";
import { hasPayuTest, payuCheckoutUrl, payuReference, retirePayuTest, startPayuTest, verifyPayuTest } from "./payu-test";

export type PaymentTest = {
  crop: ShopGrain;
  id: string;
  mode: TestMode;
  state: TestState;
  attempt: number;
  language: "en" | "hi";
  grams: 500 | 1000;
  price: number;
  packs: number;
  freight: number;
  recipient: string | null;
  delivery?: { name: string; address: string; pin: string; phone: string } | null;
  merchant_order: string | null;
  provider_order: string | null;
  checkout_url: string | null;
  checkout_until: Date | null;
  created_at: Date;
  updated_at: Date;
  mail_queue: { state: TestState; attempt: number }[];
  mail_sent: Record<string, boolean>;
};
type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export class TestError extends Error {}

export const testSetup = z.object({
  crop: z.enum(shopGrains).default("raktshali-rice"),
  id: z.uuid(),
  mode: z.enum(["simulator", "phonepe", "payu"]),
  language: z.enum(["en", "hi"]),
  grams: z.enum(["500", "1000"]),
  packs: z.coerce.number().int().min(1).max(20),
  freight: z
    .string()
    .regex(/^\d{1,4}(?:\.\d{1,2})?$/)
    .transform(value => Math.round(Number(value) * 100))
    .pipe(z.number().int().max(100000)),
  recipient: z.string(),
});

export async function administerTest(tx: Tx, form: FormData, action: string) {
  const id = z.uuid().parse(form.get("id"));
  if (action === "payment-test") {
    const data = testSetup.parse(Object.fromEntries(form));
    if (data.mode === "payu" && !hasPayuTest())
      throw new TestError("PayU test credentials are missing.");
    if (data.mode === "phonepe" && !hasUat())
      throw new TestError("PhonePe test credentials are missing.");
    if (data.recipient && !wholesaleRecipients().includes(data.recipient))
      throw new TestError("Select a team inbox for this test.");
    const grams = Number(data.grams);
    const [pack] = await tx.execute<{ price_paise: number }>(sql`select price_paise
      from retail_packs where crop=${data.crop} and grams=${grams} and price_paise>=100 for share`);
    if (!pack) throw new TestError("Check the pack price.");
    const price = packPrice(data.crop, grams, data.packs, pack.price_paise);
    const [test] = await tx.execute<{ id: string }>(sql`insert into payment_tests
      (request_id,crop,mode,language,grams,price,packs,freight,recipient,mail_queue)
      select ${id},${data.crop},${data.mode},${data.language},${grams},${price},${data.packs},${data.freight},
        ${data.recipient || null},${JSON.stringify(data.recipient ? [{ state: "ready", attempt: 0 }] : [])}::jsonb
      on conflict(request_id) do nothing returning id`);
    if (!test) throw new TestError("Check the pack price or refresh to see the previous test.");
    return test.id;
  }
  if (action === "delete-payment-test" && form.get("confirm") === "on") {
    const [pending] = await tx.execute<PaymentTest>(sql`select * from payment_tests where id=${id}
      and mode='payu' and state='pending' and (mail_until is null or mail_until < now()) for update`);
    if (pending?.merchant_order && new Date(pending.updated_at).getTime() + 16 * 60000 > Date.now()) {
      try {
        await retirePayuTest(pending.merchant_order);
      } catch {
        throw new TestError("Couldn’t retire the PayU link. Retry after its 15-minute expiry.");
      }
    }
    const [deleted] = await tx.execute(sql`delete from payment_tests where id=${id}
      and (mail_until is null or mail_until < now()) returning id`);
    if (!deleted) throw new TestError("A test email is being sent or this test was already removed.");
    return id;
  }
  if (action === "retry-test-mail") {
    const [row] = await tx.execute(sql`select id from payment_tests where id=${id}`);
    if (row) return id;
  }
  throw new TestError("Check the test and refresh the page.");
}

export async function findTest(id: string) {
  if (!z.uuid().safeParse(id).success) return;
  const [row] = await getDb().execute<PaymentTest>(sql`select * from payment_tests where id=${id}`);
  return row;
}

function append(state: TestState, increment = 0) {
  // A public checkout emails the buyer and team only after PayU verifies full payment.
  // Dashboard-created probes can opt into all test events.
  return sql`case when recipient is null or (delivery is not null and ${state !== "completed"})
    then mail_queue else mail_queue ||
    jsonb_build_array(jsonb_build_object('state',${state}::text,'attempt',attempt+${increment})) end`;
}

// One claim per attempt. Never create a second order when a network timeout leaves the result unknown.
export async function startTest(id: string, attempt: number) {
  const [row] = await getDb().execute<PaymentTest>(sql`update payment_tests set
    state='pending', attempt=attempt+1,merchant_order=gen_random_uuid(),provider_order=null,
    checkout_url=null,checkout_until=null,updated_at=now(), mail_queue=${append("pending", 1)}
    where id=${id} and attempt=${attempt} and attempt<3 and state in ('ready','failed')
    and (mode='simulator' or (mode='phonepe' and ${hasUat()}) or (mode='payu' and ${hasPayuTest()})) returning *`);
  if (!row || row.mode === "simulator") return;
  if (row.mode === "payu") {
    const order = await startPayuTest(row, row.merchant_order!);
    const [saved] = await getDb().execute(sql`update payment_tests set provider_order=${order.referenceId},
      checkout_url=${order.checkoutUrl}, checkout_until=now()+interval '15 minutes'
      where id=${id} and state='pending' and merchant_order=${row.merchant_order} returning id`);
    if (saved) return order.checkoutUrl;
    return;
  }
  const order = await initiate(
    row.merchant_order!,
    testTotal(row),
    "https://rgagro.me" + testPath(id, row.language === "hi") + "?return=1",
  );
  const [saved] = await getDb().execute(sql`update payment_tests set provider_order=${order.orderId},
    checkout_url=${order.redirectUrl}, checkout_until=to_timestamp(${order.expireAt}/1000.0)
    where id=${id} and state='pending' and merchant_order=${row.merchant_order}
      and (provider_order is null or provider_order=${order.orderId}) returning id`);
  if (saved) return order.redirectUrl;
}

export async function finishTest(row: PaymentTest, simulation?: "failed" | "completed") {
  if (row.state !== "pending" || !row.merchant_order) return;
  let state: TestState;
  let providerId = row.provider_order;
  if (row.mode === "simulator") {
    if (!simulation) return;
    state = simulation;
  } else if (row.mode === "payu") {
    if (simulation) throw new TestError("Only PayU can confirm a sandbox order.");
    providerId = payuReference(row.merchant_order);
    state = await verifyPayuTest(providerId, testTotal(row));
    if (state === "pending") return;
  } else {
    if (simulation) throw new TestError("Only PhonePe can confirm a UAT order.");
    const result = await orderStatus(row.merchant_order, testTotal(row), providerId);
    if (result.state === "PENDING") return;
    state = result.state === "COMPLETED" ? "completed" : "failed";
    providerId = result.orderId;
  }
  const [changed] = await getDb().execute(sql`update payment_tests set state=${state},updated_at=now(),
    provider_order=${providerId},checkout_url=null,checkout_until=null, mail_queue=${append(state)}
    where id=${row.id} and mode=${row.mode} and merchant_order=${row.merchant_order} and state='pending'
    and (provider_order is null or provider_order=${providerId}) returning id`);
  return !!changed;
}

export function resumeTest(row: PaymentTest) {
  if (
    row.mode !== "simulator" &&
    row.state === "pending" &&
    row.checkout_url &&
    row.checkout_until &&
    new Date(row.checkout_until).getTime() > Date.now()
  )
    return row.mode === "payu" ? payuCheckoutUrl(row.checkout_url) : checkoutUrl(row.checkout_url);
}
