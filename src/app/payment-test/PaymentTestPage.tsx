import { grains, rupees, weight } from "@/content/bookings";
import { paymentStates, testRef, testTotal } from "@/content/payment-test";
import { resumeTest, type PaymentTest } from "@/server/payments/test-orders";
import { TestControls } from "./TestControls";
import { Brand } from "@/components/Brand";

export function PaymentTestPage({ row, hi }: { row: PaymentTest; hi: boolean }) {
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  const sim = row.mode === "simulator";
  const lang = hi ? 1 : 0;
  return (
    <div className="bg-paper px-4 py-10 sm:py-16">
      <article className="mx-auto max-w-lg border-t-4 border-green bg-paper-raised p-6 sm:p-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-sm text-clay-deep">
          <strong>
            {sim ? t("Simulator · No gateway", "अभ्यास · बैंक से जुड़ा नहीं है") : "PhonePe · UAT"}
          </strong>
          <span>{testRef(row.id)}</span>
        </div>
        <h1 className="type-h2">{paymentStates[row.state][lang]}</h1>
        <p className="my-4 text-raktshali">
          {t(
            "Test only. No money will move and no parcel will be sent. Never enter real payment details.",
            "यह सिर्फ़ अभ्यास है। पैसे नहीं कटेंगे और पार्सल नहीं भेजा जाएगा। बैंक या कार्ड की असली जानकारी न भरें।",
          )}
        </p>
        <dl className="my-6 grid gap-3 border-y border-line py-5 tabular-nums">
          <div className="flex justify-between gap-3">
            <dt>
              {grains["raktshali-rice"][lang]} · {row.packs} × {weight(row.grams, hi)}
            </dt>
            <dd>{rupees(row.packs * row.price)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t("Delivery", "डिलीवरी")}</dt>
            <dd>{rupees(row.freight)}</dd>
          </div>
          <div className="flex justify-between text-xl font-semibold">
            <dt>{t("Total", "कुल रकम")}</dt>
            <dd>{rupees(testTotal(row))}</dd>
          </div>
        </dl>
        {row.state === "pending" && (
          <p>
            {sim
              ? t(
                  "Choose an outcome below, or leave this test pending.",
                  "नीचे परिणाम चुनें या परीक्षण को अभी अधूरा छोड़ दें।",
                )
              : t(
                  "Waiting for confirmation from PhonePe. Please don’t pay again.",
                  "PhonePe से पुष्टि का इंतज़ार है। दोबारा भुगतान न करें।",
                )}
          </p>
        )}
        {row.state === "completed" && (
          <div className="flex items-center gap-4">
            <Brand compact hindi={hi} />
            <strong>
              {t("Test receipt · No payment collected", "परीक्षण की रसीद · कोई भुगतान नहीं लिया गया")}
            </strong>
          </div>
        )}
        <TestControls
          id={row.id}
          state={row.state}
          attempt={row.attempt}
          hi={hi}
          mode={row.mode}
          resume={!!resumeTest(row)}
        />
      </article>
    </div>
  );
}
