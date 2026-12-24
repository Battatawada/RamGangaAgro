export const grains = {
  "raktshali-rice": ["Raktshali rice", "रक्तशाली चावल"],
  wheat: ["Wheat", "गेहूँ"],
} as const;
export type Grain = keyof typeof grains;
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

export type Pack = {
  crop: Grain;
  grams: number;
  price_paise: number | null;
  freight_paise: number | null;
  stock: number;
  revision: number;
};
export function weight(grams: number, hi = false) {
  return grams === 500 ? (hi ? "500 ग्राम" : "500 g") : hi ? "1 किलो" : "1 kg";
}
export function ready(p: Pack) {
  return p.price_paise !== null && p.freight_paise !== null && p.stock > 0;
}
