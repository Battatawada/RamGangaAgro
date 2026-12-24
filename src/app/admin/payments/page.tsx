import { randomUUID } from "node:crypto";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { adminActor } from "@/server/admin-access";
import { getDb } from "@/server/db";
import { hasUat } from "@/server/payments/phonepe";
import { wholesaleRecipients } from "@/server/actions/core/wholesale";
import { retailPacks } from "@/server/bookings";
import type { PaymentTest } from "@/server/payments/test-orders";
import { paymentStates, testPath, testRef, testTotal } from "@/content/payment-test";
import { rupees, weight } from "@/content/bookings";
import { Editor } from "../Editor";

export default async function Payments() {
  await adminActor();
  const uat = hasUat();
  const [tests, packs] = await Promise.all([
    getDb().execute<PaymentTest>(sql`select * from payment_tests order by created_at desc limit 50`),
    retailPacks(),
  ]);
  return (
    <div className="container-page section">
      <h1 className="type-h2">Payment tests</h1>
      <p className="mt-3 max-w-[65ch]">
        Live payments are off. These sample bookings never reserve stock, enter the dispatch queue or
        change a customer’s order.
      </p>
      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[2fr_3fr]">
        <section className="border-t-4 border-green bg-paper p-6">
          <h2 className="type-h3">New test booking</h2>
          <p className="mb-5 mt-2 text-sm">
            {uat
              ? "PhonePe test credentials are configured."
              : "PhonePe credentials are missing. The simulator runs without contacting PhonePe."}
          </p>
          <Editor operation="payment-test" id={randomUUID()} label="Create test link">
            <label>
              Checkout
              <select className="field-input" name="mode">
                <option value="simulator">Simulator</option>
                {uat && <option value="phonepe">PhonePe sandbox</option>}
              </select>
            </label>
            <label>
              Raktshali rice
              <select name="grams" className="field-input" required>
                {packs
                  .filter((p) => p.crop === "raktshali-rice" && p.price_paise)
                  .map((p) => (
                    <option value={p.grams} key={p.grams}>
                      {weight(p.grams)} · {rupees(p.price_paise!)}
                    </option>
                  ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label>
                Packs
                <input
                  name="packs"
                  className="field-input"
                  type="number"
                  defaultValue="1"
                  min="1"
                  max="20"
                  required
                />
              </label>
              <label>
                Delivery (₹)
                <input
                  name="freight"
                  className="field-input"
                  type="number"
                  defaultValue="60"
                  min="0"
                  max="1000"
                  required
                />
              </label>
            </div>
            <label>
              Language
              <select name="language" className="field-input">
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
              </select>
            </label>
            <label>
              Test customer inbox
              <select name="recipient" className="field-input">
                <option value="">No emails</option>
                {wholesaleRecipients().map((address) => (
                  <option key={address}>{address}</option>
                ))}
              </select>
            </label>
            <p className="text-sm">
              Choosing an inbox sends real test messages to it and every team inbox for each status. Only
              share the link with testers.
            </p>
          </Editor>
        </section>
        <section className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="type-h3">Recent tests</h2>
            <Link className="text-link" prefetch={false} href="/admin/payments">
              Refresh list
            </Link>
          </div>
          {!tests.length && (
            <p className="mt-6 border-t border-line pt-5">
              Create a test to preview the customer’s payment page.
            </p>
          )}
          {tests.map((row) => (
            <article key={row.id} className="mt-6 grid gap-3 border-t border-line-strong pt-6">
              <div className="flex flex-wrap justify-between gap-2 text-green">
                <strong>
                  {testRef(row.id)} · {row.mode === "phonepe" ? "PhonePe UAT" : "Simulator"}
                </strong>
                <strong>{paymentStates[row.state][0]}</strong>
              </div>
              <p>
                {row.packs} × {weight(row.grams)} · {rupees(testTotal(row))} including{" "}
                {rupees(row.freight)} delivery · Attempt {row.attempt} of 3
              </p>
              <p className="break-words text-sm">
                {row.language === "hi" ? "Hindi" : "English"} ·{" "}
                {row.recipient
                  ? row.recipient +
                    (row.mail_queue.length
                      ? " · Emails pending"
                      : " · All messages accepted by provider")
                  : "Emails off"}
              </p>
              {row.provider_order && (
                <p className="break-all text-sm">PhonePe order · {row.provider_order}</p>
              )}
              <a href={testPath(row.id, row.language === "hi")} className="text-link py-2">
                Open customer test page →
              </a>
              {row.mail_queue.length > 0 && (
                <Editor operation="retry-test-mail" id={row.id} label="Retry queued emails" />
              )}
              <details>
                <summary className="cursor-pointer py-3 text-sm">Remove test</summary>
                <p className="mb-3 text-sm">
                  This disables the link and removes its local payment record and any queued emails.
                </p>
                <Editor operation="delete-payment-test" id={row.id} label="Delete test" />
              </details>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
