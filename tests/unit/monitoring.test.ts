import type { Event } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import { analyticsIgnorePages, isPrivateRoute } from "@/lib/private-routes";
import { monitoringPrivacy, sanitizeEvent } from "@/lib/monitoring";
import { clerkDirectives } from "@/server/security-headers";

describe("deployed checkout privacy", () => {
  it("passes framing, base URL and plugin restrictions to Clerk", () => {
    expect(clerkDirectives).toMatchObject({
      "frame-ancestors": ["'none'"], "base-uri": ["'self'"], "object-src": ["'none'"],
    });
  });

  it.each(["/admin/payments", "/hi/account", "/payment-test/test-id", "/hi/payment-test/test-id", "/unsubscribe", "/sign-in", "/hi/checkout"])(
    "keeps %s out of analytics after navigation", path => {
      expect(isPrivateRoute(path)).toBe(true);
      expect(analyticsIgnorePages.split(",").some(rule => path.startsWith(rule.slice(0,-1)))).toBe(true);
    },
  );

  it("retains public page paths without contact data, query strings or breadcrumbs", () => {
    const event: Event = {
      request: { url:"https://rgagro.me/hi/book?pin=302001", method:"POST", headers:{ cookie:"secret" }, data:"private" },
      user: { email:"test@example.com" }, extra: { input:"test" }, breadcrumbs:[{ message:"private" }],
    };
    expect(isPrivateRoute("/hi/book")).toBe(false);
    expect(sanitizeEvent(event)).toEqual({ request:{ method:"POST", url:"/hi/book" } });
  });

  it("runs the transaction filter before sending spans even when no request URL is present", () => {
    expect(monitoringPrivacy.traceLifecycle).toBe("static");
    expect(monitoringPrivacy.beforeSendTransaction({ transaction: "GET /hi/account/orders/123" })).toBeNull();
    expect(monitoringPrivacy.beforeSendTransaction({ transaction: "/book" })).toEqual({ transaction:"/book" });
  });

  it("removes private request details and drops private traces", () => {
    const event = (): Event => ({
      request: { url:"https://rgagro.me/api/payu/test/private-id" },
      transaction: "/api/payu/test/private-id",
      exception:{ values:[{ type:"Error", value:"private-id" }] },
    });
    expect(JSON.stringify(sanitizeEvent(event()))).not.toContain("private-id");
    expect(monitoringPrivacy.beforeSendTransaction(event())).toBeNull();
  });
});
