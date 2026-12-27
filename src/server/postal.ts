import "server-only";
import { z } from "zod";
import { retailRegion } from "@/content/postal-region";
import { retailPostage } from "@/content/bookings";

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

async function postalRequest(path: string, body?: {bulk:string[]}, retry = true): Promise<unknown> {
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
  const res = await fetch(endpoint + path, {
    ...init, headers: { Authorization: "Bearer " + token.value, ...(body && {"Content-Type":"application/json"}) },
    ...(body && {method:"POST", body:JSON.stringify(body)}),
  });
  if (res.status === 401) {
    token = undefined;
    if (retry) return postalRequest(path, body, false);
  }
  if (res.status === 403) throw new PostalError("India Post denied sandbox access. Check the subscription and server IP.");
  if (res.status === 404) throw new PostalError(path.startsWith("/pincode-search?") ? "No sandbox office found." : path.startsWith("/tracking/")
    ? "No sandbox tracking record for this article."
    : "India Post has no sandbox service for this route.");
  if (!res.ok) throw new PostalError("India Post sandbox request failed (HTTP " + res.status + ").");
  return res.json() as Promise<unknown>;
}

export function sandboxPackRate(pin: string, grams: 500 | 1000, speed = false) {
  // Provisional single-pack outer dimensions in cm. No guessed dimensions for combined packs.
  return sandboxPostage(pin, grams + 100, grams === 500 ? [20, 15, 5] : [24, 17, 6], speed);
}

export async function sandboxPostage(pin: string, grams: number, dimensions: [number, number, number], speed = false) {
  if (!/^[1-8]\d{5}$/.test(pin)) throw new PostalError("Enter a six-digit destination PIN.");
  const [length,width,height] = dimensions.map(String);
  const product = speed ? "SP" : "PARCEL";
  const query = new URLSearchParams({
    "product-code":product, "source-pincode":"325217", "destination-pincode":pin,
    weight:String(grams), length, width, height,
  });
  const route = speed ? "/speed-post/tariffs?" : "/parcel-tariff/calculate?";
  const result = z.object({
    success:z.literal(true), currency:z.literal("INR"), product_code:z.literal(product),
    source_pincode:z.literal("325217").optional(), destination_pincode:z.literal(pin).optional(),
    weight:z.literal(grams), total_amount:z.number().positive().optional(),
    final_amount:z.number().positive().optional(), is_document:z.boolean().optional(), distance_km:z.number().nonnegative().optional(),
  }).parse(await postalRequest(route + query));
  if (result.is_document) throw new PostalError("Document rate excluded for rice.");
  const amount = z.number().positive().parse(speed ? result.final_amount : result.total_amount);
  return Math.round(amount * 100);
}

// Only test articles. A UAT scan must never change a real booking.
export async function sandboxTracking(article: string) {
  if (!/^[A-Z]{2}\d{9}IN$/.test(article)) throw new PostalError("Invalid test article number.");
  const result = z.object({ success:z.literal(true), data:z.record(z.string(),z.unknown()) })
    .parse(await postalRequest("/tracking/" + article));
  return scanText(result.data, article);
}

// The portal describes the timeline but leaves the objects untyped. Only expose
// scan fields to staff, never raw responses, recipient details or proof of delivery.
type RecordData = Record<string, unknown>;
const records = z.array(z.record(z.string(), z.unknown()));
function field(row: RecordData, ...keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim().replace(/\s+/g," ").slice(0,120);
  }
}
function barcode(row: RecordData) {
  return field(row,"article_number","articleNumber","tracking_number","trackingNumber","barcode")?.toUpperCase();
}
function scanText(row: RecordData, article: string) {
  if (barcode(row) && barcode(row) !== article) throw new PostalError("Mismatched sandbox article.");
  const summary = field(row,"current_status","status");
  const events = records.parse(row.events ?? row.tracking_events ?? row.history ?? row.tracking_details ?? []);
  const scans = events.slice(-30).filter(event => !barcode(event) || barcode(event) === article).map(event => {
    const status = field(event,"event_description","event","status","description");
    const office = field(event,"office_name","office","location","event_office");
    const time = field(event,"timestamp","event_datetime","event_date_time") ??
      [field(event,"event_date","date"),field(event,"event_time","time")].filter(Boolean).join(" ");
    return status && [time,office,status].filter(Boolean).join(" · ");
  });
  return [summary,...scans].filter(Boolean).join("\n") || null;
}

export async function sandboxBulk(articles: string[]) {
  const unique = [...new Set(articles)];
  if (unique.length < 2 || unique.length > 10 || unique.some(a=>!/^[A-Z]{2}\d{9}IN$/.test(a)))
    throw new PostalError("Enter 2 to 10 different India Post test numbers.");
  const {data} = z.object({success:z.literal(true),data:records})
    .parse(await postalRequest("/tracking/bulk",{bulk:unique}));
  return unique.map(article => {
    const row = data.find(item=>barcode(item) === article);
    return article + "\n" + ((row && scanText(row, article)) || "No matching sandbox scans.");
  }).join("\n\n");
}

export async function sandboxOffices(pin: string) {
  if (!/^[1-8]\d{5}$/.test(pin)) throw new PostalError("Enter a six-digit destination PIN.");
  const {data} = z.object({success:z.literal(true),data:records})
    .parse(await postalRequest("/pincode-search?pincode="+pin+"&limit=50&office-type=post"));
  const offices = data.filter(row=>String(row.pincode ?? row.pin_code ?? pin) === pin).map(row=>{
    const name = field(row,"office_name","officename","officeName");
    return name && [name,field(row,"district","district_name"),field(row,"state","state_name","statename")].filter(Boolean).join(", ");
  });
  return [...new Set(offices.filter(Boolean))].join("\n") || "No matching sandbox offices.";
}
