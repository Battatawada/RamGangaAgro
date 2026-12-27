import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { payuReference, retirePayuTest, startPayuTest, verifyPayuTest } from "@/server/payments/payu-test";

const send = vi.fn();
const attempt = "ae6a2b53-2080-49d7-ba26-519c32d41ba6";
const invoiceNumber = payuReference(attempt);
const paymentLink = "https://dashboard-staging.payu.in/invoice/abc/test";
const basket = { grams: 500, packs: 1, price: 25000, freight: 6800 } as const;
const paid = {
  invoiceNumber, merchantId: 12345, totalAmount: "318.00", totalAmountCollected: 318,
  currency: "INR", isPartialPaymentAllowed: false, isAmountFilledByCustomer: false,
  maxPaymentsAllowed: 1, active: false, status: "expired", paymentStatus: "Paid", amountStatus: "FULLY_PAID",
};
const respond = (data: object) => send.mockResolvedValueOnce(Response.json({ status: 0, result: data }));

beforeEach(() => {
  send.mockReset().mockResolvedValueOnce(Response.json({ access_token: "sandbox", expires_in: 7200 }));
  vi.stubGlobal("fetch", send);
  vi.stubEnv("PAYU_TEST_CLIENT_ID", crypto.randomUUID());
  vi.stubEnv("PAYU_TEST_CLIENT_SECRET", "dummy-secret");
  vi.stubEnv("PAYU_TEST_MERCHANT_ID", "12345");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("creates a single-use sandbox link for the exact server total without sharing customer details", async () => {
  respond({ ...paid, active: true, paymentLink });
  expect(await startPayuTest(basket, attempt)).toEqual({ referenceId: invoiceNumber, paise: 31800, checkoutUrl: paymentLink });
  expect(send.mock.calls[0][0]).toBe("https://uat-accounts.payu.in/oauth/token");
  const [url, init] = send.mock.calls[1];
  expect(url).toBe("https://uatoneapi.payu.in/payment-links");
  const payload = JSON.parse(init.body);
  expect(payload).toMatchObject({
    invoiceNumber, subAmount: 318, currency: "INR", maxPaymentsAllowed: 1,
    viaEmail: false, viaSms: false, viaWhatsapp: false, isPartialPaymentAllowed: false,
    successURL: "https://rgagro.me/api/payu/test/" + attempt, failureURL: "https://rgagro.me/api/payu/test/" + attempt,
  });
  expect(payload.customer).toBeUndefined();
});

it.each(["https://payu.in/invoice/live","https://dashboard-staging.payu.in.attacker.test/invoice/test",
  "http://dashboard-staging.payu.in/invoice/test", "https://dashboard-staging.payu.in/other"])("blocks %s", async url => {
  respond({ ...paid, active:true, paymentLink:url });
  await expect(startPayuTest(basket, attempt)).rejects.toThrow();
});

it("verifies paid links even after expiry", async () => {
  respond(paid);
  expect(await verifyPayuTest(invoiceNumber, 31800)).toBe("completed");
});

it.each([{invoiceNumber:"other"}, {merchantId:999}, {currency:"USD"}, {totalAmount:318.001},
  {isPartialPaymentAllowed:true}, {isAmountFilledByCustomer:true}, {maxPaymentsAllowed:2}])("rejects mismatched invoices %o", async change => {
  respond({...paid,...change});
  await expect(verifyPayuTest(invoiceNumber,31800)).rejects.toThrow();
});

it.each([{totalAmountCollected:317},{totalAmountCollected:319},{paymentStatus:"Unpaid"},{amountStatus:null}])("keeps ambiguous results pending %o", async change => {
  respond({...paid,...change});
  expect(await verifyPayuTest(invoiceNumber,31800)).toBe("pending");
});

it("retires active links before cleanup", async () => {
  respond({...paid, active:true});
  respond({invoiceNumber, active:false});
  await retirePayuTest(attempt);
  expect(send.mock.calls[2][1]).toMatchObject({method:"PUT",body:JSON.stringify({active:false})});
});

it("fails closed without a test secret", async () => {
  vi.stubEnv("PAYU_TEST_CLIENT_SECRET","");
  await expect(startPayuTest(basket,attempt)).rejects.toThrow();
  expect(send).not.toHaveBeenCalled();
});
