import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

// No configurable host, production endpoints, or fallback to live credentials.
const host = "https://api-preprod.phonepe.com/apis/pg-sandbox";
const secrets = () => ({
  client_id: process.env.PHONEPE_UAT_CLIENT_ID?.trim() ?? "",
  client_secret: process.env.PHONEPE_UAT_CLIENT_SECRET?.trim() ?? "",
  client_version: process.env.PHONEPE_UAT_CLIENT_VERSION?.trim() ?? "",
});
export function hasUat() {
  return Object.values(secrets()).every(Boolean);
}

export function authenticWebhook(header: string | null) {
  const name = process.env.PHONEPE_UAT_WEBHOOK_USERNAME;
  const password = process.env.PHONEPE_UAT_WEBHOOK_PASSWORD;
  if (!hasUat() || !name || !password || !header || !/^[0-9a-f]{64}$/i.test(header)) return false;
  const expected = createHash("sha256")
    .update(name + ":" + password)
    .digest();
  return timingSafeEqual(expected, Buffer.from(header, "hex"));
}

async function request(path: string, init: RequestInit) {
  const response = await fetch(host + path, {
    ...init,
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) throw new Error("PhonePe test service unavailable");
  return response.json() as Promise<unknown>;
}

async function headers() {
  if (!hasUat()) throw new Error("Missing UAT credentials");
  const data = await request("/v1/oauth/token", {
    method: "POST",
    body: new URLSearchParams({ ...secrets(), grant_type: "client_credentials" }),
  });
  const { access_token } = z.object({ access_token: z.string().min(1) }).parse(data);
  return { Authorization: "O-Bearer " + access_token, "Content-Type": "application/json" };
}

export function checkoutUrl(value: string) {
  const url = new URL(value);
  if (url.origin !== "https://mercury-uat.phonepe.com" || url.username || url.password)
    throw new Error("Unexpected checkout destination");
  return url.href;
}

export async function initiate(merchantOrderId: string, amount: number, redirectUrl: string) {
  const data = await request("/checkout/v2/pay", {
    method: "POST",
    headers: await headers(),
    body: JSON.stringify({
      merchantOrderId,
      amount,
      expireAfter: 1200,
      paymentFlow: { type: "PG_CHECKOUT", merchantUrls: { redirectUrl } },
    }),
  });
  const order = z
    .object({
      orderId: z.string().min(1),
      state: z.literal("PENDING"),
      redirectUrl: z.string(),
      expireAt: z.number().int().positive(),
    })
    .parse(data);
  return { ...order, redirectUrl: checkoutUrl(order.redirectUrl) };
}

export async function orderStatus(merchantOrderId: string, amount: number, providerId: string | null) {
  const data = await request(
    "/checkout/v2/order/" + encodeURIComponent(merchantOrderId) + "/status?details=false",
    { headers: await headers() },
  );
  const result = z
    .object({
      orderId: z.string().min(1),
      merchantOrderId: z.string().optional(),
      amount: z.coerce.number().int().positive(),
      state: z.enum(["PENDING", "FAILED", "COMPLETED"]),
    })
    .parse(data);
  if (
    result.amount !== amount ||
    (providerId && result.orderId !== providerId) ||
    (result.merchantOrderId && result.merchantOrderId !== merchantOrderId)
  )
    throw new Error("Mismatched test payment");
  return result;
}
