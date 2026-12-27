import "server-only";
import { z } from "zod";
import ranges from "./pin-ranges.json";
import { retailPostage } from "@/content/bookings";

// Sorted inclusive PIN ranges grouped by within-state, west zone, other.
// Local is restricted to the farm's own delivery PIN. No metro discount from Mamoni.
export function retailRegion(pin: string) {
  if (!/^[1-8]\d{5}$/.test(pin)) return null;
  if (pin === "325217") return 0;
  const value = Number(pin);
  const index = ranges.findIndex(group => group.some(([lo, hi]) => lo <= value && value <= hi));
  return index === -1 ? null : index + 1;
}

export function parcelQuote(pin: string, netGrams: number) {
  const region = retailRegion(pin);
  if (region === null || !Number.isInteger(netGrams) || netGrams < 500 || netGrams > 20000) return null;
  // Pack dimensions haven't been measured. Show the basis and confirm at the counter.
  return retailPostage(netGrams + 100)[region];
}

// Developer Portal > API Docs. Never use a postal website session or a production credential here.
const endpoint = "https://test.cept.gov.in/beextcustomer/v1";
let token: { value: string; until: number; user: string } | undefined;
export function postalSandboxEnabled() {
  return !!(process.env.INDIA_POST_TEST_USERNAME && process.env.INDIA_POST_TEST_PASSWORD);
}
class PostalError extends Error {}

export function postalIssue(error: unknown) {
  if (error instanceof PostalError) return error.message;
  if (error instanceof z.ZodError || error instanceof SyntaxError)
    return "Unexpected response from the India Post sandbox. Check the API schema.";
  return "Cannot reach the India Post sandbox. Check the server IP allowlist and try again.";
}

async function postalRequest(path: string, retry = true): Promise<unknown> {
  const username = process.env.INDIA_POST_TEST_USERNAME;
  const password = process.env.INDIA_POST_TEST_PASSWORD;
  if (!username || !password) throw new PostalError("India Post test access unavailable.");
  const init = { signal: AbortSignal.timeout(4500), redirect: "error", cache: "no-store" } as const;
  if (!token || token.user !== username || token.until < Date.now()) {
    const login = await fetch(endpoint + "/access/login", {
      ...init, method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ username, password }),
    });
    if (!login.ok) throw new PostalError("India Post sandbox login failed (HTTP " + login.status + "). Check the sandbox credentials and IP allowlist.");
    const { data } = z.object({ success: z.literal(true), data: z.object({
      access_token: z.string().min(1), expires_in: z.number().positive(),
    }) }).parse(await login.json());
    token = { user: username, value: data.access_token, until: Date.now() + (data.expires_in - 45) * 1000 };
  }
  const res = await fetch(endpoint + path, {...init, headers: { Authorization: "Bearer " + token.value }});
  if (res.status === 401) {
    token = undefined;
    if (retry) return postalRequest(path, false);
  }
  if (res.status === 404) throw new PostalError(path.startsWith("/tracking/")
    ? "No sandbox tracking record for this article."
    : "India Post has no sandbox service for this route.");
  if (!res.ok) throw new PostalError("India Post sandbox request failed (HTTP " + res.status + ").");
  return res.json() as Promise<unknown>;
}

export function sandboxPackRate(pin: string, grams: 500 | 1000) {
  // Provisional single-pack outer dimensions in cm. No guessed dimensions for combined packs.
  return sandboxPostage(pin, grams + 100, grams === 500 ? [20, 15, 5] : [24, 17, 6]);
}

export async function sandboxPostage(pin: string, grams: number, dimensions: [number, number, number]) {
  if (!/^[1-8]\d{5}$/.test(pin)) throw new PostalError("Enter a six-digit destination PIN.");
  const [length,width,height] = dimensions.map(String);
  const query = new URLSearchParams({
    "product-code":"PARCEL", "source-pincode":"325217", "destination-pincode":pin,
    weight:String(grams), length, width, height,
  });
  const result = z.object({
    success:z.literal(true), currency:z.literal("INR"), product_code:z.literal("PARCEL"),
    source_pincode:z.literal("325217").optional(), destination_pincode:z.literal(pin).optional(),
    weight:z.literal(grams), total_amount:z.number().positive(),
  }).parse(await postalRequest("/parcel-tariff/calculate?" + query));
  return Math.round(result.total_amount * 100);
}

// Only test articles. A UAT scan must never change a real booking.
export async function sandboxTracking(article: string) {
  if (!/^[A-Z]{2}\d{9}IN$/.test(article)) throw new PostalError("Invalid test article number.");
  const result = z.object({ success:z.literal(true), data:z.record(z.string(),z.unknown()) })
    .parse(await postalRequest("/tracking/" + article));
  const status = result.data.current_status ?? result.data.status;
  return typeof status === "string" ? status.slice(0,120) : null;
}
