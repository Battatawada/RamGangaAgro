"use client";

import { shopLive } from "@/server/actions/live-checkout";
import { deliveryRegion, shopTest } from "@/server/actions/shop";
import { Shipment } from "./Shipment";
import { CheckoutSteps } from "./CheckoutSteps";
import { PinOffice } from "./PinOffice";
import { trackEvent } from "./Analytics";
import Image from "next/image";
import Link from "next/link";
import { farmImage } from "@/content/farm-image";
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
  live?: boolean; payu: boolean; account?: boolean; profile?: { name: string; email: string };
};

export function BookingDesk({ hi, tracking, initial, initialSize = 1000, packs, photos, profile, account, live = false, payu }: Props) {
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
  const checkoutKey = useRef({basket:"",key:""});
  const [step, setStep] = useState(0);
  const [online, setOnline] = useState(live || payu);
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
  const checkout = !tracking && !row && step === 1;
  const field = views.find(photo => photo.slot === "rows" || photo.slot === "farm");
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
  const checkoutStage = testing || pending ? 2 : 1;
  const needsQuote = selected?.review_postage && fee === null && (online || checked?.pin !== pin);
  const invalidPin = t("Enter a six-digit Indian PIN code.", "छह अंकों का सही पिन कोड भरें।");
  function updatePin(value: string) {
    const next = value.replace(/\D/g,"").slice(0,6);
    setPin(next);
    setDeliveryError("");
    setResult(undefined);
    if (selected?.review_postage && /^[1-8]\d{5}$/.test(next)) void verifyPin(next);
  }
  async function verifyPin(code = pin) {
    if (!/^[1-8]\d{5}$/.test(code)) {
      setDeliveryError(invalidPin);
      pinField.current?.focus();
      return false;
    }
    if (checked?.pin === code && checked.region != null) return true;
    setChecking(true);
    setDeliveryError("");
    try {
      // Only the public directory is loaded here. The server recalculates postage at checkout.
      const directory = await loadPostalDirectory();
      const found = directory ? directory.retailRegion(code) : await deliveryRegion(code);
      setChecked({pin:code, region:found});
      if (found !== null) return true;
      setDeliveryError(live ? t("We can’t calculate delivery for this PIN. Check the number or contact us.", "इस पिन कोड का डाक खर्च नहीं मिला। नंबर जाँचें या हमसे संपर्क करें।") : t("PIN not found. Check the number or choose an unpaid booking at checkout so we can confirm postage.", "पिन कोड नहीं मिला। नंबर जाँचें या बिना भुगतान के बुकिंग भेजें। हम डाक खर्च की पुष्टि करेंगे।"));
    } catch {
      setDeliveryError(t("Couldn’t check this PIN. Try again.", "पिन कोड की जाँच नहीं हो पाई। दोबारा कोशिश करें।"));
    } finally {
      setChecking(false);
    }
    return false;
  }
  function go(n: number) {
    if (n > step) trackEvent("booking_delivery", { crop, size: String(size) });
    setStep(n);
    setResult(undefined);
    focus();
  }
  async function tryPayu(order: Record<string, unknown>) {
    if (busy || !selected || !open || !rice || (!live && !payu) || fee === null) return;
    setTesting(true);
    try {
      const basket = JSON.stringify(order);
      if (checkoutKey.current.basket !== basket) checkoutKey.current = {basket,key:crypto.randomUUID()};
      const reply = live ? await shopLive({ ...order, total, key: checkoutKey.current.key }) : await shopTest({ ...order, key: checkoutKey.current.key });
      if ("path" in reply && reply.path) {
        trackEvent(live ? "payu_checkout" : "payu_test_checkout", { crop, size: String(size) });
        window.location.assign(reply.path);
        return;
      }
      const problem = "error" in reply ? reply.error : "failed";
      setDeliveryError(problem === "weight"
        ? t("This parcel exceeds the test delivery limit. Choose fewer packs.", "इस परीक्षण के लिए कम पैकेट चुनें।")
        : problem === "invalid" ? errors.invalid[lang] : problem === "pin" ? invalidPin
        : problem === "busy" ? errors.busy[lang] : problem === "closed" ? errors.closed[lang]
        : t("Couldn’t open PayU. Please try again.", "PayU नहीं खुला। दोबारा कोशिश करें।"));
    } catch {
      setDeliveryError(t("Couldn’t open PayU. Please try again.", "PayU नहीं खुला। दोबारा कोशिश करें।"));
    } finally { setTesting(false); }
  }
  const priceSummary = open && !row && (
    <div aria-live="polite" className="order-amounts">
      <div><span>{t("Rice", "चावल")} · {weight(count * size, hi)}</span><strong>{rupees(subtotal)}</strong></div>
      {bulk && <div className="saving">{t("Bulk savings included", "थोक भाव से बचत")}<span>{rupees(count * basePrice - subtotal)}</span></div>}
      <div><span>{selected.review_postage ? t("India Post", "इंडिया पोस्ट") : t("Delivery", "डिलीवरी")}{fee !== null && pin && " · " + pin}</span>
        <strong>{fee === null ? (pin && validPin ? t("To confirm", "पुष्टि बाकी है") : t("Enter PIN", "पिन कोड भरें")) : rupees(fee)}</strong></div>
      {total !== null && <div className="grand"><span>{t("Total", "कुल रकम")}</span><strong>{rupees(total)}</strong></div>}
      {selected.review_postage && fee !== null && <small>{t("Postage includes GST and allows 100 g for packaging.", "डाक खर्च में जीएसटी और पैकिंग के लिए 100 ग्राम वज़न जोड़ा है।")}</small>}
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
      : step === 1 ? t("Checkout", "चेकआउट") : grains[crop][lang];
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    delete fields.method;
    const order = {
      ...fields, crop, grams: String(size), packs: String(count),
      language: hi ? "hi" : "en", revision: selected?.revision,
    };
    if (!tracking) {
      if (!open || step !== 1 || fields.website) return;
      if (!validPin || needsQuote) {
        await verifyPin();
        return;
      }
      if (online) {
        await tryPayu(order);
        return;
      }
    }
    setPending(true);
    try {
      if (!key.current) key.current = crypto.randomUUID();
      const response = await bookingAction(
        tracking ? "track" : "book",
        tracking ? fields : { ...order, key: key.current },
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
  const editPacks = (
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
      {t("Edit packs", "पैकेट बदलें")}
    </button>
  );
  return (
    <div className="booking-layout scroll-mt-28" data-browsing={browsing} data-checkout={checkout}>
      {checkout && <CheckoutSteps hi={hi} payu={online} stage={checkoutStage} />}
      <div className={"booking-gallery min-w-0 lg:sticky lg:top-28 " + (tracking || row ? "hidden lg:block" : "")}>
        {checkout ? <section className="order-recap">
          {field && <Image className="recap-field" src={farmImage(field, 800)} width={800} height={240} alt="" unoptimized />}
          <div className="recap-body">
            <div className="recap-heading">
              <h2>{t("Order summary", "आपका ऑर्डर")}</h2>
              {editPacks}
            </div>
            <div className="recap-product">
              {views[0] && <Image src={farmImage(views[0], 320)} width={64} height={64} alt="" unoptimized />}
              <div><strong>{grains[crop][lang]}</strong>
                <p>{count} × {weight(size, hi)} · {rupees(unit)} {t("per pack", "प्रति पैकेट")}</p>
              </div>
            </div>
            {priceSummary}
          </div>
        </section> : views.length ? (
          <PhotoReel key={shown} views={views} hindi={hi} product label={t("From Mamoni", "मामोनी से")} />
        ) : (
          <div className="grid aspect-[3/1] place-items-center bg-green-soft lg:aspect-[4/3]">
            <Brand compact hindi={hi} />
          </div>
        )}
      </div>
      <div className="booking-panel min-w-0 scroll-mt-28 focus:outline-none" ref={head} tabIndex={-1}>
        {!tracking && row && <CheckoutSteps hi={hi} payu={false} stage={3} />}
        {browsing && <div className="harvest-origin">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>
          </svg>
          {t("Mamoni, Rajasthan", "मामोनी, राजस्थान")}
          {open && <span>{t("In stock", "उपलब्ध है")}</span>}
        </div>}
        <div className={checkout ? "checkout-heading" : undefined}>
          <h1 className="type-h2 text-green">{title}</h1>
          {account && (row || tracking || step === 1) && <p className="mt-3 text-sm">
            <Link prefetch={false} className="text-link" href={base + "/account"}>
              {profile ? t("View my bookings", "मेरी बुकिंग देखें") : checkout ? t("Sign in", "साइन इन करें") : t("Sign in to see your bookings", "अपनी बुकिंग देखने के लिए साइन इन करें")}
            </Link>
            {!profile && !row && t(" or continue as a guest.", " या बिना साइन इन किए आगे बढ़ें।")}
          </p>}
        </div>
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
            {row.payu_invoice && <p>{t("Paid via PayU", "PayU से भुगतान हो गया")} · {row.payu_invoice}</p>}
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
              {rice ? t("We grow this traditional red rice on our family farm in Baran, Rajasthan.", "हम बाराँ ज़िले के अपने खेत में लाल धान की यह पारंपरिक किस्म उगाते हैं।")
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
                {fee !== null && <div className="shop-postage" aria-live="polite">
                  <span>{t("Delivery", "डिलीवरी")} · {weight(size * count, hi)}</span>
                  <strong>+ {rupees(fee)}</strong>
                </div>}
                {selected.review_postage && region != null && <PinOffice pin={pin} hi={hi} />}
                <div className="checkout-bar">
                <button type="button" disabled={busy} className="btn btn-primary shop-proceed" onClick={async () => {
                  if (!pin || validPin) {
                    if (pin && selected.review_postage) await verifyPin();
                    go(1);
                  } else await verifyPin();
                }}>
                  <span>{t("Checkout", "चेकआउट")}</span>
                  <span><span className="shop-amount">{rupees(total ?? subtotal)}
                    <small>{total === null ? t("Before delivery", "डाक खर्च अलग") : t("With delivery", "डिलीवरी सहित")}</small>
                  </span>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
                  </span>
                </button>
                </div>
                <p className="pay-later">{live ? t("Pay securely with PayU. Delivery is included in the total.", "PayU से सुरक्षित भुगतान करें। कुल रकम में डिलीवरी शामिल है।") : payu
                  ? t("PayU test mode · Real bookings can be placed without payment.", "PayU का परीक्षण कर सकते हैं या बिना भुगतान के बुकिंग कर सकते हैं।")
                  : t("No payment required. We’ll confirm by email.", "अभी भुगतान नहीं करना है। हम ईमेल से पुष्टि करेंगे।")}</p>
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
            </div>
          </>
        ) : (
          <form key="address" ref={addressForm} className="delivery-form mt-5 grid gap-4" onSubmit={submit}>
            {live && <p className="checkout-notice">{t("We’ll reserve your rice for 15 minutes while you pay. Check your delivery address before continuing.", "भुगतान के लिए हम आपका चावल 15 मिनट तक अलग रखेंगे। आगे बढ़ने से पहले पता जाँच लें।")}</p>}
            {!live && payu && <p className="checkout-notice" data-test={online}>
              {online
                ? t("For the PayU test, use a sample address and an email you can check.", "PayU के परीक्षण के लिए एक काल्पनिक पता और अपना ईमेल भरें।")
                : t("For a real booking, enter your full delivery address. We’ll confirm by email.", "बुकिंग के लिए अपना पूरा पता भरें। हम ईमेल से पुष्टि करेंगे।")}
            </p>}
            {trap}
            <fieldset className="checkout-contact" disabled={testing || pending}>
              <legend>{t("Contact and delivery", "संपर्क और डिलीवरी")}</legend>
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
              {profile && <p className="checkout-tip">{t("Use your account email to see this order in My account.", "अपने खाते में ऑर्डर देखने के लिए उसी खाते का ईमेल भरें।")}</p>}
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
              </label>
              {selected?.review_postage && region != null && <PinOffice pin={pin} hi={hi} />}
              <label className="checkout-address">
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
            </fieldset>
            {!live && payu && <fieldset className="checkout-method" disabled={busy}>
              <legend>{t("Payment", "भुगतान")}</legend>
              <label>
                <input type="radio" name="method" value="payu" checked={online} onChange={() => { setOnline(true); setResult(undefined); setDeliveryError(""); }} />
                <span><strong>PayU</strong> <b>{t("Test mode", "परीक्षण")}</b>
                  <small>{t("Test payment and email receipt only. No charge or shipment.", "सिर्फ़ टेस्ट भुगतान और ईमेल से रसीद। पैसे नहीं कटेंगे और पार्सल नहीं भेजा जाएगा।")}</small>
                </span>
              </label>
              <label>
                <input type="radio" name="method" value="book" checked={!online} onChange={() => { setOnline(false); setResult(undefined); setDeliveryError(""); }} />
                <span><strong>{t("Book without payment", "बिना भुगतान के बुक करें")}</strong>
                  <small>{t("Send a real booking request. We’ll confirm delivery by email.", "असली बुकिंग का अनुरोध भेजें। हम ईमेल से डिलीवरी की पुष्टि करेंगे।")}</small>
                </span>
              </label>
            </fieldset>}
            <label className="checkout-consent">
              <span>
                <input type="checkbox" required key={online ? "test" : "book"} name="consent" /> {t("I agree to the", "मैं")}{" "}
                <Link href={base + "/terms"} target="_blank" className="text-link">
                  {t("booking terms", "बुकिंग की शर्तों")}
                </Link>{" "}
                {t("and have read the", "से सहमत हूँ और मैंने")}{" "}
                <Link href={base + "/privacy"} target="_blank" className="text-link">
                  {t("privacy policy", "गोपनीयता नीति")}
                </Link>
                {hi ? " पढ़ ली है।" : "."}
              </span>
            </label>
            {issue}
            {total !== null && <p className="checkout-total" aria-live="polite">
              <span>{t("Total with delivery", "डिलीवरी सहित कुल रकम")}</span>
              <strong>{rupees(total)}</strong>
            </p>}
            <button className="btn btn-primary" formNoValidate={!!needsQuote} disabled={busy}>
              {checking ? t("Checking PIN…", "पिन कोड जाँच रहे हैं…")
                : testing ? t("Opening PayU…", "PayU खुल रहा है…")
                : pending ? t("Sending…", "भेज रहे हैं…")
                : needsQuote ? t("Check delivery", "डाक खर्च देखें")
                : live ? t("Pay with PayU", "PayU से भुगतान करें") + " · " + rupees(total!)
                : online ? t("Pay with PayU (test)", "PayU से टेस्ट भुगतान करें") + " · " + rupees(total!)
                : t("Request booking", "बुकिंग का अनुरोध भेजें")}
            </button>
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
