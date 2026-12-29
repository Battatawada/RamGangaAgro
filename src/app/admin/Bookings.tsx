import { parcelQuote } from "@/server/postal";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import { availability, retailPacks } from "@/server/bookings";
import {
  bookingTotal,
  bulkRicePaise,
  grains,
  nextStages,
  rupees,
  stages,
  weight,
  type ShopGrain,
  type Receipt,
} from "@/content/bookings";
import { Editor } from "./Editor";
import { paymentStates, testRef, testTotal } from "@/content/payment-test";
import type { PaymentTest } from "@/server/payments/test-orders";
import { ConfirmPostage } from "./ConfirmPostage";

type Booking = Receipt & {
  id: string;
  address: string;
  name: string;
  phone: string;
  email: string;
  pin: string;
  language: string;
  revision: number;
  note: string;
  created: string;
  mail_pending: boolean;
};

function BookingRow({ row: r }: { row: Booking }) {
  const total = bookingTotal(r);
  const hi = r.language === "hi";
  const subject = (hi ? "राम गंगा नैचुरल्स · " : "Ram Ganga Naturals · ") + r.reference;
  const body = [
    grains[r.crop][hi ? 1 : 0] + " · " + r.packs + " × " + weight(r.grams, hi),
    stages[r.status][hi ? 1 : 0],
    total !== null && r.status !== "cancelled"
      ? (hi ? "भाड़े सहित कुल रकम " : "Total including delivery ") + rupees(total)
      : r.status === "requested" && r.price_paise !== null
        ? (hi ? "अनाज की कीमत " : "Grain subtotal ") + rupees(r.price_paise * r.packs) +
          (hi ? "। डाक खर्च की पुष्टि बाकी है।" : ". Postage to be confirmed.")
        : "",
    (hi ? "बुकिंग नंबर " : "Booking reference ") + r.reference,
    ["dispatched", "delivered"].includes(r.status) ? r.tracking : "",
    "https://rgagro.me" + (hi ? "/hi" : "") + "/book?track=1",
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <article className="border-t border-line-strong py-8">
      <div className="flex flex-wrap justify-between gap-3">
        <h2 className="type-h3">
          {r.packs} × {weight(r.grams)} · {grains[r.crop][0]}
        </h2>
        <strong>{stages[r.status][0]}</strong>
      </div>
      <p className="mt-2 text-sm">
        {r.payu_invoice && <strong className="block">Paid via PayU · {r.payu_invoice}</strong>}
        {r.reference} · {r.created} IST · {r.address} · PIN {r.pin}
      </p>
      <div className="my-4 flex flex-wrap gap-x-5 gap-y-2 break-all">
        <span>
          {r.name} ({hi ? "Hindi" : "English"})
        </span>
        <a
          className="text-link"
          href={
            "mailto:" +
            encodeURIComponent(r.email) +
            "?subject=" +
            encodeURIComponent(subject) +
            "&body=" +
            encodeURIComponent(body)
          }
        >
          {r.email}
        </a>
        {r.phone && (
          <a className="text-link" href={"tel:" + r.phone}>
            {r.phone}
          </a>
        )}
      </div>
      {total !== null && (
        <p className="mb-4 font-semibold tabular-nums">
          Delivery {rupees(r.freight_paise ?? 0)} · Total {rupees(total)}
        </p>
      )}
      {total === null && r.price_paise !== null && r.status === "requested" && (
        <p className="font-semibold">Grain {rupees(r.price_paise * r.packs)} · Check India Post charges</p>
      )}
      {!r.payu_invoice && total !== null && r.crop !== "wheat" && r.status !== "cancelled" && (
        <Link className="text-link inline-flex min-h-11 items-center" href={"/admin/payments?ref=" + r.reference}>
          Preview this order in PayU sandbox
        </Link>
      )}
      {r.mail_pending && (
        <div className="my-4">
          <p>Some booking emails are still queued. A retry skips recipients already accepted for each update. Deleting the booking also deletes unsent updates.</p>
          {(process.env.BOOKING_BREVO_API_KEY || process.env.BOOKING_SMTP_KEY) &&
            <Editor operation="retry-booking-mail" id={r.id} revision={r.revision} label="Retry pending emails" />}
        </div>
      )}
      <details>
        <summary className="text-link cursor-pointer py-2">Manage booking</summary>
        <Editor operation="booking" id={r.id} revision={r.revision} label="Save booking">
          <div key={r.revision} className="grid gap-4 sm:grid-cols-3">
            <label>
              Stage
              <select className="field-input" name="status" defaultValue={r.status}>
                {[r.status, ...nextStages[r.status]].filter(s => !r.payu_invoice || s !== "cancelled").map((s) => (
                  <option key={s} value={s}>
                    {stages[s][0]}
                  </option>
                ))}
              </select>
            </label>
            {r.status === "requested" && total === null && r.price_paise !== null && (
              <ConfirmPostage quote={parcelQuote(r.pin, r.grams * r.packs)} subtotal={r.price_paise * r.packs} pin={r.pin} />
            )}
            {r.status === "requested" && (
              <label className="sm:col-span-3">
                <input type="checkbox" name="agreed" /> I checked stock, packing and delivery, and
                the buyer agreed to this total.
              </label>
            )}
            <label className="sm:col-span-3">
              Courier and tracking number · visible after dispatch
              <input
                className="field-input"
                maxLength={120}
                name="tracking"
                placeholder="India Post · enter the 13-character article number"
                defaultValue={r.tracking}
              />
            </label>
            <label className="sm:col-span-3">
              Private notes
              <textarea
                className="field-input"
                maxLength={1500}
                name="note"
                defaultValue={r.note}
              />
            </label>
          </div>
        </Editor>
        {!r.payu_invoice && !nextStages[r.status].length && (
          <div className="mt-6">
            <Editor
              operation="delete-booking"
              id={r.id}
              revision={r.revision}
              label="Delete booking"
            />
          </div>
        )}
      </details>
    </article>
  );
}

export default async function Bookings({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; ref?: string; page?: string }>;
}) {
  const query = await searchParams;
  const page = Math.max(1, Math.min(100000, parseInt(query.page || "1", 10) || 1));
  const stage = query.stage && Object.hasOwn(stages, query.stage) ? query.stage : "";
  const ref = typeof query.ref === "string" ? query.ref.trim().toUpperCase().slice(0, 16) : "";
  const [options, rows, counts, packs, tests, pending] = await Promise.all([
    availability(),
    getDb()
      .execute<Booking>(sql`select *,to_char(created_at at time zone 'Asia/Kolkata','DD Mon YYYY HH24:MI') as created
      from harvest_bookings where true ${stage ? sql`and status=${stage}` : sql``} ${ref ? sql`and reference=${ref}` : sql``}
      order by created_at desc,id limit 21 offset ${(page - 1) * 20}`),
    getDb().execute<{ status: string; count: number }>(
      sql`select status,count(*)::int as count from harvest_bookings group by status`,
    ),
    retailPacks(),
    getDb().execute<Pick<PaymentTest, "id" | "crop" | "price" | "freight" | "packs" | "grams" | "state">>(sql`
      select id, crop, price, freight, packs, grams, state from payment_tests
      where mode='payu' and delivery is not null order by created_at desc limit 5`),
    getDb().execute<{id:string; crop:ShopGrain; grams:number; total:number; overdue:boolean}>(sql`
      select id,crop,grams*packs as grams,price*packs+freight as total,created_at<now()-interval '20 minutes' as overdue
      from payu_checkouts where state in ('starting','pending') order by created_at limit 40`),
  ]);
  const url = (n: number) =>
    "/admin/bookings?" + new URLSearchParams({ stage, ref, page: String(n) });
  return (
    <div className="container-page section">
      <h1 className="type-h1">Harvest bookings</h1>
      <Link href="/admin/payments" className="text-link mt-3 inline-block">Test a payment with a sample booking →</Link>
      {!!pending.length && <section className="my-5">
        <h2 className="type-h3">Awaiting PayU verification · Stock held</h2>
        {pending.map(p => <p key={p.id} className="my-2 break-all">
          {p.id} · {grains[p.crop][0]} · {weight(p.grams)} · {rupees(p.total)} {p.overdue && <strong> · Check invoice in PayU</strong>}
        </p>)}
      </section>}
      {!!tests.length && <section className="mt-5 rounded-lg bg-green-soft p-4">
        <h2 className="font-semibold">Latest PayU test orders · No dispatch or stock changes</h2>
        {tests.map(order => <Link key={order.id} className="text-link block py-2" href={"/admin/payments#" + testRef(order.id)}>
          {testRef(order.id)} · {grains[order.crop][0]} · {order.packs} × {weight(order.grams)} · {rupees(testTotal(order))} · {paymentStates[order.state][0]}
        </Link>)}
      </section>}
      <p className="my-5 max-w-3xl">
        Each grain has its own stock balance shared by both sizes. Set a price and choose either India Post estimates
        or a flat delivery charge. Leaving both delivery options empty closes that size.
        PayU reserves stock at checkout. Unpaid requests deduct stock on confirmation. Cancelling
        before dispatch restores it. New requests and stage changes email the customer
        and farm team automatically. Editing notes alone sends nothing.
        Confirm only after agreement. No payment is collected here.
      </p>
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_2fr]">
        <aside className="grid gap-6 rounded-lg bg-green-soft p-6">
          <h2 className="type-h3">Stock and availability</h2>
          {options.map((o) => (
            <div key={o.crop} className="border-t border-line-strong pt-4">
              <h3 className="type-h3">{grains[o.crop][0]} · {o.stock_grams / 1000} kg</h3>
              <Editor
                operation="booking-availability"
                id={o.crop}
                revision={o.revision}
                label="Save availability"
              >
                <label>
                  Shared stock (kg)
                  <input
                    key={o.revision}
                    className="field-input"
                    name="stockKg"
                    type="number"
                    min="0"
                    max="999999.5"
                    step="0.5"
                    required
                    defaultValue={o.stock_grams / 1000}
                  />
                </label>
                <label>
                  {grains[o.crop][0]} bookings
                  <select
                    key={o.revision}
                    name="accepting"
                    className="field-input"
                    defaultValue={o.accepting ? "yes" : "no"}
                  >
                    <option value="yes">Open for requests</option>
                    <option value="no">Paused</option>
                  </select>
                </label>
              </Editor>
              {o.crop === "raktshali-rice" && <p className="mt-3 text-sm">Over 6 kg, all rice packs use the lower of the pack price and {rupees(bulkRicePaise)}/kg. Delivery is separate.</p>}
              {packs
                .filter((p) => p.crop === o.crop)
                .map((p) => (
                  <details key={p.grams} className="mt-4">
                    <summary className="text-link cursor-pointer">
                      {weight(p.grams)} · up to {p.stock} packs ·{" "}
                      {p.price_paise === null ? "Price pending" : rupees(p.price_paise)}
                      {p.review_postage ? " · India Post" : p.freight_paise === null ? " · Delivery pending" : " · Delivery " + rupees(p.freight_paise)}
                    </summary>
                    <Editor
                      operation="retail-pack"
                      id={o.crop}
                      revision={p.revision}
                      label="Save pack"
                    >
                      <div className="grid gap-3 pt-4" key={p.revision}>
                        <input type="hidden" name="grams" value={p.grams} />
                        <label>
                          Final pack price (₹)
                          <input
                            className="field-input"
                            name="price"
                            type="number"
                            min="0.01"
                            step="0.01"
                            defaultValue={p.price_paise === null ? "" : p.price_paise / 100}
                          />
                        </label>
                        <label>
                          <input type="checkbox" name="reviewPostage" defaultChecked={p.review_postage} />{" "}
                          Show India Post estimates and confirm postage with the buyer
                        </label>
                        <label>
                          Flat delivery per booking (₹) · leave blank for India Post
                          <input
                            className="field-input"
                            name="freight"
                            type="number"
                            min="0"
                            step="0.01"
                            defaultValue={p.freight_paise === null ? "" : p.freight_paise / 100}
                          />
                        </label>
                      </div>
                    </Editor>
                  </details>
                ))}
            </div>
          ))}
          <Link className="text-link" href="/book">
            View public booking page
          </Link>
        </aside>
        <section className="min-w-0">
          <form className="mb-5 flex flex-wrap items-end gap-3">
            <label>
              Filter by stage
              <select className="field-input" name="stage" defaultValue={stage}>
                <option value="">All stages</option>
                {Object.entries(stages).map(([s, [label]]) => (
                  <option key={s} value={s}>
                    {label} ({counts.find((c) => c.status === s)?.count ?? 0})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Reference
              <input name="ref" className="field-input" defaultValue={ref} maxLength={16} />
            </label>
            <button className="btn btn-primary">Find</button>
          </form>
          {!rows.length && <p>No matching bookings.</p>}
          {rows.slice(0, 20).map((row) => (
            <BookingRow key={row.id} row={row} />
          ))}
          <div className="flex gap-5">
            {page > 1 && (
              <Link className="text-link" href={url(page - 1)}>
                Previous
              </Link>
            )}
            {rows.length > 20 && (
              <Link className="text-link" href={url(page + 1)}>
                Next
              </Link>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
