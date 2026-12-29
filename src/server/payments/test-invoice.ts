import { shopGrains } from "@/content/bookings";
import { z } from "zod";
import { testTotal } from "@/content/payment-test";

const invoice = z.object({
  crop: z.enum(shopGrains).default("raktshali-rice"),
  grams: z.union([z.literal(500), z.literal(1000)]),
  packs: z.int().min(1).max(20),
  price: z.int().positive(),
  freight: z.int().nonnegative(),
});

export type TestInvoice = z.input<typeof invoice>;

export function testInvoice(input: TestInvoice) {
  const row = invoice.parse(input);
  return { ...row, paise: z.int().positive().parse(testTotal(row)) };
}
