import { Shipment } from "./Shipment";
import Link from "next/link";
import { SignIn, SignOutButton, UserButton } from "@clerk/nextjs";
import { bookingTotal, grains, rupees, stages, weight } from "@/content/bookings";
import type { customerHistory } from "@/server/customer";
import { paymentStates, testPath, testRef, testTotal } from "@/content/payment-test";

type Props = { data: Awaited<ReturnType<typeof customerHistory>>; hi?: boolean };

export function CustomerAccount({ data: { customer, bookings, testOrders }, hi = false }: Props) {
  const t = (en: string, hindi: string) => hi ? hindi : en;
  const base = hi ? "/hi" : "";
  const lang = hi ? 1 : 0;
  const date = new Intl.DateTimeFormat(hi ? "hi-IN" : "en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
  return (
    <div className="account-layout" data-signed-in={!!customer}>
      <div>
        <h1 className="type-h2">{t("My account", "मेरा खाता")}</h1>
        {customer ? <div className="my-5 flex items-center gap-3">
          <UserButton />
          <div className="min-w-0 break-words">
            <strong>{customer.name}</strong>
            <p className="text-sm">{customer.email ?? t("Verify your email in your profile.", "प्रोफ़ाइल में अपना ईमेल सत्यापित करें।")}</p>
          </div>
        </div> : <p className="my-5 max-w-[34ch]">
          {t("Sign in with the email you used to book. You can also track a guest booking with its reference.", "जिस ईमेल से बुकिंग की थी, उसी से साइन इन करें। बिना साइन इन किए भी आप बुकिंग नंबर से स्थिति देख सकते हैं।")}
        </p>}
        {customer && <div className="account-tools">
          <SignOutButton redirectUrl={base || "/"}>
            <button type="button" className="text-link">{t("Sign out", "साइन आउट करें")}</button>
          </SignOutButton>
        </div>}
        <div className="account-links flex flex-wrap items-center gap-5">
          <Link className="btn btn-primary" href={base + "/book"}>{t("Shop", "दुकान")}</Link>
          <Link className="text-link" href={base + "/book?track=1"}>{t("Track booking", "बुकिंग देखें")}</Link>
        </div>
      </div>
      {!customer ? <SignIn routing="hash" fallbackRedirectUrl={base + "/account"} /> :
        <section className="min-w-0">
          <h2 className="type-h3">{t("My bookings", "मेरी बुकिंग")}</h2>
          {customer.email && !bookings.length && !testOrders.length && <div className="account-empty">
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round">
              <path d="M3 9 16 2l13 7v14l-13 7-13-7zM3 9l13 7 13-7M16 16v14M9.5 5.5l13 7v5"/>
            </svg>
            <div>
              <h3>{t("No bookings yet", "अभी कोई बुकिंग नहीं है")}</h3>
              <p>{t("Use this email at checkout to see your bookings here. Used another email?", "इस ईमेल से की गई बुकिंग यहाँ दिखेगी। किसी दूसरे ईमेल से बुक किया था?")}{" "}
                <Link className="text-link" href={base + "/book?track=1"}>{t("Track with a reference", "बुकिंग नंबर से देखें")}</Link>
              </p>
            </div>
          </div>}
          {bookings.map(row => {
            const total = bookingTotal(row);
            return <article className="mt-5 border-t border-line pt-5" key={row.reference}>
              <div className="flex flex-wrap justify-between gap-2 text-sm text-clay-deep">
                <span>{date.format(new Date(row.created_at))} · {row.reference}</span>
                <strong>{stages[row.status][lang]}</strong>
              </div>
              <h3 className="my-2 font-display text-xl">{grains[row.crop][lang]} · {row.packs} × {weight(row.grams, hi)}</h3>
              <p>{t("Delivery PIN", "पिन कोड")} {row.pin}</p>
              {row.payu_invoice && <p>{t("Paid via PayU", "PayU से भुगतान हो गया")} · {row.payu_invoice}</p>}
              {total !== null ? <p>{t("Total with delivery", "डिलीवरी सहित कुल रकम")} · {rupees(total)}</p>
                : row.price_paise !== null && <p>{t("Before delivery", "डिलीवरी से पहले की रकम")} · {rupees(row.price_paise * row.packs)}</p>}
              {row.tracking && <Shipment tracking={row.tracking} hi={hi} />}
              <div className="mt-2 flex flex-wrap gap-x-6">
                <Link className="text-link inline-flex min-h-11 items-center" href={base + "/book?crop=" + row.crop + "&size=" + row.grams}>{t("Book again", "फिर से बुक करें")}</Link>
                <a className="text-link inline-flex min-h-11 items-center" href={"mailto:orders@rgagro.me?subject=" + row.reference}>{t("Ask about this booking", "इस बुकिंग के बारे में पूछें")}</a>
              </div>
            </article>;
          })}
          {!!testOrders.length && <section className="mt-6">
            <h3 className="font-semibold">{t("PayU test orders", "PayU टेस्ट ऑर्डर")}</h3>
            <p className="text-sm">{t("No charges or shipments.", "कोई रकम नहीं कटेगी और पार्सल नहीं भेजा जाएगा।")}</p>
            {testOrders.map(order => <article key={order.id} className="mt-3 border-t pt-3">
              <Link className="text-link" href={testPath(order.id, hi)}>{testRef(order.id)} · {paymentStates[order.state][lang]}</Link>
              <p>{date.format(new Date(order.created_at))} · {grains[order.crop][lang]} · {order.packs} × {weight(order.grams, hi)} · {rupees(testTotal(order))}</p>
            </article>)}
          </section>}
        </section>}
    </div>
  );
}
