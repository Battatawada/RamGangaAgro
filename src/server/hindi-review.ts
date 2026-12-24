import { randomUUID } from "node:crypto";
import { sections } from "./farm-fields";

export type Fields = Record<string, string>;
export type Review = {
  version: string;
  phase: "pending" | "failed" | "review" | "approved";
  source: Fields;
  draft: Fields;
  approved?: Fields;
};

export const reviewLabels: Record<string, Fields> = {
  post: { title: "Title", excerpt: "Excerpt", body: "Article", byline: "Byline" },
  photo: { description: "Photo description" },
  farm: sections.farm,
  business: {
    legalName: sections.business.legalName, entity: sections.business.entity,
    postalAddress: sections.business.postalAddress, responseTime: sections.business.responseTime,
  },
  policy: { privacy: sections.policy.privacy, terms: sections.policy.terms, retention: sections.policy.retention },
};

export function translationSource(group: string, input: Fields) {
  const source: Fields = {};
  for (const key of Object.keys(reviewLabels[group] ?? {})) {
    const value = input[key]?.trim();
    // Numbers, identifiers, contact channels and operational settings are shared.
    if (value && !(key === "founded" && /^\d{4}$/.test(value))) source[key] = value;
  }
  return source;
}

export function prepareReview(group: string, input: Fields, previous: Review | null): Review | null {
  const source = translationSource(group, input);
  const entries = Object.entries(source);
  if (!previous && !entries.length) return null;
  if (previous && Object.keys(previous.source).length === entries.length &&
    entries.every(([key, text]) => previous.source[key] === text)) return null;
  const draft: Fields = {};
  for (const [key, text] of entries) {
    if (previous?.source[key] === text && previous.draft[key]) draft[key] = previous.draft[key];
    else if (text === "Ram Ganga Naturals") draft[key] = "राम गंगा नैचुरल्स";
    else if (!/[a-z]/i.test(text)) draft[key] = text;
  }
  return {
    version: randomUUID(), phase: entries.some(([k]) => !draft[k]) ? "pending" : "review",
    source, draft, approved: previous?.approved,
  };
}

export class ReviewError extends Error {}

export function revise(review: Review, form: FormData, intent: string): Review {
  if (review.version !== form.get("version"))
    throw new ReviewError("This translation changed. Reload before reviewing it.");
  if (intent === "retry" && (review.phase === "pending" || review.phase === "failed")) {
    const draft = { ...review.draft };
    // Retry can also submit corrections made alongside the missing fields.
    for (const key of Object.keys(review.source)) {
      const value = form.get("hi-" + key);
      if (typeof value !== "string") continue;
      if (value.length > 160000) throw new ReviewError("Shorten the Hindi text before retrying.");
      draft[key] = value.trim();
    }
    return { ...review, draft, phase: "pending", version: randomUUID() };
  }
  const publish = intent === "approve";
  if (!publish && intent !== "draft") throw new ReviewError("Choose a review action.");
  const draft: Fields = {};
  for (const key of Object.keys(review.source)) {
    const value = form.get("hi-" + key);
    if (typeof value !== "string" || value.length > 160000 || (publish && !value.trim()))
      throw new ReviewError("Complete each Hindi field before approval.");
    draft[key] = value.trim();
  }
  if (publish && form.get("confirmHindi") !== "on") throw new ReviewError("Confirm that you reviewed the Hindi text.");
  return { ...review, version: randomUUID(), draft,
    phase: publish ? "approved" : "review", approved: publish ? draft : review.approved };
}
