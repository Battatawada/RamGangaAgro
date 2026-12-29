import { adminActor } from "@/server/admin-access";
import Link from "next/link";
import { postalSandboxEnabled, sandboxTracking, sandboxOffices, sandboxBulk, postalIssue, sandboxPackRate, parcelQuote } from "@/server/postal";
import { getRateLimiter } from "@/server/rate-limit";
import { PostalCheck } from "./PostalCheck";
import { randomUUID } from "node:crypto";
import { TestBasket, RefreshTests } from "./TestBasket";
import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import { hasUat } from "@/server/payments/phonepe";
import { hasPayuTest } from "@/server/payments/payu-test";
import { liveMerchant } from "@/server/payments/payu-live";
import { wholesaleRecipients } from "@/server/actions/core/wholesale";
import { retailPacks } from "@/server/bookings";
import type { PaymentTest } from "@/server/payments/test-orders";
import { paymentStates, testPath, testProviders, testRef, testTotal } from "@/content/payment-test";
import { grains, shopGrains, type ShopGrain, rupees, weight } from "@/content/bookings";
import { Editor } from "./Editor";

async function checkPostalService(_: string, form: FormData) {
  "use server";
  await adminActor();
  if (!postalSandboxEnabled()) return "India Post sandbox access is missing.";
  try {
    if (!await getRateLimiter().check("postal:admin", 20, 60)) return "Please wait one minute.";
    if (form.has("pin")) {
      const pin = String(form.get("pin")).trim();
      if (!/^[1-8]\d{5}$/.test(pin)) return "Enter a six-digit destination PIN.";
      if (form.get("service") === "offices") return sandboxOffices(pin).catch(postalIssue);
      const speed = form.get("service") === "speed";
      const rows = [];
      for (const grams of [500, 1000] as const) {
        const retail = parcelQuote(pin, grams);
        const rate = await sandboxPackRate(pin, grams, speed).then(rupees, postalIssue);
        rows.push(weight(grams) + (speed ? " · Speed Post sandbox: " : " · Parcel sandbox: ") + rate + "\nParcel retail: " +
          (retail === null ? "PIN not in directory" : rupees(retail)));
      }
      return "325217 → " + pin + "\n" + rows.join("\n\n");
    }
    const article = String(form.get("article")).trim().toUpperCase();
    const numbers = article.split(/[\s,]+/);
    if (numbers.length > 1) return await sandboxBulk(numbers);
    const state = await sandboxTracking(article);
    return state ? article + " · Sandbox · " + state : "No tracking status returned for this test article.";
  } catch (error) {
    return postalIssue(error);
  }
}

export default async function Payments({ reference }: { reference?: string }) {
  const [example] = reference && /^[A-F0-9]{16}$/.test(reference)
    ? await getDb().execute<{ crop: ShopGrain; grams: number; packs: number; freight: number; price: number }>(sql`
      select crop, grams, packs, freight_paise as freight, price_paise as price from harvest_bookings
      where reference=${reference} and crop in ('raktshali-rice','bajra') and status!='cancelled'
      and freight_paise is not null and price_paise is not null`)
    : [];
  const uat = hasUat();
  const payu = hasPayuTest();
  const [tests, packs] = await Promise.all([
    getDb().execute<PaymentTest>(sql`select * from payment_tests order by created_at desc limit 50`),
    retailPacks(),
  ]);
  return (
    <div className="container-page section payment-admin">
      <header className="flex flex-wrap items-center gap-4">
        <h1 className="type-h2">Payment tests</h1>
        {payu && <Link className="text-link" prefetch={false} href="/book?sandbox=1">Test shop checkout</Link>}
        <span className="test-mode">{liveMerchant() ? "Sandbox only here · Live orders in Bookings" : "Live payments off"}</span>
      </header>
      <p className="mt-3 max-w-[65ch]">
        Try both pack sizes and compare delivery costs. Test bookings never reserve stock or go to
        dispatch.
      </p>
      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(390px,0.9fr)_1fr]">
        <section className="test-form">
          <h2 className="type-h3">New test booking</h2>
          <p className="mb-5 mt-2 text-sm">
            {payu
              ? "PayU test mode is configured. Use only test payment details."
              : "Add PayU’s test merchant ID, client ID and client secret on the server to enable its sandbox."}
          </p>
          <Editor operation="payment-test" id={randomUUID()} label="Create test link">
            <label>
              Checkout
              <select className="field-input" name="mode">
                {payu && <option value="payu">PayU sandbox</option>}
                <option value="simulator">Simulator</option>
                {uat && <option value="phonepe">PhonePe sandbox</option>}
              </select>
            </label>
            {example && <p>Copied grain, pack size, quantity and delivery only. Check the current shop total before testing. No customer details are sent to PayU.</p>}
            <TestBasket key={reference} example={example}
              packs={shopGrains.flatMap(crop => packs.filter(p => p.crop === crop && p.price_paise)
                .map(p => ({ crop, grams: p.grams, price: p.price_paise! })))}
            />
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
          <details className="mt-6 border-t pt-4">
            <summary className="cursor-pointer font-semibold">India Post sandbox</summary>
            {postalSandboxEnabled() ? <>
              <PostalCheck check={checkPostalService} />
            </> : <p className="mt-2 text-sm">Using published parcel rates. Add sandbox API credentials from the{" "}
              <a className="text-link" href="https://app.indiapost.gov.in/developer-portal/overview">India Post Developer Portal</a> to test tariffs and tracking.</p>}
          </details>
        </section>
        <section className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="type-h3">Recent tests</h2>
            <RefreshTests />
          </div>
          {!tests.length && (
            <div className="test-empty">
              <h3 className="type-h3">Try the customer journey</h3>
              <ol className="mt-4 grid gap-3 list-decimal pl-5">
                <li>Create a private link. Leave emails off for a quiet test.</li>
                <li>Open it and simulate a failed attempt, then retry successfully.</li>
                <li>
                  Refresh this list to check the receipt status. Remove the test to retire its link.
                </li>
              </ol>
            </div>
          )}
          {tests.map((row) => (
            <article
              id={testRef(row.id)}
              data-state={row.state}
              key={row.id}
              className="mt-6 grid gap-3 border-t border-line-strong pt-6"
            >
              <div className="flex flex-wrap justify-between gap-2 text-green">
                <strong>
                  {testRef(row.id)} · {testProviders[row.mode]}
                </strong>
                <strong className="test-mode">{paymentStates[row.state][0]}</strong>
              </div>
              <p>
                {grains[row.crop][0]} · {row.packs} × {weight(row.grams)} · {rupees(testTotal(row))} including{" "}
                {rupees(row.freight)} delivery · Attempt {row.attempt} of 3
              </p>
              <p className="break-words text-sm">
                {row.language === "hi" ? "Hindi" : "English"} ·{" "}
                {row.recipient
                  ? row.recipient +
                    (row.delivery && row.state !== "completed" ? " · Confirmation waits for payment" : row.mail_queue.length
                      ? " · Emails pending"
                      : " · All messages accepted by provider")
                  : "Emails off"}
              </p>
              {row.delivery && <div className="break-words rounded-lg bg-green-soft p-4 text-sm">
                <strong>Shop test order · Do not dispatch</strong>
                <p>{row.delivery.name} · {row.delivery.phone}</p>
                <p className="whitespace-pre-line">{row.delivery.address} · PIN {row.delivery.pin}</p>
              </div>}
              {row.provider_order && (
                <p className="break-all text-sm">{testProviders[row.mode]} reference · {row.provider_order}</p>
              )}
              <a
                href={testPath(row.id, row.language === "hi")}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link py-2"
              >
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
