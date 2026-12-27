import { z } from "zod";
import { nextStages, stages, type Stage } from "@/content/bookings";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const website = z.literal("");
export const findBooking = z.strictObject({
  reference: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9A-F]{16}$/),
  email,
  website,
});
export const newBooking = z.strictObject({
  key: z.uuid(),
  crop: z.literal("raktshali-rice", {error: "Only Raktshali rice is currently available."}),
  grams: z.enum(["500", "1000"]).transform(Number),
  packs: z
    .string()
    .regex(/^(?:[1-9]|1[0-9]|20)$/)
    .transform(Number),
  revision: z.number().int().positive(),
  address: z.string().trim().min(8).max(320),
  name: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[^\r\n]+$/),
  email,
  phone: z
    .string()
    .max(20)
    .transform((s) => s.replace(/[ -]/g, ""))
    .pipe(z.string().regex(/^(?:(?:\+91)?[6-9]\d{9})$/)),
  pin: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/),
  language: z.enum(["hi", "en"]),
  consent: z.literal("on"),
  website,
});
const amount = z
  .string()
  .trim()
  .regex(/^(?:\d{1,6}(?:\.\d{1,2})?)?$/)
  .transform((v) => (v === "" ? null : Math.round(Number(v) * 100)));
export const stockGrams = z.string().trim()
  .regex(/^\d{1,6}(?:\.[05]0*)?$/)
  .transform((kg) => Number(kg) * 1000);
export const packUpdate = z
  .object({
    grams: z.enum(["500", "1000"]).transform(Number),
    price: amount,
    freight: amount,
    reviewPostage: z.literal("on").optional(),
  })
  .refine((d) => d.price !== 0 && (!d.reviewPostage || d.freight === null));
export const bookingUpdate = z.object({
  status: z.enum(Object.keys(stages) as [Stage, ...Stage[]]),
  note: z.string().trim().max(1500),
  tracking: z.string().trim().max(120),
  agreed: z.literal("on").optional(),
  postage: amount.optional(),
});
export function updateProblem(previous: Stage, data: z.infer<typeof bookingUpdate>) {
  if (previous !== data.status && !nextStages[previous].includes(data.status))
    return "Reload and select the next booking stage.";
  if (data.status === "confirmed" && previous === "requested" && !data.agreed)
    return "Check delivery and confirm the customer’s agreement first.";
}
