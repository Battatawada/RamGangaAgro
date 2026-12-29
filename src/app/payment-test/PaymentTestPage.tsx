import { grains, rupees, weight } from "@/content/bookings";
import { CheckoutSteps } from "@/components/CheckoutSteps";
import Image from "next/image";
import { testProviders, testRef, testTotal } from "@/content/payment-test";
import { resumeTest, type PaymentTest } from "@/server/payments/test-orders";
import { TestControls, PrintReceipt, GrainThumbnail } from "./TestControls";

export function PaymentTestPage({ row, hi }: { row: PaymentTest; hi: boolean }) {
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  const sim = row.mode === "simulator";
  const gateway = testProviders[row.mode];
  const amount = rupees(testTotal(row));
  const done = row.state === "completed";
  const status = {
    ready: [
      t("Review your payment", "रकम जाँच लें"),
      sim
        ? t(
            "Choose a result on the next screen to see what a customer would receive.",
            "अगले चरण में आप सफल या असफल भुगतान का अभ्यास कर सकते हैं।",
          )
        : t(
            `Check your total of ${amount}. After the ${gateway} test, you’ll return here for your receipt.`,
            `कुल रकम ${amount} है। ${gateway} पर परीक्षण के बाद आप रसीद के लिए इसी पन्ने पर लौटेंगे।`,
          ),
    ],
    pending: [
      t("Awaiting confirmation", "पुष्टि का इंतज़ार है"),
      sim
        ? t(
            "Choose a result or leave this page open to keep the test pending.",
            "नीचे नतीजा चुनें या पुष्टि के लिए इसे अभी खुला छोड़ दें।",
          )
        : t(
            `We’re checking with ${gateway}. Please don’t start another payment.`,
            `हम ${gateway} से भुगतान की पुष्टि कर रहे हैं। कृपया दोबारा भुगतान न करें।`,
          ),
    ],
    failed: [
      t("Payment didn’t go through", "भुगतान नहीं हुआ"),
      row.attempt < 3
        ? t(
            "You can retry with the same packs and delivery charge.",
            "उन्हीं पैकेटों और डाक खर्च के साथ दोबारा कोशिश करें।",
          )
        : t("No payment was collected.", "कोई रकम नहीं कटी।"),
    ],
    completed: [
      row.delivery ? t("Test order confirmed", "टेस्ट ऑर्डर की पुष्टि हो गई") : t("Test payment successful", "परीक्षण सफल रहा"),
      row.delivery ? t("We’ll email your receipt. This was a test, so there’s no charge or shipment.",
          "रसीद ईमेल से मिलेगी। यह सिर्फ़ परीक्षण था। पैसे नहीं कटे हैं और कोई पार्सल नहीं भेजा जाएगा।") : t(
        "Your test receipt is ready. No money was collected or order placed.",
        "परीक्षण की रसीद तैयार है। कोई पैसा नहीं कटा और कोई ऑर्डर दर्ज नहीं हुआ।",
      ),
    ],
  }[row.state];
  return (
    <div className="pay-wrap" data-state={row.state}>
      <article className="pay-sheet">
        <section className="pay-bill">
          <div className="pay-brand">
            <Image src="/rg-logo.png" width={54} height={54} alt="" unoptimized />
            <strong>{t("Ram Ganga Naturals", "राम गंगा नैचुरल्स")}</strong>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">
              {done ? t("Test receipt", "परीक्षण की रसीद") : t("Order summary", "बुकिंग का विवरण")}
            </h2>
            <span className="text-sm">{testRef(row.id)}</span>
          </div>
          <div className="pay-grain">
            <GrainThumbnail crop={row.crop} />
            <div>
              <h3>{grains[row.crop][hi ? 1 : 0]}</h3>
              <p>
                {row.packs} × {weight(row.grams, hi)} · {t("Mamoni, Rajasthan", "मामोनी, राजस्थान")}
              </p>
            </div>
          </div>
          <dl>
            <div>
              <dt>
                {t("Grain", "अनाज")} ({row.packs} × {rupees(row.price)})
              </dt>
              <dd>{rupees(row.packs * row.price)}</dd>
            </div>
            <div>
              <dt>{t("Delivery", "डिलीवरी")}</dt>
              <dd>{rupees(row.freight)}</dd>
            </div>
            <div>
              <dt>{t("Test total", "परीक्षण की कुल रकम")}</dt>
              <dd>{amount}</dd>
            </div>
          </dl>
        </section>
        <section className="pay-next" aria-live="polite">
          {row.mode === "payu" && (row.delivery || !row.recipient) && <CheckoutSteps hi={hi} payu stage={done ? 3 : 2} />}
          <span className="test-mode">
            {done && <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10" cy="10" r="9" /><path d="m5 10 3 3 6-6" /></svg>}
            {sim ? t("Simulator", "अभ्यास") : gateway + t(" sandbox", " परीक्षण")}
          </span>
          <h1 className="type-h2">{status[0]}</h1>
          <p>{status[1]}</p>
          <TestControls
            id={row.id}
            state={row.state}
            attempt={row.attempt}
            hi={hi}
            mode={row.mode}
            resume={!!resumeTest(row)}
          />
          {done && <PrintReceipt hi={hi} />}
          {!done && <p className="pay-note">
            {t(
              "Test only. No charge or dispatch. Never use real payment details.",
              "यह केवल परीक्षण है। न पैसे कटेंगे, न पार्सल भेजा जाएगा। बैंक या कार्ड की असली जानकारी न भरें।",
            )}
          </p>}
        </section>
      </article>
      <p className="pay-help">
        <a className="text-link" href={(hi ? "/hi" : "") + "/book?crop=" + row.crop + "&size=" + row.grams}>{t("Back to shop", "दुकान पर लौटें")}</a> ·{" "}
        {t("Questions about this test?", "परीक्षण से जुड़ा कोई सवाल है?")}{" "}
        <a className="text-link" href="mailto:orders@rgagro.me">
          orders@rgagro.me
        </a>
        {" · "}<a className="text-link" href="tel:+919602286531">+91 96022 86531</a>
      </p>
    </div>
  );
}
