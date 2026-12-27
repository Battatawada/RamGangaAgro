import { afterEach, expect, it, vi } from "vitest";
import { bookingMessage } from "@/server/booking-message";
import { flushBookingMail, sendStage } from "@/server/booking-mail";
import { stages, type Stage } from "@/content/bookings";

const { relay, sendMail } = vi.hoisted(() => {
  const sendMail = vi.fn().mockResolvedValue({ accepted: ["recipient"] });
  return { relay: vi.fn(() => ({ sendMail })), sendMail };
});
vi.mock("nodemailer", () => ({ createTransport: relay }));
const execute = vi.hoisted(() => vi.fn());
vi.mock("@/server/db", () => ({ getDb: () => ({ execute }) }));

const row = {
  reference: "DEADBEEF01234567", crop: "raktshali-rice", grams: 500, packs: 2,
  email: "buyer@example.org", test_name: false, language: "hi", mail_sent: {},
  status: "requested", price_paise: 25000, freight_paise: null, tracking: "<b>tracking</b>",
} as const;

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it.each(["en","hi"])("links directly to official tracking only for dispatched customer mail (%s)", language => {
  const booking = { ...row, language, status: "dispatched" as const, tracking: "India Post · rm 019388105 in" };
  const customer = bookingMessage(booking, false);
  const url = "https://www.indiapost.gov.in/#home-banner";
  expect(customer.html).toContain('href="' + url + '"');
  expect(customer.text).toContain(url);
  expect(customer.text).toContain("RM019388105IN");
  expect(customer.html).toContain(language === "hi" ? "कैप्चा" : "CAPTCHA");
  expect(bookingMessage(booking, true).text).not.toContain(url);
  expect(bookingMessage({ ...booking, status:"packed" }, false).html).not.toContain(url);
  expect(bookingMessage({ ...booking, tracking:"Different courier" }, false).html).not.toContain(url);
});

it("drains a delayed receipt before a later update and skips already accepted mail", async () => {
  vi.stubEnv("BOOKING_SMTP_KEY", "mock");
  vi.stubEnv("BOOKING_SMTP_LOGIN", "test@example.org");
  vi.stubEnv("WHOLESALE_ALERT_EMAILS", "team@example.org");
  execute.mockResolvedValueOnce([{ ...row, mail_sent: { customer: true } }])
    .mockResolvedValueOnce([{ mail_pending: true }])
    .mockResolvedValueOnce([{ ...row, status: "confirmed" }])
    .mockResolvedValueOnce([{ mail_pending: false }]);
  expect((await flushBookingMail({ id: "test", revision: 2 })).complete).toBe(true);
  expect(sendMail.mock.calls.map(([m]) => m.to.address)).toEqual([
    "team@example.org", "buyer@example.org", "team@example.org",
  ]);
  expect(sendMail.mock.calls[0][0].subject).toContain(stages.requested[0]);
  expect(sendMail.mock.calls[1][0].subject).toContain(stages.confirmed[1]);
});

it("leaves an already claimed or finished queue alone", async () => {
  vi.stubEnv("BOOKING_SMTP_KEY", "mock");
  execute.mockResolvedValueOnce([]);
  await flushBookingMail({ id: "test", revision: 2 });
  expect(execute).toHaveBeenCalledTimes(1);
  expect(sendMail).not.toHaveBeenCalled();
});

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
  expect(body.sender).toEqual({name:"Ram Ganga Naturals",email:"orders@rgagro.me"});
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
