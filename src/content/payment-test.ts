export const paymentStates = {
  ready: ["Payment requested", "भुगतान का अनुरोध"],
  pending: ["Payment pending", "भुगतान की पुष्टि बाकी है"],
  failed: ["Payment failed", "भुगतान नहीं हुआ"],
  completed: ["Test payment successful", "परीक्षण सफल रहा"],
} as const;

export type TestState = keyof typeof paymentStates;
export const testProviders = { simulator: "Simulator", phonepe: "PhonePe", payu: "PayU" } as const;
export type TestMode = keyof typeof testProviders;
export const testTotal = (row: { price: number; packs: number; freight: number }) =>
  row.price * row.packs + row.freight;
export const testRef = (id: string) => "TEST-" + id.slice(0, 8).toUpperCase();
export const testPath = (id: string, hi: boolean) => (hi ? "/hi" : "") + "/payment-test/" + id;
