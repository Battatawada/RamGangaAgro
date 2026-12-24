import { afterEach, expect, it, vi } from "vitest";
import { bookingMessage } from "@/server/booking-message";
import { sendStage } from "@/server/booking-mail";
import { stages, type Stage } from "@/content/bookings";

const { relay, sendMail } = vi.hoisted(() => {
  const sendMail = vi.fn().mockResolvedValue({ accepted: ["recipient"] });
  return { relay: vi.fn(() => ({ sendMail })), sendMail };
});
vi.mock("nodemailer", () => ({ createTransport: relay }));

const row = {
  reference: "DEADBEEF01234567", crop: "raktshali-rice", grams: 500, packs: 2,
  email: "buyer@example.org", test_name: false, language: "hi", mail_sent: {},
  status: "requested", price_paise: 25000, freight_paise: null, tracking: "<b>tracking</b>",
} as const;

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it("localises every stage and keeps tracking and contact details out of team mail", () => {
  for (const status of Object.keys(stages) as Stage[]) {
    const booking = { ...row, status, freight_paise: status === "requested" ? null : 5500 };
    const customer = bookingMessage(booking, false);
    const team = bookingMessage(booking, true);
    expect(customer.subject).toContain(stages[status][1]);
    expect(customer.html).toContain("/hi/book?track=1");
    expect(team.subject).toContain(stages[status][0]);
    expect(team.html).toContain("/admin/bookings?ref=" + row.reference);
    expect(team.text).not.toContain(row.email);
    expect(team.html).not.toContain("tracking&lt;");
    expect(customer.html).not.toContain("<b>tracking");
    expect(customer.html.includes("&lt;b&gt;")).toBe(["dispatched", "delivered"].includes(status));
    expect(customer.text.includes("₹555")).toBe(!["requested","cancelled"].includes(status));
    expect(customer.html).toContain("https://rgagro.me/rg-logo.png");
  }
  expect(bookingMessage({ ...row, language: "en" }, false).text).toContain("Postage to be confirmed");
});

it("isolates recipients, uses the branded alias and retries only a failed team address", async () => {
  vi.stubEnv("BOOKING_SMTP_KEY", "");
  vi.stubEnv("BOOKING_SMTP_LOGIN", "");
  vi.stubEnv("BOOKING_BREVO_API_KEY", "unit-only");
  vi.stubEnv("WHOLESALE_ALERT_EMAILS", "a@example.org,b@example.org,A@example.org,c@example.org,d@example.org");
  const mock = vi.fn().mockResolvedValue({ ok: true }).mockResolvedValueOnce({ok:true}).mockResolvedValueOnce({ok:false, status:503});
  vi.stubGlobal("fetch", mock);
  const first = await sendStage(row);
  expect(first.customer).toBe(true);
  expect(first.complete).toBe(false);
  expect(mock).toHaveBeenCalledTimes(5);
  const retry = await sendStage({ ...row, mail_sent: first.accepted });
  expect(retry.complete).toBe(true);
  expect(mock).toHaveBeenCalledTimes(6);
  const body = JSON.parse(mock.mock.calls[5][1].body);
  expect(body.to).toEqual([{email:"a@example.org"}]);
  expect(body.sender).toEqual({name:"Ram Ganga Naturals",email:"wholesale@rgagro.me"});
  expect(body.replyTo).toEqual(body.sender);
  expect(body.htmlContent).toContain("tel:+919602286531");
  expect(body.textContent).toContain("https://rgagro.me");
});

it("uses TLS and never repeats an uncertain SMTP delivery through HTTP", async () => {
  vi.stubEnv("BOOKING_SMTP_KEY", "mock");
  vi.stubEnv("BOOKING_SMTP_LOGIN", "test@example.org");
  vi.stubEnv("WHOLESALE_ALERT_EMAILS", "team@example.org");
  const http = vi.fn();
  vi.stubGlobal("fetch", http);
  sendMail.mockRejectedValueOnce(new Error("timeout"));
  const result = await sendStage(row);
  expect(result.complete).toBe(false);
  expect(sendMail).toHaveBeenCalledTimes(2);
  expect(relay).toHaveBeenCalledWith(expect.objectContaining({
    host: "smtp-relay.brevo.com", port: 587, requireTLS: true,
  }));
  const retry = await sendStage({ ...row, mail_sent: result.accepted });
  expect(retry.complete).toBe(true);
  expect(sendMail).toHaveBeenCalledTimes(3);
  expect(http).not.toHaveBeenCalled();
});
