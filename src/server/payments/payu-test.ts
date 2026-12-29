import "server-only";
import { grains } from "@/content/bookings";
import { z } from "zod";
import type { TestState } from "@/content/payment-test";
import { testInvoice, type TestInvoice } from "./test-invoice";

// PayU Payment Links UAT only. Never accept a caller-supplied API origin.
const links = "https://uatoneapi.payu.in/payment-links";
const oauth = "https://uat-accounts.payu.in/oauth/token";

function credentials() {
  const client = process.env.PAYU_TEST_CLIENT_ID?.trim();
  const secret = process.env.PAYU_TEST_CLIENT_SECRET?.trim();
  const merchantId = process.env.PAYU_TEST_MERCHANT_ID?.trim();
  if (client && secret && merchantId && /^\d+$/.test(merchantId)) return { client, secret, merchantId };
}

export const hasPayuTest = () => !!credentials();

async function request(url: string, init: RequestInit) {
  const response = await fetch(url, {
    ...init, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("PayU sandbox request failed");
  return response.json() as Promise<unknown>;
}

let cached: { client: string; value: string; until: number } | undefined;
async function api() {
  const config = credentials();
  if (!config) throw new Error("PayU test credentials missing");
  const { client, secret, merchantId } = config;
  if (!cached || cached.client !== client || cached.until <= Date.now()) {
    const token = z.object({ access_token: z.string().min(1), expires_in: z.number().positive() }).parse(
      await request(oauth, {
        method: "POST",
        body: new URLSearchParams({
          client_id: client, client_secret: secret, grant_type: "client_credentials",
          scope: "create_payment_links update_payment_links read_payment_links",
        }),
      }),
    );
    cached = { client, value: token.access_token, until: Date.now() + (token.expires_in - 60) * 1000 };
  }
  const headers = { merchantId, Authorization: "Bearer " + cached.value, "Content-Type": "application/json" };
  return async (path: string, method = "GET", data?: object) => {
    try {
      const response = await request(links + path, { headers, method, body: JSON.stringify(data) });
      return z.object({ status: z.literal(0), result: z.unknown() }).parse(response).result;
    } catch (error) {
      cached = undefined;
      throw error;
    }
  };
}

export function payuReference(attemptId: string) {
  return "RGN" + z.uuid().parse(attemptId).replaceAll("-", "").slice(0, 26);
}

export function payuCheckoutUrl(value: string) {
  const url = new URL(value);
  if (url.origin !== "https://dashboard-staging.payu.in" || url.username || url.password ||
      !url.pathname.startsWith("/invoice/"))
    throw new Error("Unexpected PayU test checkout URL");
  return url.href;
}

const money = z.union([z.number(), z.string()]).transform(value => {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value));
  return match ? Number(match[1] + (match[2] ?? "").padEnd(2, "0")) : NaN;
}).pipe(z.int().nonnegative());

function invoice(reference: string, paise: number) {
  return z.object({
    invoiceNumber: z.literal(reference),
    currency: z.literal("INR"),
    totalAmount: money.pipe(z.literal(paise)),
    isPartialPaymentAllowed: z.literal(false),
    maxPaymentsAllowed: z.literal(1),
    active: z.boolean(),
  });
}

export async function startPayuTest(input: TestInvoice, attemptId: string) {
  const { crop, grams, packs, paise } = testInvoice(input);
  const referenceId = payuReference(attemptId);
  const callback = "https://rgagro.me/api/payu/test/" + attemptId;
  const send = await api();
  // PayU expects an IST wall-clock timestamp without a zone.
  const expiryDate = new Date(Date.now() + (330 + 15) * 60000).toISOString().slice(0, 19).replace("T", " ");
  const created = await send("", "POST", {
    invoiceNumber: referenceId, source: "API", expiryDate, currency: "INR", subAmount: paise / 100,
    description: `Ram Ganga Naturals TEST ${grains[crop][0]} ${packs} x ${grams} g`,
    maxPaymentsAllowed: 1, isPartialPaymentAllowed: false, isAmountFilledByCustomer: false,
    viaEmail: false, viaSms: false, viaWhatsapp: false,
    successURL: callback, failureURL: callback,
  });
  const result = invoice(referenceId, paise).extend({
    active: z.literal(true), paymentLink: z.string(),
  }).parse(created);
  return { referenceId, paise, checkoutUrl: payuCheckoutUrl(result.paymentLink) };
}

export async function verifyPayuTest(referenceId: string, paise: number): Promise<TestState> {
  if (!/^RGN[a-f0-9]{26}$/.test(referenceId) || !Number.isSafeInteger(paise) || paise <= 0)
    throw new Error("Invalid PayU test invoice");
  const send = await api();
  const result = invoice(referenceId, paise).extend({
    merchantId: z.coerce.string().pipe(z.literal(credentials()!.merchantId)),
    totalAmountCollected: money, paymentStatus: z.string(), status: z.string(),
    amountStatus: z.string().nullable(), isAmountFilledByCustomer: z.literal(false),
  }).parse(await send("/" + referenceId));
  // PayU can expire a fully paid link. Link availability alone is never proof of payment.
  if (result.paymentStatus === "Paid" && result.amountStatus === "FULLY_PAID" &&
      result.totalAmountCollected === paise) return "completed";
  if (!result.active && ["expired", "inactive"].includes(result.status) &&
      result.paymentStatus === "Unpaid" && result.totalAmountCollected === 0) return "failed";
  return "pending";
}

export async function retirePayuTest(attemptId: string) {
  const invoiceNumber = payuReference(attemptId);
  const send = await api();
  const retired = z.object({ invoiceNumber: z.literal(invoiceNumber), active: z.literal(false) });
  const current = await send("/" + invoiceNumber);
  if (!retired.safeParse(current).success)
    retired.parse(await send("/" + invoiceNumber, "PUT", { active: false }));
}
