import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { paymentStates, testPath, testProviders, testRef, testTotal, type TestState } from "@/content/payment-test";
import { grains, rupees, weight } from "@/content/bookings";
import { wholesaleRecipients } from "../actions/core/wholesale";
import { brandedMessage } from "../booking-message";
import { submit } from "../booking-mail";
import { getDb } from "../db";
import type { PaymentTest } from "./test-orders";

export function testMessage(row: PaymentTest, state: TestState, attempt: number, team: boolean) {
  const hi = !team && row.language === "hi";
  const confirmed = row.delivery && state === "completed";
  const title = confirmed ? (hi ? "टेस्ट ऑर्डर की पुष्टि" : "Test order confirmed") : paymentStates[state][hi ? 1 : 0];
  const ref = testRef(row.id);
  const site = "https://rgagro.me";
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  const source = row.mode === "simulator" ? t("Local simulation", "भुगतान का अभ्यास")
    : testProviders[row.mode] + t(" sandbox", " परीक्षण");
  const intro = {
    ready: t("The sample amount is ready to review.", "उदाहरण के लिए तय की गई रकम देख लें।"),
    pending: t("Check the result before trying again.", "दोबारा कोशिश करने से पहले स्थिति जाँच लें।"),
    failed: t(
      "This test failed. Review the status before retrying.",
      "परीक्षण सफल नहीं हुआ। दोबारा कोशिश से पहले स्थिति जाँच लें।",
    ),
    completed: t(
      "This is a simulated receipt. No money was transferred.",
      "यह केवल परीक्षण की रसीद है। कोई पैसा नहीं कटा।",
    ),
  }[state];
  return brandedMessage({
    hi,
    title,
    heading: source + " · " + ref,
    subject:
      "[TEST] " +
      (team ? "Farm team · " : "") +
      title +
      " · " +
      ref +
      " · " +
      attempt +
      " · Ram Ganga Naturals",
    banner: t("TEST ONLY · No money or dispatch", "केवल परीक्षण · न भुगतान होगा, न पार्सल भेजा जाएगा"),
    intro: confirmed ? (team
      ? "PayU verified the sandbox order. Delivery details are in the dashboard. Do not pack or dispatch."
      : t("Thank you for trying our checkout. PayU confirmed your test order. No money was collected and no parcel will be sent.",
          "आपका टेस्ट ऑर्डर पूरा हो गया है। PayU ने इसकी पुष्टि कर दी है। पैसे नहीं कटे हैं और कोई पार्सल नहीं भेजा जाएगा।"))
      : intro,
    details: [
      grains["raktshali-rice"][hi ? 1 : 0] + " · " + row.packs + " × " + weight(row.grams, hi),
      t("Rice ", "चावल ") + rupees(row.price * row.packs),
      t("Delivery ", "डिलीवरी ") + rupees(row.freight),
      t("Total ", "कुल रकम ") + rupees(testTotal(row)),
    ],
    hint: t(
      "For testing only. Never enter real payment details.",
      "बैंक या कार्ड की असली जानकारी न भरें।",
    ),
    link: site + (team ? "/admin/payments#"+ref : testPath(row.id, hi)),
    label: team ? "Open test dashboard" : confirmed ? t("View test receipt", "टेस्ट रसीद देखें") : t("Review payment test", "परीक्षण देखें"),
  });
}

// Claim only the first event. Preserve later transitions and skip previously accepted recipients.
export async function flushTestMail(id: string) {
  const db = getDb();
  for (let n = 0; n < 8; n++) {
    const [row] =
      await db.execute<PaymentTest>(sql`update payment_tests set mail_until=now()+interval '2 minutes'
      where id=${id} and mail_queue <> '[]'::jsonb and (mail_until is null or mail_until<now()) returning *`);
    if (!row) {
      const [left] = await db.execute(
        sql`select id from payment_tests where id=${id} and mail_queue <> '[]'::jsonb`,
      );
      return !left;
    }
    const event = row.mail_queue[0];
    const team = wholesaleRecipients();
    const sent = { ...row.mail_sent };
    const send = async (to: string, internal: boolean) => {
      const key = internal ? createHash("sha256").update(to).digest("hex") : "customer";
      if (sent[key]) return true;
      try {
        if (await submit(to, testMessage(row, event.state, event.attempt, internal)))
          return (sent[key] = true);
      } catch {
        /* Retried by the operator. */
      }
      return false;
    };
    const ok =
      !!row.recipient &&
      team.length > 0 &&
      (row.delivery
        ? row.mode === "payu" && row.state === "completed" && event.state === "completed"
        : team.includes(row.recipient)) &&
      (await Promise.all([send(row.recipient, false), ...team.map((to) => send(to, true))])).every(
        Boolean,
      );
    const [result] = await db.execute(sql`update payment_tests set mail_until=null,
      mail_sent=${JSON.stringify(ok ? {} : sent)}::jsonb,
      mail_queue=case when ${ok} then mail_queue - 0 else mail_queue end
      where id=${id} and mail_queue->0=${JSON.stringify(event)}::jsonb
      returning jsonb_array_length(mail_queue) as remaining`);
    if (!ok || !result) return false;
    if (!result.remaining) return true;
  }
  return false;
}
