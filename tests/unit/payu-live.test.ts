import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { checkLink, createLink, invoiceFor, liveMerchant } from "@/server/payments/payu-live";

const charge = {id:crypto.randomUUID(), merchant:"123",price:15000,freight:10700,packs:1};
const paymentLink = "https://dashboard.payu.in/invoice/sample";
const data = {invoiceNumber:invoiceFor(charge.id),merchantId:123,currency:"INR",totalAmount:"257.00",
  active:true,maxPaymentsAllowed:1,isPartialPaymentAllowed:false,isAmountFilledByCustomer:false,paymentLink,
  totalAmountCollected:257,paymentStatus:"Paid",amountStatus:"FULLY_PAID",status:"active"};
const send = vi.fn();
const respond = (fields:object) => send.mockResolvedValueOnce(Response.json({status:0,result:{...data,...fields}}));

beforeEach(()=>{
  vi.stubEnv("NODE_ENV","production");
  vi.stubEnv("APP_ENV","production");
  vi.stubEnv("SITE_URL","https://rgagro.me");
  vi.stubEnv("DATABASE_URL","postgresql://rga_app@ep-curly-salad-a10wokga-pooler.example.invalid/db");
  vi.stubEnv("VERCEL","");
  vi.stubEnv("PAYU_LIVE_ENABLED","true");
  vi.stubEnv("PAYU_LIVE_CLIENT_ID",crypto.randomUUID());
  vi.stubEnv("PAYU_LIVE_CLIENT_SECRET","fake");
  vi.stubEnv("PAYU_LIVE_MERCHANT_ID",charge.merchant);
  send.mockReset().mockResolvedValueOnce(Response.json({access_token:"mock",expires_in:3600}));
  vi.stubGlobal("fetch",send);
});
afterEach(()=>{vi.unstubAllGlobals(); vi.unstubAllEnvs();});

it("labels the PayU invoice with the chosen grain", async () => {
  respond({totalAmount:177});
  expect(await createLink({...charge, crop:"bajra", price:7000})).toBe(paymentLink);
  expect(JSON.parse(send.mock.calls[1][1].body)).toMatchObject({
    description:"Ram Ganga Naturals Whole bajra", subAmount:177,
  });
});

it("binds the exact INR total and callback to a single-use link",async()=>{
  respond({});
  expect(await createLink(charge)).toBe(paymentLink);
  expect(send.mock.calls[1][0]).toBe("https://oneapi.payu.in/payment-links");
  expect(JSON.parse(send.mock.calls[1][1].body)).toMatchObject({subAmount:257,maxPaymentsAllowed:1,
    isPartialPaymentAllowed:false,isAmountFilledByCustomer:false,viaSms:false,viaEmail:false,
    successURL:"https://rgagro.me/api/payu/live/"+charge.id});
});
it.each([{merchantId:124},{currency:"USD"},{invoiceNumber:"other"},{totalAmount:257.01},
  {maxPaymentsAllowed:2},{isPartialPaymentAllowed:true},{isAmountFilledByCustomer:true}])("rejects mismatched invoice %j",async patch=>{
  respond(patch);
  await expect(checkLink(charge)).rejects.toThrow();
});
it("rejects staging checkout redirects",async()=>{
  respond({paymentLink:"https://dashboard-staging.payu.in/invoice/test"});
  await expect(createLink(charge)).rejects.toThrow();
});
it("continues reconciling after pausing new charges",async()=>{
  vi.stubEnv("PAYU_LIVE_ENABLED","false");
  expect(liveMerchant()).toBeUndefined();
  await expect(createLink(charge)).rejects.toThrow();
  respond({active:false});
  expect((await checkLink(charge)).state).toBe("paid");
});
it("holds partial or uncertain payments and releases only verified unpaid expiry",async()=>{
  respond({totalAmountCollected:100});
  expect((await checkLink(charge)).state).toBe("pending");
  respond({active:false,status:"expired",paymentStatus:"Unpaid",totalAmountCollected:0,amountStatus:null});
  expect((await checkLink(charge)).state).toBe("expired");
});
it("disallows staging, missing and reused test credentials",()=>{
  vi.stubEnv("APP_ENV","private-staging");
  expect(liveMerchant()).toBeUndefined();
  vi.stubEnv("APP_ENV","production");
  vi.stubEnv("PAYU_TEST_CLIENT_SECRET","fake");
  expect(liveMerchant()).toBeUndefined();
  vi.stubEnv("PAYU_LIVE_CLIENT_SECRET","");
  expect(liveMerchant()).toBeUndefined();
});
