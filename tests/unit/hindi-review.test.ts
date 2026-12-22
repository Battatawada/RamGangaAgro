import { expect, it } from "vitest";
import { prepareReview, revise, translationSource, type Review } from "@/server/hindi-review";

const live: Review = {
  version: "1", phase: "approved", source: { story: "Our farm", methods: "Natural farming" },
  draft: { story: "हमारा खेत", methods: "प्राकृतिक खेती" },
  approved: { story: "हमारा खेत", methods: "प्राकृतिक खेती" },
};

it("translates only editorial text, leaving operational settings and private records alone", () => {
  const values = { legalName: "Farm", email: "example@example.org", dispatchPin: "325217", adminName: "Private", packed: "400", gst: "required" };
  expect(translationSource("business", values)).toEqual({ legalName: "Farm" });
  for (const key of ["policy", "enquiry", "pricing", "operators", "subscriber"]) {
    expect(prepareReview(key, values, null)).toBeNull();
  }
  expect(prepareReview("farm", { ...live.source, founded: "2021" }, live)).toBeNull();
});

it("retains human edits across unrelated changes and holds deletions for review", () => {
  const job = prepareReview("farm", { ...live.source, story: "A new chapter" }, live)!;
  expect(job.phase).toBe("pending");
  expect(job.draft).toEqual({ methods: "प्राकृतिक खेती" });
  expect(job.approved).toEqual(live.approved);
  const removed = prepareReview("farm", {}, live)!;
  expect(removed.phase).toBe("review");
  expect(removed.approved).toEqual(live.approved);
  const form = new FormData();
  form.set("version", removed.version);
  form.set("confirmHindi", "on");
  expect(revise(removed, form, "approve").approved).toEqual({});
});

it("blocks stale, partial and unconfirmed approvals and never publishes a saved draft", () => {
  const form = new FormData();
  form.set("version", live.version);
  form.set("hi-story", "हमारी कहानी");
  expect(() => revise(live, form, "approve")).toThrow(/Complete/);
  form.set("hi-methods", "खेती");
  const next = revise(live, form, "draft");
  expect(next.approved).toEqual(live.approved);
  expect(() => revise(next, form, "approve")).toThrow(/changed/);
  form.set("version", next.version);
  expect(() => revise(next, form, "approve")).toThrow(/Confirm/);
  form.set("confirmHindi", "on");
  expect(revise(next, form, "approve").approved).toEqual({ story: "हमारी कहानी", methods: "खेती" });
});
