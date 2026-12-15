import { z } from "zod";
import {
  publicContact,
  trustDetails,
  socialProfiles,
} from "@/content/contact-config";

export const sections = {
  business: {
    legalName: "Registered name",
    entity: "Business type",
    postalAddress: "Postal address with PIN",
    phone: "Public phone",
    dispatchPin: "Wholesale dispatch PIN code",
    email: "Public email",
    privacyEmail: "Privacy and grievance email",
    responseTime: "Typical reply time",
    gstin: "GSTIN",
    fssai: "FSSAI number",
    instagram: "Instagram URL",
    facebook: "Facebook URL",
    youtube: "YouTube URL",
  },
  farm: {
    founded: "Year established",
    founders: "Founders",
    story: "Our story",
    motivation: "Why we farm naturally",
    size: "Land area with unit",
    methods: "Farming practices",
    visits: "Visitor arrangements",
    wheat: "Wheat variety",
    wheatSeason: "Wheat harvest season",
    riceSeason: "Rice harvest season",
    others: "Other crops",
    riceStatus: "Current rice update",
    wheatStatus: "Current wheat update",
  },
  policy: {
    minimum: "Minimum wholesale enquiry in kg",
    gst: "GSTIN requirement",
    retention: "Enquiry retention policy",
    privacy: "Privacy notice",
    terms: "Website terms",
  },
  pricing: {
    loose: "Loose rice reference (₹ per kg)",
    packed: "Estimated packed rice (₹ per kg)",
  },
  operators: {
    adminName: "Primary administrator",
    adminEmail: "Administrator email",
    team: "Other operators",
    inboxOwner: "Enquiry handler",
    privacyOwner: "Privacy request handler",
  },
};
export type Section = keyof typeof sections;
export const sectionKey = z.enum(["business", "farm", "policy", "operators", "pricing"]);
export const slots = {
  farm: "Farm landscape",
  rice: "Rice",
  wheat: "Wheat",
  harvest: "Harvest",
  team: "Farm team",
  entrance: "Farm entrance",
  light: "Low sunlight",
  path: "Green corridor",
  rows: "Field rows",
  garden: "Farm garden",
  grain: "Second grain view",
  calves: "Calves",
  cows: "Gir herd",
  fodder: "Feeding trough",
};
export const photoSlot = z.enum(Object.keys(slots) as (keyof typeof slots)[]);
export const longFields = new Set([
  "story",
  "motivation",
  "methods",
  "visits",
  "retention",
  "privacy",
  "terms",
  "team",
  "others",
]);
export const defaults: Record<Section, Record<string, string>> = {
  business: { ...publicContact, ...trustDetails, ...socialProfiles },
  farm: {},
  policy: { minimum: "25", gst: "required" },
  operators: {},
  pricing: {},
};

export function parseSettings(section: Section, form: FormData) {
  const fields: Record<string, string> = {};
  for (const name of Object.keys(sections[section])) {
    let rule: z.ZodType<string> = z
      .string()
      .trim()
      .max(longFields.has(name) ? 20000 : 300);
    if (name.toLowerCase().endsWith("email"))
      rule = z.union([z.email().max(254), z.literal("")]);
    if (name in socialProfiles)
      rule = z.union([z.url({ protocol: /^https$/ }).max(500), z.literal("")]);
    if (section === "pricing") rule = z.string().regex(/^(?:[1-9]\d{0,5}(?:\.\d{1,2})?)?$/);
    if (name === "dispatchPin") rule = z.string().regex(/^(?:[1-9]\d{5})?$/);
    if (name === "phone") rule = z.string().regex(/^[+0-9() -]{6,28}$|^$/);
    if (name === "minimum") rule = z.string().regex(/^[1-9]\d{0,5}$/);
    if (name === "gst") rule = z.enum(["required", "optional"]);
    const value = form.get(name);
    const parsed = rule.safeParse(
      typeof value === "string" ? value.trim() : null,
    );
    if (!parsed.success) return { error: name } as const;
    fields[name] = parsed.data;
  }
  return { fields } as const;
}

export const postSchema = z.object({
  title: z.string().trim().min(1).max(160),
  slug: z
    .string()
    .trim()
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  excerpt: z.string().trim().min(1).max(500),
  body: z.string().trim().min(1).max(50000),
  byline: z.string().trim().min(1).max(100),
  published_on: z.iso.date(),
  crop: z.enum(["", "raktshali-rice", "wheat"]),
  state: z.enum(["draft", "published"]),
});
