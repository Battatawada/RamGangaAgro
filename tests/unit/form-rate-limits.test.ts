import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeStore } from "../helpers/fake-store";
import { operationLimits } from "@/server/rate-limit-policy";

const store = createFakeStore();

vi.mock("@/server/db/repositories", () => ({
  insertContactMessage: (input: { name: string; email: string; message: string }) =>
    store.insertContactMessage(input),
  subscribeEmail: (input: { email: string; source: string; tokenHash: string }) =>
    store.subscribeEmail(input),
  unsubscribeEmail: (email: string) => store.unsubscribeEmail(email),
}));

vi.mock("@/server/mail", () => ({
  sendTransactionalEmail: async () => ({ sent: false, reason: "not_configured" }),
  contactAutoReplyCopy: () => ({ subject: "Receipt", text: "Received" }),
}));

const { submitWholesale } = await import("@/server/actions/core/wholesale");
const { submitContact } = await import("@/server/actions/core/contact");
const { submitNewsletter } = await import("@/server/actions/core/newsletter");
const { submitUnsubscribe } = await import("@/server/actions/core/unsubscribe");
const { createMemoryLimiter, setRateLimiterForTests } = await import(
  "@/server/rate-limit"
);

const contact = {
  name: "A Reader",
  email: "reader@example.com",
  message: "I would like to hear about the harvest when there is one.",
  company: "",
};

const newsletter = {
  email: "reader@example.com",
  consent: "on",
  source: "homepage",
  company: "",
};

describe("independent form allowances", () => {
  beforeEach(() => {
    store.reset();
    setRateLimiterForTests(createMemoryLimiter());
  });

  it("stores a wholesale enquiry only at the form minimum, even without email service", async () => {
    const context = { ip: "198.51.100.28" };
    const enquiry = {
      name: "Reader", email: "reader@example.com", phone: "0000000000",
      company: "Example", destination: "Baran", product: "raktshali-rice",
      gstin: "08ABCDE1234F1Z1", website: "",
    };
    expect((await submitWholesale({ ...enquiry, quantityKg: "24" }, context)).ok).toBe(false);
    expect((await submitWholesale({ ...enquiry, quantityKg: "25" }, context)).ok).toBe(true);
    expect((await submitWholesale({ ...enquiry, quantityKg: "25", product: "wheat" }, { ip: "198.51.100.29" })).ok).toBe(false);
    expect(store.contactMessages).toHaveLength(1);
    expect(store.contactMessages[0].message).toContain("[Wholesale enquiry]");
  });

  it("still accepts a newsletter and an unsubscribe after the contact allowance is used", async () => {
    const ip = "198.51.100.20";
    for (let attempt = 1; attempt <= operationLimits.contact.perIp; attempt += 1) {
      const result = await submitContact(
        { ...contact, email: `reader${attempt}@example.com` },
        { ip },
      );
      expect(result.ok).toBe(true);
    }

    const blocked = await submitContact(
      { ...contact, email: "blocked@example.com" },
      { ip },
    );
    expect(blocked.ok).toBe(false);

    const subscribed = await submitNewsletter(
      { ...newsletter, email: "follow@example.com" },
      { ip },
    );
    expect(subscribed.ok).toBe(true);

    const removed = await submitUnsubscribe(
      { email: "follow@example.com" },
      { ip },
    );
    expect(removed.ok).toBe(true);
    expect(store.subscribers.get("follow@example.com")?.unsubscribedAt).toBeInstanceOf(
      Date,
    );
  });

  it("stops contact writes for every address once the global allowance is used", async () => {
    const allowance = operationLimits.contact.global;
    for (let attempt = 1; attempt <= allowance; attempt += 1) {
      const result = await submitContact(
        { ...contact, email: `reader${attempt}@example.com` },
        { ip: `198.51.100.${attempt}` },
      );
      expect(result.ok).toBe(true);
    }

    const blocked = await submitContact(
      { ...contact, email: "one-more@example.com" },
      { ip: "203.0.113.50" },
    );
    expect(blocked.ok).toBe(false);
    expect(store.contactMessages).toHaveLength(allowance);
  });
});
