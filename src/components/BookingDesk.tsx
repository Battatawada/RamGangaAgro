"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  bookingTotal,
  grains,
  parcelRates,
  ready,
  rupees,
  stages,
  weight,
  type Grain,
  type Pack,
} from "@/content/bookings";
import { bookingAction, type BookingResult } from "@/server/actions/booking";
import type { Photo } from "@/server/farm-content";
import { PhotoReel } from "./PhotoReel";
import { Brand } from "./Brand";

const errors = {
  invalid: [
    "Check your details, including your PIN, mobile and email.",
    "पिन कोड, मोबाइल नंबर और ईमेल सहित सारी जानकारी जाँच लें।",
  ],
  missing: [
    "Check the reference and email used to book.",
    "बुकिंग नंबर और वह ईमेल पता जाँचें जिससे आपने बुकिंग की थी।",
  ],
  busy: ["Too many attempts. Please try later.", "कुछ देर बाद फिर कोशिश करें।"],
  closed: [
    "Availability or pricing has changed. Refresh before continuing.",
    "भाव या उपलब्धता बदल गई है। पन्ना दोबारा खोलें।",
  ],
  failed: [
    "We couldn’t verify the result. Please retry here.",
    "हम पुष्टि नहीं कर पाए। यहीं फिर से कोशिश करें।",
  ],
};
type Props = { hi: boolean; tracking: boolean; initial: Grain; initialSize?: number; packs: Pack[]; photos: Photo[] };

function PostageEstimate({ grams, hi }: { grams: number; hi: boolean }) {
  const [local, state, zone, other] = parcelRates(grams + 500);
  return (
    <details className="postage-details text-sm">
      <summary className="cursor-pointer py-3 font-semibold">{hi ? "इंडिया पोस्ट से डिलीवरी का अनुमान" : "Estimated India Post postage"} · ₹{local}–₹{other} {hi ? "+ जीएसटी" : "+ GST"}</summary>
      <p className="mt-1">
        {hi ? `स्थानीय ₹${local} · राजस्थान में अन्य जगह ₹${state} · दूसरे राज्य ₹${zone}–₹${other}`
          : `Local ₹${local} · Elsewhere in Rajasthan ₹${state} · Other states ₹${zone}–₹${other}`}
      </p>
      <p className="mt-2 text-ink-muted">
        {hi ? "जीएसटी अलग से। अनुमान में 500 ग्राम तक की पैकिंग शामिल है। पिन कोड और पार्सल का वज़न व आकार जाँचकर हम आपको कुल रकम बताएँगे। आपकी सहमति के बाद ही बुकिंग पक्की होगी।"
          : "GST extra. Assumes up to 500 g of packaging. We’ll check your PIN code, parcel weight and dimensions, then ask you to approve the final total before we confirm."}
      </p>
      <a className="text-link mt-2 inline-block" href="https://www.indiapost.gov.in/calculate-postage" target="_blank" rel="noopener noreferrer">
        {hi ? "पिन कोड 325217 से डाक खर्च जाँचें" : "Check postage from PIN 325217"}
      </a>
    </details>
  );
}

export function BookingDesk({ hi, tracking, initial, initialSize = 1000, packs, photos }: Props) {
  const [crop, setCrop] = useState(initial);
  const [size, setSize] = useState(initialSize);
  const [count, setCount] = useState(1);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<BookingResult>();
  const [pending, setPending] = useState(false);
  const [details, setDetails] = useState<Record<string, string>>({});
  const key = useRef("");
  const head = useRef<HTMLHeadingElement>(null);
  function focus() {
    requestAnimationFrame(() => head.current?.focus());
  }
  const base = hi ? "/hi" : "";
  const lang = hi ? 1 : 0;
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  const row = result && "receipt" in result ? result.receipt : null;
  const shown = row?.crop ?? crop;
  const rice = shown === "raktshali-rice";
  const views = (
    tracking && !row ? ["farm", "path"] : rice ? ["rice", "grain"] : ["wheat", "rows", "farm"]
  ).flatMap((slot) => photos.filter((p) => p.slot === slot));
  const selected = packs.find((p) => p.crop === crop && p.grams === size);
  const open = selected && ready(selected);
  const subtotal = count * (selected?.price_paise ?? 0);
  const total = row ? bookingTotal(row) : open && selected.freight_paise !== null
    ? subtotal + selected.freight_paise : null;
  const priceSummary = open && !row && (
    <div aria-live="polite" className="grid gap-3 tabular-nums">
      <div className="flex items-baseline justify-between gap-3">
        <span>{t("Grain subtotal", "अनाज की कीमत")} · {count * size / 1000} {hi ? "किलो" : "kg"}</span>
        <strong>{rupees(subtotal)}</strong>
      </div>
      {selected.review_postage ? <PostageEstimate grams={count * size} hi={hi} /> : (
        <>
          <p>{t("Delivery", "डिलीवरी")} · {rupees(selected.freight_paise!)}</p>
          <strong>{t("Total", "कुल रकम")} · {rupees(total!)}</strong>
        </>
      )}
    </div>
  );
  const quantity = t("Packs", "पैकेट");
  const title = row
    ? stages[row.status][lang]
    : tracking
      ? t("Track a booking", "बुकिंग की स्थिति")
      : step === 1
        ? t("Delivery details", "डिलीवरी का पता")
        : step === 2
          ? t("Review your booking", "बुकिंग जाँच लें")
          : grains[crop][lang];
  function go(n: number) {
    setStep(n);
    setResult(undefined);
    focus();
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (!tracking && step === 1) {
      setDetails(fields);
      go(2);
      return;
    }
    if (!tracking && (!open || step !== 2)) return;
    setPending(true);
    try {
      if (!key.current) key.current = crypto.randomUUID();
      const response = await bookingAction(
        tracking ? "track" : "book",
        tracking
          ? fields
          : {
              ...details,
              ...fields,
              key: key.current,
              crop,
              grams: String(size),
              packs: String(count),
              language: hi ? "hi" : "en",
              revision: selected?.revision,
            },
      );
      setResult(response);
    } catch {
      setResult({ error: "failed" });
    } finally {
      setPending(false);
      focus();
    }
  }
  const email = (
    <label>
      {t("Email address", "ईमेल पता")}
      <input
        name="email"
        className="field-input mt-1"
        autoComplete="email"
        type="email"
        maxLength={254}
        defaultValue={details.email}
        required
      />
    </label>
  );
  const trap = <input hidden name="website" tabIndex={-1} autoComplete="off" defaultValue="" />;
  const back = (
    <button
      type="button"
      className="text-link min-h-11"
      disabled={pending}
      onClick={() => go(step - 1)}
    >
      {t("Back", "पीछे जाएँ")}
    </button>
  );
  return (
    <div className="grid items-start gap-3 lg:grid-cols-[1.08fr_1fr] lg:gap-16">
      <div className={"booking-gallery min-w-0 lg:sticky lg:top-28 " + (tracking || step || row ? "hidden lg:block" : "")}>
        {views.length ? (
          <PhotoReel key={shown} views={views} hindi={hi} product label={t("From Mamoni", "मामोनी से")} />
        ) : (
          <div className="grid aspect-[3/1] place-items-center bg-green-soft lg:aspect-[4/3]">
            <Brand compact hindi={hi} />
          </div>
        )}
      </div>
      <div className="booking-panel min-w-0">
        {!tracking && !row && <ol className="booking-steps">
          {[t("Grain", "अनाज"), t("Delivery", "पता"), t("Review", "जाँचें")].map((item,i) =>
            <li key={item} aria-current={step===i ? "step" : undefined} data-complete={step>i}>{i+1}. {item}</li>)}
        </ol>}
        {!tracking && !step && !row && (
          <nav
            aria-label={t("Choose grain", "अनाज चुनें")}
            className="mb-4 flex gap-7 border-b border-line-strong"
          >
            {(Object.keys(grains) as Grain[]).map((g) => (
              <button
                key={g}
                aria-pressed={crop === g}
                className="min-h-12 cursor-pointer border-b-2 border-transparent pb-2 aria-pressed:border-green aria-pressed:font-semibold"
                onClick={() => {
                  setCrop(g);
                  setSize(1000);
                  setCount(1);
                  setResult(undefined);
                  window.history.replaceState(null, "", base + "/book?crop=" + g);
                }}
              >
                {grains[g][lang]}
              </button>
            ))}
          </nav>
        )}
        <h2 tabIndex={-1} ref={head} className="type-h2 scroll-mt-28 text-green focus:outline-none">
          {title}
        </h2>
        {row ? (
          <section className="mt-5 grid gap-4" role="status">
            <p>
              {grains[row.crop][lang]} · {row.packs} × {weight(row.grams, hi)}
            </p>
            <div className="rounded-lg bg-green-soft p-5">
              <p className="text-sm">{t("Booking reference", "बुकिंग नंबर")}</p>
              <strong className="select-all break-all text-xl tracking-wide">
                {row.reference}
              </strong>
              <p className="mt-2">
                {t(
                  "Keep this number and use your email to check progress.",
                  "यह नंबर सँभालकर रखें। इसी नंबर और ईमेल से आप बुकिंग की स्थिति देख सकते हैं।",
                )}
              </p>
            </div>
            {total !== null && (
              <p>
                {t("Delivery", "डिलीवरी")} · {rupees(row.freight_paise!)}<br />
                {t("Total including delivery", "डिलीवरी सहित कुल रकम")} · {rupees(total)}
              </p>
            )}
            {total === null && row.price_paise !== null && row.status === "requested" && (
              <>
                <strong>{t("Grain subtotal", "अनाज की कीमत")} · {rupees(row.price_paise * row.packs)}</strong>
                <PostageEstimate grams={row.grams * row.packs} hi={hi} />
              </>
            )}
            {row.tracking && (
              <p className="break-words">
                {t("Shipment", "पार्सल")} · {row.tracking}
              </p>
            )}
            {row.status === "requested" && (
              <p>
                {t(
                  "We’ll check stock and delivery before confirming. No payment was taken.",
                  "स्टॉक और डिलीवरी जाँचने के बाद हम बुकिंग की पुष्टि करेंगे। कोई भुगतान नहीं लिया गया है।",
                )}
              </p>
            )}
            {result && "emailed" in result && result.emailed === false && (
              <p>
                {t(
                  "Your request is saved. Your email may be delayed. Keep this reference and check the status here instead of booking again.",
                  "आपका अनुरोध दर्ज हो गया है। ईमेल आने में देर हो सकती है। यह नंबर सँभाल लें और इसी से बुकिंग की स्थिति देखें। दोबारा अनुरोध भेजने की ज़रूरत नहीं है।",
                )}
              </p>
            )}
            <button type="button" className="btn btn-primary print:hidden" onClick={() => window.print()}>
              {t("Print or save as PDF", "प्रिंट करें या पीडीएफ़ सेव करें")}
            </button>
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => {
                key.current = "";
                setDetails({});
                go(0);
              }}
            >
              {tracking
                ? t("Check another booking", "दूसरी बुकिंग देखें")
                : t("Back to the harvest", "फ़सलें देखें")}
            </button>
          </section>
        ) : tracking ? (
          <form onSubmit={submit} className="mt-5 grid gap-4">
            <label>
              {t("Booking reference", "बुकिंग नंबर")}
              <input
                className="field-input mt-1"
                name="reference"
                pattern="[a-fA-F0-9]{16}"
                required
                maxLength={16}
              />
            </label>
            {email}
            {trap}
            <button className="btn btn-primary" disabled={pending}>
              {pending ? t("Checking…", "जाँच रहे हैं…") : t("Check status", "स्थिति देखें")}
            </button>
          </form>
        ) : step === 0 ? (
          <>
            <p className="mt-3 text-pretty text-ink-muted">
              {rice
                ? t(
                    "We grow Raktshali paddy in Mamoni. Look closely at the grain and you’ll see shades of copper, tan and pale green.",
                    "मामोनी में हम रक्तशाली धान उगाते हैं। चावल को क़रीब से देखिए। कुछ दाने ताँबई हैं, कुछ हल्के भूरे और कुछ हल्के हरे।",
                  )
                : t(
                    "We grow wheat in Mamoni for the flour we use to make roti at home.",
                    "घर की रोटी के लिए हम मामोनी में गेहूँ उगाते हैं।",
                  )}
            </p>
            <Link
              className="text-link inline-flex min-h-11 items-center text-sm"
              href={base + "/grow/" + crop}
            >
              {t("How we grow it", "हम इसे कैसे उगाते हैं")}
            </Link>
            <fieldset className="mt-2">
              <legend className="font-semibold">{t("Choose a pack", "पैकेट चुनें")}</legend>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {[500, 1000].map((g) => {
                  const p = packs.find((item) => item.crop === crop && item.grams === g);
                  return (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={size === g}
                      onClick={() => {
                        setSize(g);
                        setCount(1);
                      }}
                      className="pack-option"
                    >
                      <span className="flex justify-between">
                        {weight(g, hi)}
                        {size === g && <span aria-hidden>✓</span>}
                      </span>
                      <strong className="mt-2 block text-xl">
                        {p?.price_paise
                          ? rupees(p.price_paise)
                          : t("Price pending", "भाव जल्द बताएँगे")}
                      </strong>
                      {p?.price_paise && (
                        <small>
                          {rupees((p.price_paise * 1000) / g)} / {hi ? "किलो" : "kg"}
                        </small>
                      )}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            {open ? (
              <div className="mt-6 grid gap-4">
                <div className="flex items-center justify-between">
                  <label htmlFor="pack-count">{quantity}</label>
                  <div className="pack-stepper">
                  <button type="button" disabled={count<=1} aria-label={t("Remove one pack","एक पैकेट घटाएँ")} onClick={()=>setCount(count-1)}>−</button>
                  <select
                    id="pack-count"
                    className="min-h-12 rounded-md border border-line-strong px-5"
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                  >
                    {Array.from({ length: selected.stock }, (_, i) => (
                      <option key={i}>{i + 1}</option>
                    ))}
                  </select>
                  <button type="button" disabled={count>=selected.stock} aria-label={t("Add one pack","एक पैकेट बढ़ाएँ")} onClick={()=>setCount(count+1)}>+</button>
                  </div>
                </div>
                {priceSummary}
                <button className="btn btn-primary" onClick={() => go(1)}>
                  {t("Enter delivery details", "डिलीवरी का पता भरें")}
                </button>
                <p className="text-center text-sm">{t("No payment now", "अभी भुगतान नहीं करना है")}</p>
              </div>
            ) : (
              <section className="mt-6 rounded-lg bg-green-soft p-5" aria-live="polite">
                <h3 className="font-semibold">
                  {t("Bookings haven’t opened for this pack", "इस पैकेट की बुकिंग अभी बंद है")}
                </h3>
                <p className="mb-3 mt-1 text-sm">
                  {t(
                    "We’ll open bookings once stock and delivery are confirmed. Sign up for one harvest email.",
                    "अनाज की मात्रा और डिलीवरी तय होने पर बुकिंग खुलेगी। नई फ़सल की ख़बर पाने के लिए अपना ईमेल दर्ज करें।",
                  )}
                </p>
                <Link className="btn btn-primary" href={base + "/follow"}>
                  {t("Get harvest updates", "फ़सल की ख़बर पाएँ")}
                </Link>
              </section>
            )}
          </>
        ) : step === 1 ? (
          <form key="address" className="mt-5 grid gap-4" onSubmit={submit}>
            <p>
              {grains[crop][lang]} · {count} × {weight(size, hi)}
            </p>
            <label>
              {t("Full name", "पूरा नाम")}
              <input
                name="name"
                required
                autoComplete="name"
                maxLength={80}
                defaultValue={details.name}
                className="field-input"
              />
            </label>
            {email}
            {trap}
            <label>
              {t("Indian mobile number", "मोबाइल नंबर")}
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                pattern={String.raw`(\+91[ \-]?)?[6-9]([ \-]?[0-9]){9}`}
                placeholder="9876543210"
                defaultValue={details.phone}
                className="field-input"
              />
            </label>
            <label>
              {t("Delivery address, town and state", "पूरा पता, शहर या गाँव और राज्य")}
              <textarea
                name="address"
                minLength={8}
                maxLength={320}
                autoComplete="street-address"
                required
                defaultValue={details.address}
                className="field-input"
              />
            </label>
            <label>
              {t("Delivery PIN code", "पिन कोड")}
              <input
                name="pin"
                pattern="[1-9][0-9]{5}"
                maxLength={6}
                inputMode="numeric"
                required
                autoComplete="postal-code"
                defaultValue={details.pin}
                className="field-input"
              />
            </label>
            <button className="btn btn-primary">{t("Review booking", "बुकिंग जाँचें")}</button>
            {back}
          </form>
        ) : (
          <form key="review" className="mt-5 grid gap-4" onSubmit={submit}>
            <p>
              {grains[crop][lang]} · {count} × {weight(size, hi)}
            </p>
            {priceSummary}
            <p className="whitespace-pre-line break-words">
              {[details.name, details.address, details.pin, details.phone, details.email].join(
                "\n",
              )}
            </p>
            <p>
              {t(
                "We confirm stock and delivery separately. No payment is collected here.",
                "स्टॉक और डिलीवरी की पुष्टि हम अलग से करेंगे। यहाँ भुगतान नहीं लिया जाता।",
              )}
            </p>
            <label className="text-sm">
              <input type="checkbox" required name="consent" /> {t("I agree to the", "मैं")}{" "}
              <Link href={base + "/terms"} target="_blank" className="text-link">
                {t("booking terms", "बुकिंग की शर्तों")}
              </Link>{" "}
              {t("and have read the", "से सहमत हूँ और मैंने")}{" "}
              <Link href={base + "/privacy"} target="_blank" className="text-link">
                {t("privacy policy", "गोपनीयता नीति")}
              </Link>
              {hi ? " पढ़ ली है।" : "."}
            </label>
            <button className="btn btn-primary" disabled={pending}>
              {pending
                ? t("Sending…", "भेज रहे हैं…")
                : t("Send booking request", "बुकिंग का अनुरोध भेजें")}
            </button>
            {back}
          </form>
        )}
        {result && "error" in result && (
          <p className="field-error mt-3" role="alert">
            {errors[result.error][lang]}
          </p>
        )}
      </div>
    </div>
  );
}
