import "server-only";
import { grains, type ShopGrain } from "@/content/bookings";
import { z } from "zod";
import { PRODUCTION_ENDPOINT } from "../db/connection-policy";

// Stopping new checkouts must not stop verification of previously issued links.
function credentials() {
  const env = process.env;
  const client = env.PAYU_LIVE_CLIENT_ID?.trim();
  const secret = env.PAYU_LIVE_CLIENT_SECRET?.trim();
  const merchant = env.PAYU_LIVE_MERCHANT_ID?.trim();
  if (env.NODE_ENV !== "production" || env.APP_ENV !== "production" || env.VERCEL ||
      env.SITE_URL !== "https://rgagro.me" ||
      !URL.parse(env.DATABASE_URL ?? "")?.hostname.startsWith(PRODUCTION_ENDPOINT + "-pooler.") ||
      !client || !secret || !merchant || !/^\d+$/.test(merchant) ||
      client === env.PAYU_TEST_CLIENT_ID || secret === env.PAYU_TEST_CLIENT_SECRET) return;
  return { client, secret, merchant };
}

export const liveMerchant = () => process.env.PAYU_LIVE_ENABLED === "true" ? credentials()?.merchant : undefined;
export const canReconcile = () => Boolean(credentials());
export const invoiceFor = (id: string) => "RGL" + z.uuid().parse(id).replaceAll("-", "").slice(0,26);

const money = z.union([z.number(), z.string()]).transform(value => {
  const parts = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value));
  return parts ? Number(parts[1] + (parts[2] ?? "").padEnd(2,"0")) : NaN;
}).pipe(z.int().nonnegative());

async function request(url: string, init: RequestInit) {
  const response = await fetch(url, { ...init, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("PayU unavailable");
  return response.json() as Promise<unknown>;
}

let token: { client: string; value: string; until: number } | undefined;
export type Charge = { crop?: ShopGrain; id: string; merchant: string; price: number; packs: number; freight: number };

async function invoice(order: Charge, create: boolean) {
  const config = credentials();
  if (!config || config.merchant !== order.merchant || (create && !liveMerchant())) throw new Error("PayU disabled");
  const reference = invoiceFor(order.id);
  const total = z.int().positive().parse(order.price * order.packs + order.freight);
  if (!token || config.client !== token.client || token.until < Date.now()) {
    const result = z.object({access_token:z.string().min(1),expires_in:z.number().positive()}).parse(
      await request("https://accounts.payu.in/oauth/token", {
        method:"POST", body:new URLSearchParams({client_id:config.client,client_secret:config.secret,
          grant_type:"client_credentials",scope:"create_payment_links read_payment_links"}),
      }));
    token = {client:config.client,value:result.access_token,until:Date.now()+(result.expires_in-60)*1000};
  }
  const callback = "https://rgagro.me/api/payu/live/" + order.id;
  const payload = {
    invoiceNumber:reference,source:"API",currency:"INR",subAmount:total/100,
    description:"Ram Ganga Naturals " + grains[order.crop ?? "raktshali-rice"][0],
    // PayU expects a local timestamp in India.
    expiryDate:new Date(Date.now()+(330+15)*60000).toISOString().slice(0,19).replace("T"," "),
    maxPaymentsAllowed:1,isPartialPaymentAllowed:false,isAmountFilledByCustomer:false,
    viaEmail:false,viaSms:false,viaWhatsapp:false,successURL:callback,failureURL:callback,
  };
  try {
    const raw = await request("https://oneapi.payu.in/payment-links" + (create ? "" : "/" + reference),{
      method:create ? "POST":"GET",headers:{merchantId:order.merchant,Authorization:"Bearer "+token.value,"Content-Type":"application/json"},
      body:create ? JSON.stringify(payload):undefined,
    });
    return z.object({status:z.literal(0),result:z.object({
      invoiceNumber:z.literal(reference),merchantId:z.coerce.string().pipe(z.literal(order.merchant)),
      currency:z.literal("INR"),totalAmount:money.pipe(z.literal(total)),isPartialPaymentAllowed:z.literal(false),
      maxPaymentsAllowed:z.literal(1),isAmountFilledByCustomer:z.literal(false),active:z.boolean(),
    }).passthrough()}).parse(raw).result;
  } catch {
    token=undefined;
    throw new Error("PayU invoice could not be verified");
  }
}

function checkoutUrl(result: {active:boolean;paymentLink?:unknown}) {
  const url = new URL(z.string().parse(result.paymentLink));
  if (!result.active || url.origin !== "https://dashboard.payu.in" || url.username || url.password ||
      !url.pathname.startsWith("/invoice/")) throw new Error("Unexpected PayU link");
  return url.href;
}

export async function createLink(order: Charge) {
  return checkoutUrl(await invoice(order,true));
}

export async function checkLink(order: Charge) {
  const raw = await invoice(order,false);
  const r = z.object({totalAmountCollected:money,paymentStatus:z.string(),status:z.string(),
    amountStatus:z.string().nullable()}).parse(raw);
  if (r.paymentStatus === "Paid" && r.amountStatus === "FULLY_PAID" && r.totalAmountCollected === raw.totalAmount)
    return { state:"paid" } as const;
  if (r.paymentStatus === "Unpaid" && r.totalAmountCollected === 0) {
    if (!raw.active && ["expired","inactive"].includes(r.status)) return {state:"expired"} as const;
    if (raw.active && liveMerchant()) return {state:"pending",url:checkoutUrl(raw)} as const;
  }
  return {state:"pending"} as const;
}
