"use client";

import { deliveryRegion, shopTest } from "@/server/actions/shop";
import { Shipment } from "./Shipment";
import { PinOffice } from "./PinOffice";
import { trackEvent } from "./Analytics";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  bookingTotal,
  bulkRicePaise,
  packPrice,
  grains,
  retailPostage,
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

// Start the download on focus. Fall back to the server action if the chunk is unavailable.
const loadPostalDirectory = () => import("@/content/postal-region").catch(() => null);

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
type Props = {
  hi: boolean; tracking: boolean; initial: Grain; initialSize?: number; packs: Pack[]; photos: Photo[];
  payu: boolean; account?: boolean; profile?: { name: string; email: string };
};

export function BookingDesk({ hi, tracking, initial, initialSize = 1000, packs, photos, profile, account, payu }: Props) {
  const crop = initial;
  const [size, setSize] = useState(() => {
    const available = packs.filter(p => p.crop === initial && ready(p));
    return available.some(p => p.grams === initialSize) ? initialSize : available[0]?.grams ?? initialSize;
  });
  const [count, setCount] = useState(1);
  const [pin, setPin] = useState("");
  const [checked, setChecked] = useState<{ pin: string; region: number | null }>();
  const [checking,setChecking] = useState(false);
  const [testing,setTesting] = useState(false);
  const [deliveryError,setDeliveryError] = useState("");
  const pinField = useRef<HTMLInputElement>(null);
  const testKey = useRef({basket:"",key:""});
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<BookingResult>();
  const [pending, setPending] = useState(false);
  const [details, setDetails] = useState<Record<string, string>>({});
  const key = useRef("");
  const head = useRef<HTMLDivElement>(null);
  const addressForm = useRef<HTMLFormElement>(null);
  function focus() {
    requestAnimationFrame(() => {
      head.current?.focus({ preventScroll: true });
      (head.current?.parentElement ?? head.current)?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  }
  const base = hi ? "/hi" : "";
  const lang = hi ? 1 : 0;
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  const row = result && "receipt" in result ? result.receipt : null;
  const shown = row?.crop ?? crop;
  const rice = shown === "raktshali-rice";
  const views = (
    tracking && !row ? ["farm", "path"] : rice ? ["rice", "grain", "rows", "farm"] : ["wheat", "rows", "farm"]
  ).flatMap((slot) => photos.filter((p) => p.slot === slot));
  const selected = packs.find((p) => p.crop === crop && p.grams === size);
  const half = packs.find(p => p.crop === crop && p.grams === 500 && ready(p));
  const open = selected && ready(selected);
  const browsing = !tracking && !row && step === 0;
  const otherCrop = rice ? "wheat" : "raktshali-rice";
  const alternative = packs.find(p => p.crop === otherCrop && ready(p));
  const basePrice = selected?.price_paise ?? 0;
  const unit = packPrice(crop, size, count, basePrice);
  const subtotal = count * unit;
  const bulk = unit < basePrice;
  const busy = checking || testing || pending;
  const region = checked?.pin === pin ? checked.region : null;
  const fee = selected?.review_postage
    ? region == null ? null : retailPostage(size * count + 100)[region]
    : selected?.freight_paise ?? null;
  const total = row ? bookingTotal(row) : fee === null ? null : subtotal + fee;
  const quantity = t("Quantity", "पैकेटों की संख्या");
  const validPin = /^[1-8]\d{5}$/.test(pin);
  const invalidPin = t("Enter a six-digit Indian PIN code.", "छह अंकों का सही पिन कोड भरें।");
  function updatePin(value: string) {
    setPin(value.replace(/\D/g,"").slice(0,6));
    setDeliveryError("");
  }
  async function verifyPin() {
    if (!validPin) {
      setDeliveryError(invalidPin);
      pinField.current?.focus();
      return false;
    }
    if (region != null) return true;
    setChecking(true);
    setDeliveryError("");
    try {
      // Only the public directory is loaded here. The server recalculates postage at checkout.
      const directory = await loadPostalDirectory();
      const found = directory ? directory.retailRegion(pin) : await deliveryRegion(pin);
      setChecked({pin, region:found});
      if (found !== null) return true;
      setDeliveryError(t("PIN not found. Check it or request a booking for manual confirmation.", "पिन कोड नहीं मिला। नंबर जाँचें या बुकिंग भेजें। हम डाक खर्च की पुष्टि करेंगे।"));
    } catch {
      setDeliveryError(t("Couldn’t check this PIN. Try again.", "पिन कोड की जाँच नहीं हो पाई। दोबारा कोशिश करें।"));
    } finally {
      setChecking(false);
    }
    return false;
  }
  function go(n: number) {
    if (n > step) trackEvent(n === 1 ? "booking_delivery" : "booking_review", { crop, size: String(size) });
    setStep(n);
    setResult(undefined);
    focus();
  }
  async function tryPayu() {
    if (busy || !selected || !open || !rice || !payu) return;
    setTesting(true);
    try {
      if (selected.review_postage && !await verifyPin()) {
        if (step === 2) go(1);
        return;
      }
      const basket = [size,count,pin,selected.revision].join("/");
      if (testKey.current.basket !== basket) testKey.current = {basket,key:crypto.randomUUID()};
      const reply = await shopTest({
        key:testKey.current.key, language:hi ? "hi" : "en", revision:selected.revision,
        grams:size,packs:count,pin: selected.review_postage ? pin : undefined,
      });
      if ("path" in reply && reply.path) {
        window.location.assign(reply.path);
        return;
      }
      const problem = reply.error;
      setDeliveryError(problem === "weight"
        ? t("This postage exceeds PayU’s ₹1,000 test limit here. Try fewer packs.", "परीक्षण में डाक खर्च ₹1,000 तक हो सकता है। कम पैकेट चुनें।")
        : problem === "busy" ? errors.busy[lang] : problem === "closed" ? errors.closed[lang]
        : t("Couldn’t open the PayU test. Please try again.", "PayU परीक्षण नहीं खुला। दोबारा कोशिश करें।"));
    } catch {
      setDeliveryError(t("Couldn’t open the PayU test. Please try again.", "PayU परीक्षण नहीं खुला। दोबारा कोशिश करें।"));
    } finally { setTesting(false); }
  }
  const demo = payu && open && rice && !row && !tracking && (
    <details className="shop-test">
      <summary>{t("Test checkout with PayU", "PayU का परीक्षण")}</summary>
      <div className="shop-demo">
      <button type="button" onClick={tryPayu} disabled={busy}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20m-16 5h5"/></svg>
        {testing ? t("Opening test…","खुल रहा है…") : t("Try PayU checkout","PayU पर भुगतान आज़माएँ")}
      </button>
      <span>{t("Test only. No charge or order.", "सिर्फ़ परीक्षण। न पैसे कटेंगे, न ऑर्डर होगा।")}</span>
      </div>
    </details>
  );
  const priceSummary = open && !row && (
    <div aria-live="polite" className="order-amounts">
      {selected.review_postage && region != null && <PinOffice pin={pin} hi={hi} />}
      <div><span>{grains[crop][lang]} ({weight(count * size, hi)})</span><strong>{rupees(subtotal)}</strong></div>
      {bulk && <div className="saving">{t("Bulk savings included", "थोक भाव से बचत")}<span>{rupees(count * basePrice - subtotal)}</span></div>}
      <div><span>{selected.review_postage ? t("India Post", "इंडिया पोस्ट") : t("Delivery", "डिलीवरी")}{fee !== null && pin && " · " + pin}</span>
        <strong>{fee === null ? (pin && validPin ? t("To confirm", "पुष्टि बाकी है") : t("Enter PIN", "पिन कोड भरें")) : rupees(fee)}</strong></div>
      {total !== null && <div className="grand"><span>{t("Total", "कुल रकम")}</span><strong>{rupees(total)}</strong></div>}
      {selected.review_postage && fee !== null && <small>{t("Retail postage includes GST and 100 g for packing. We’ll confirm the final weight and cost before dispatch.", "डाक खर्च में जीएसटी और 100 ग्राम पैकिंग का वज़न शामिल है। भेजने से पहले हम सही वज़न और खर्च की पुष्टि करेंगे।")}</small>}
    </div>
  );
  const pinInput = <input ref={pinField} id="delivery-pin" name="pin" inputMode="numeric" autoComplete="postal-code"
    onFocus={() => { void loadPostalDirectory(); }}
    className="field-input" placeholder={t("6-digit PIN code","6 अंकों का पिन कोड")} aria-label={t("Delivery PIN code","पिन कोड")}
    maxLength={6} value={pin} onChange={e=>updatePin(e.target.value)} readOnly={busy} required pattern="[1-8][0-9]{5}" />;
  const issue = deliveryError && <p role="alert" className="field-error">{deliveryError}</p>;
  const title = row
    ? stages[row.status][lang]
    : tracking
      ? t("Track a booking", "बुकिंग की स्थिति")
      : step === 1
        ? t("Delivery details", "डिलीवरी का पता")
        : step === 2
          ? t("Review your booking", "बुकिंग जाँच लें")
          : grains[crop][lang];
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (!tracking && step === 1) {
      if (!validPin) return;
      if (selected?.review_postage) await verifyPin();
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
      if (!tracking && "receipt" in response) trackEvent("booking_requested", { crop, size: String(size) });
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
        defaultValue={details.email ?? profile?.email}
        required
      />
    </label>
  );
  const trap = <input hidden name="website" tabIndex={-1} autoComplete="off" defaultValue="" />;
  const back = (
    <button
      type="button"
      className="text-link min-h-11"
      disabled={busy}
      onClick={() => {
        if (step === 1 && addressForm.current) {
          setDetails(Object.fromEntries(new FormData(addressForm.current)) as Record<string, string>);
        }
        go(step - 1);
      }}
    >
      {t("Back", "पीछे जाएँ")}
    </button>
  );
  return (
    <div className="booking-layout scroll-mt-28" data-browsing={browsing} data-checkout={!tracking && !row && step > 0}>
      <div className={"booking-gallery min-w-0 lg:sticky lg:top-28 " + (tracking || row ? "hidden lg:block" : "")}>
        {!tracking && !row && step > 0 ? <section className="order-recap">
          <div className="flex items-center justify-between gap-3">
            <h2>{t("Order summary", "आपका ऑर्डर")}</h2>
            <button type="button" disabled={busy} onClick={() => {
              if (step === 1 && addressForm.current) setDetails(Object.fromEntries(new FormData(addressForm.current)) as Record<string,string>);
              go(0);
            }}>{t("Edit packs", "पैकेट बदलें")}</button>
          </div>
          <p>{count} × {weight(size, hi)} · {rupees(unit)} {t("per pack", "प्रति पैकेट")}</p>
          {priceSummary}
        </section> : views.length ? (
          <PhotoReel key={shown} views={views} hindi={hi} product label={t("From Mamoni", "मामोनी से")} />
        ) : (
          <div className="grid aspect-[3/1] place-items-center bg-green-soft lg:aspect-[4/3]">
            <Brand compact hindi={hi} />
          </div>
        )}
      </div>
      <div className="booking-panel min-w-0 scroll-mt-28 focus:outline-none" ref={head} tabIndex={-1}>
        {!tracking && !row && open && step > 0 && <ol className="booking-steps">
          {[t("Packs", "पैकेट"), t("Delivery", "पता"), t("Review", "जाँचें")].map((item,i) =>
            <li key={item} aria-current={step===i ? "step" : undefined} data-complete={step>i}>{i+1}. {item}</li>)}
        </ol>}
        {browsing && <div className="harvest-origin">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>
          </svg>
          {t("Mamoni, Rajasthan", "मामोनी, राजस्थान")}
          {open && <span>{t("In stock", "उपलब्ध है")}</span>}
        </div>}
        <h1 className="type-h2 text-green">{title}</h1>
        {account && (row || tracking || step === 1) && <p className="mt-3 text-sm">
          <Link prefetch={false} className="text-link" href={base + "/account"}>
            {profile ? t("View my bookings", "मेरी बुकिंग देखें") : t("Sign in to see your bookings", "अपनी बुकिंग देखने के लिए साइन इन करें")}
          </Link>
          {!profile && !row && t(" or continue as a guest.", " या बिना साइन इन किए आगे बढ़ें।")}
        </p>}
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
                <strong>{t("Rice", "चावल")} · {rupees(row.price_paise * row.packs)}</strong>
                <p>{t("We’ll confirm postage by email.", "हम ईमेल से डाक खर्च की पुष्टि करेंगे।")}</p>
              </>
            )}
            {row.tracking && <Shipment tracking={row.tracking} hi={hi}/>}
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
            <button className="btn btn-primary" disabled={busy}>
              {pending ? t("Checking…", "जाँच रहे हैं…") : t("Check status", "स्थिति देखें")}
            </button>
          </form>
        ) : step === 0 ? (
          <>
            <p className="shop-description">
              {rice ? t("Red rice from our family farm in Baran. Choose a pack and enter your PIN to see the delivery charge.", "हम मामोनी के अपने खेत में प्राकृतिक खेती से लाल धान की यह पारंपरिक किस्म उगाते हैं।")
                : t("Wheat grown on our fields in Mamoni.", "मामोनी में हमारे खेत का गेहूँ।")}
            </p>
            {packs.some(p => p.crop === crop && p.price_paise !== null) && <fieldset className="shop-size" disabled={busy}>
              <legend className="font-semibold">{t("Pack size", "पैकेट चुनें")}</legend>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {[500, 1000].map((g) => {
                  const p = packs.find((item) => item.crop === crop && item.grams === g);
                  if (!p?.price_paise) return null;
                  const saving = g === 1000 && half?.price_paise && half.stock >= 2 && ready(p)
                    ? 2 * half.price_paise - p.price_paise : 0;
                  return (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={size === g}
                      onClick={() => {
                        if (size === g) return;
                        window.history.replaceState(null, "", base + "/book?crop=" + crop + "&size=" + g);
                        setSize(g);
                        setCount(1);
                      }}
                      className="pack-option"
                    >
                      <span className="flex items-center justify-between font-semibold">
                        {weight(g, hi)}
                        <span className="pack-mark" aria-hidden="true" />
                      </span>
                      <strong>{rupees(size === g ? unit : p.price_paise)}</strong>
                      <small>
                        {saving > 0 ? <span className="pack-saving">{hi ? `आधा किलो के दो पैकेट लेने से ${rupees(saving)} सस्ता` : <>Save {rupees(saving)} vs <span className="whitespace-nowrap">2 × 500 g</span></>}</span>
                          : ready(p) ? (size === g && bulk ? t("Bulk rate", "थोक भाव") : null)
                          : t("Unavailable", "अभी उपलब्ध नहीं")}
                      </small>
                    </button>
                  );
                })}
              </div>
            </fieldset>}
            {open ? (
              <div className="purchase-controls">
                <fieldset disabled={busy} className="flex items-center justify-between">
                  <label htmlFor="pack-count">{quantity}</label>
                  <div className="pack-stepper">
                  <button type="button" disabled={count<=1} aria-label={t("Remove one pack","एक पैकेट घटाएँ")} onClick={()=>setCount(count-1)}>−</button>
                  <select
                    id="pack-count"
                    className="cursor-pointer font-semibold tabular-nums"
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                  >
                    {Array.from({ length: selected.stock }, (_, i) => (
                      <option key={i}>{i + 1}</option>
                    ))}
                  </select>
                  <button type="button" disabled={count>=selected.stock} aria-label={t("Add one pack","एक पैकेट बढ़ाएँ")} onClick={()=>setCount(count+1)}>+</button>
                  </div>
                </fieldset>
                {rice && basePrice * 1000 / size > bulkRicePaise &&
                  <p className="bulk-hint">{bulk
                    ? t("Bulk rate applied. You save ","थोक भाव पर आपकी बचत ") + rupees(count * basePrice - subtotal)
                    : hi ? "6 किलो से ज़्यादा पर पूरे ऑर्डर का भाव ₹200 प्रति किलो।" : "Above 6 kg, the entire order drops to ₹200/kg."}</p>}
                {selected.review_postage && <form className="pin-form" noValidate onSubmit={async e=>{e.preventDefault();if(!busy) await verifyPin();}}>
                  <label htmlFor="delivery-pin">{t("Delivery by India Post","इंडिया पोस्ट से डिलीवरी")}</label>
                  <div className="pin-control">
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></svg>
                    {pinInput}
                    <button disabled={busy}>{checking?t("Checking…","जाँच जारी है…"):region!=null?t("Checked ✓","सही है ✓"):t("Check","जाँचें")}</button>
                  </div>
                </form>}
                {issue}
                {fee!==null && priceSummary}
                <button type="button" disabled={busy} className="btn btn-primary shop-proceed" onClick={async () => {
                  if (!pin || validPin) {
                    if (pin && selected.review_postage) await verifyPin();
                    go(1);
                  } else await verifyPin();
                }}>
                  <span>{t("Continue to booking", "बुकिंग करें")}</span>
                  <span>{rupees(total ?? subtotal)}
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
                  </span>
                </button>
                <p className="pay-later">{fee === null ? t("Delivery added after PIN check. No payment today.", "पिन कोड जाँचने पर डाक खर्च जुड़ेगा। अभी भुगतान नहीं करना है।") : t("Book now without paying. We’ll confirm by email.", "अभी भुगतान नहीं करना है। हम ईमेल से पुष्टि करेंगे।")}</p>
                {demo}
              </div>
            ) : (
              <section className="mt-6 rounded-lg bg-green-soft p-5" aria-live="polite">
                <h3 className="font-semibold">
                  {t("Bookings are currently closed", "अभी बुकिंग बंद है")}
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
            <div className="mt-3 flex flex-wrap justify-between gap-x-4 text-sm">
              <Link href={base + "/grow/" + crop} className="text-link inline-flex min-h-11 items-center">{t("How we grow it", "हम इसे कैसे उगाते हैं")}</Link>
              {alternative && <Link className="text-link inline-flex min-h-11 items-center" href={base + "/book?crop=" + otherCrop}>
                {rice ? t("See wheat packs", "गेहूँ के पैकेट देखें") : t("See rice packs", "चावल के पैकेट देखें")}
              </Link>}
            </div>
          </>
        ) : step === 1 ? (
          <form key="address" ref={addressForm} className="delivery-form mt-5 grid gap-4" onSubmit={submit}>
            <label>
              {t("Full name", "पूरा नाम")}
              <input
                name="name"
                required
                autoComplete="name"
                maxLength={80}
                defaultValue={details.name ?? profile?.name}
                className="field-input"
              />
            </label>
            {email}
            {profile && <p className="text-sm text-ink-muted">{t("Use your verified account email to see this booking in My account.", "यह बुकिंग अपने खाते में देखने के लिए उसी खाते का सत्यापित ईमेल पता भरें।")}</p>}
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
              {t("Delivery PIN code", "पिन कोड")}
              {pinInput}
              {issue}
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
            <button disabled={busy} className="btn btn-primary">{checking ? t("Checking…","जाँच जारी है…") : t("Review booking", "बुकिंग जाँचें")}</button>
            {back}
          </form>
        ) : (
          <form key="review" className="mt-5 grid gap-4" onSubmit={submit}>
            <section className="delivery-review">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">{t("Deliver to", "डिलीवरी का पता")}</h2>
                <button type="button" disabled={busy} className="text-link min-h-11" onClick={()=>go(1)}>{t("Edit details", "बदलें")}</button>
              </div>
              <p className="whitespace-pre-line break-words">{[details.name, details.address, details.pin].join("\n")}</p>
              <p className="mt-2 text-sm break-words">{details.phone} · {details.email}</p>
            </section>
            <p>{t("No payment today. We’ll email your booking reference.", "अभी भुगतान नहीं करना है। हम बुकिंग नंबर ईमेल से भेजेंगे।")}</p>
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
            <button className="btn btn-primary" disabled={busy}>
              {pending
                ? t("Sending…", "भेज रहे हैं…")
                : t("Send booking request", "बुकिंग का अनुरोध भेजें")}
            </button>
            {issue}
            {demo}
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
