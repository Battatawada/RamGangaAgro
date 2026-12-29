export const grains = {
  "raktshali-rice": ["Raktshali rice", "रक्तशाली चावल"],
  bajra: ["Whole bajra", "साबुत बाजरा"],
  wheat: ["Wheat", "गेहूँ"],
} as const;
export type Grain = keyof typeof grains;
export const shopGrains = ["raktshali-rice", "bajra"] as const satisfies readonly Grain[];
export type ShopGrain = (typeof shopGrains)[number];
export function shopGrain(value?: string): ShopGrain {
  return shopGrains.find(slug => slug === value) ?? shopGrains[0];
}
export const stages = {
  requested: ["Request received", "अनुरोध मिला"],
  confirmed: ["Booking confirmed", "बुकिंग पक्की हो गई"],
  packed: ["Packed", "अनाज पैक हो गया"],
  dispatched: ["Dispatched", "अनाज भेज दिया"],
  delivered: ["Delivered", "अनाज पहुँच गया"],
  cancelled: ["Cancelled", "बुकिंग रद्द हो गई"],
} as const;
export type Stage = keyof typeof stages;
export const nextStages: Record<Stage, Stage[]> = {
  requested: ["confirmed", "cancelled"],
  confirmed: ["packed", "cancelled"],
  packed: ["dispatched", "cancelled"],
  dispatched: ["delivered"],
  delivered: [],
  cancelled: [],
};
export type Receipt = {
  reference: string;
  payu_invoice?: string | null;
  crop: Grain;
  grams: number;
  packs: number;
  status: Stage;
  price_paise: number | null;
  freight_paise: number | null;
  tracking: string;
};
export function rupees(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 ? 2 : 0,
  }).format(paise / 100);
}
export function bookingTotal(row: Receipt) {
  if (row.price_paise === null || row.freight_paise === null) return null;
  return row.price_paise * row.packs + row.freight_paise;
}

// The bulk rate applies to the entire net grain weight. Postage is separate.
export const bulkThresholdGrams = 6000;
export const bulkRicePaise = 20000;
export const paddyPaise = 15000;
export function packPrice(crop: Grain, grams: number, packs: number, basePaise: number) {
  if (crop !== "raktshali-rice" || grams * packs <= bulkThresholdGrams) return basePaise;
  return Math.min(basePaise, bulkRicePaise * grams / 1000);
}


// India Post's retail calculator rounds each 9% component to rupees before adding them.
// Verified for 600 g and 1,100 g from 325217 to 325217, 302001, 380001 and 110001.
export function retailPostage(chargeableGrams: number) {
  return parcelRates(chargeableGrams).map(rate => (rate + 2 * Math.round(rate * 9 / 100)) * 100);
}

export const parcelRegions = [
  ["Local", "स्थानीय"],
  ["Within Rajasthan", "राजस्थान में"],
  ["Zone / metro", "ज़ोन या मेट्रो"],
  ["Other states", "अन्य राज्य"],
];
export type Pack = {
  crop: Grain;
  review_postage?: boolean;
  grams: number;
  price_paise: number | null;
  freight_paise: number | null;
  stock: number;
  revision: number;
};
export function weight(grams: number, hi = false) {
  return grams === 500 ? (hi ? "500 ग्राम" : "500 g") : grams / 1000 + (hi ? " किलो" : " kg");
}
export function ready(p: Pack) {
  return p.price_paise !== null && (p.freight_paise !== null || p.review_postage === true) && p.stock > 0;
}

// India Post Parcel (Retail), effective 1 August 2026. Rupees before GST.
// https://www.indiapost.gov.in/mail%26Parcel/mailproducts/domesticservices/indiapostparcel
// Columns are local, within state, zone/metro, other states.
const rates = [
  [500, 28, 65, 70, 72],
  [1000, 48, 91, 106, 114],
  [1500, 60, 117, 142, 171],
  [2000, 87, 160, 198, 239],
  [3000, 116, 219, 277, 337],
  [4000, 145, 268, 344, 420],
  [5000, 174, 324, 420, 515],
];

export function parcelRates(billableGrams: number) {
  const slab = rates.find(([limit]) => billableGrams <= limit);
  const extra = Math.max(0, Math.ceil((billableGrams - 5000) / 1000));
  const [, local, state, zone, other] = slab ?? rates[rates.length - 1];
  return [local + extra * 30, state + extra * 50, zone + extra * 70, other + extra * 90];
}
