import { createHash, randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";
import { loadEnvFile } from "../../scripts/load-env-file";
import { assertDevelopmentDatabase } from "../../scripts/development-branch";
import { getDb, closeDbForTests } from "@/server/db";
import { administerTest, findTest, finishTest, startTest } from "@/server/payments/test-orders";
import { flushTestMail } from "@/server/payments/test-mail";
import { paymentStep } from "@/app/payment-test/actions";
import { POST } from "@/app/api/phonepe/uat/route";
import { testTotal } from "@/content/payment-test";

const send = vi.hoisted(() => vi.fn().mockResolvedValue(true));
vi.mock("@/server/booking-mail", () => ({ submit: send }));
vi.mock("@/server/actions/request-context", () => ({ getClientIp: async () => "127.0.0.1" }));
vi.mock("@/server/rate-limit", () => ({ getRateLimiter: () => ({ check: async () => true }) }));
vi.mock("next/server", () => ({ after: vi.fn() }));

const buyer = "test@example.org";
const ids: string[] = [];
beforeAll(() => {
  const url = loadEnvFile(".env.local").DATABASE_URL!;
  assertDevelopmentDatabase(url, "rga_app");
  vi.stubEnv("DATABASE_URL", url);
  vi.stubEnv("WHOLESALE_ALERT_EMAILS", buyer + ",a@example.org,b@example.org,c@example.org");
  vi.stubEnv("PHONEPE_UAT_CLIENT_ID", "");
});
afterAll(async () => {
  try {
    for (const id of ids) await getDb().execute(sql`delete from payment_tests where id=${id}`);
  } finally {
    await closeDbForTests();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});

async function create(mode = "simulator", recipient = buyer) {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    id: randomUUID(),
    mode,
    recipient,
    grams: "500",
    packs: "2",
    language: "hi",
    freight: "138.06",
    price: "1",
  }))
    form.set(key, value);
  const id = await getDb().transaction((tx) => administerTest(tx, form, "payment-test"));
  ids.push(id);
  return id;
}

it("rejects an outside email and missing PhonePe credentials before creating an order", async () => {
  await expect(create("simulator", "other@example.org")).rejects.toThrow("team inbox");
  await expect(create("phonepe")).rejects.toThrow("credentials");
});

it("runs a test invoice through failure and retry without touching bookings, inventory or live payment APIs", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  const snapshot = async () =>
    getDb().execute(sql`select stock_grams, (select count(*) from harvest_bookings) as bookings
    from booking_availability where crop='raktshali-rice'`);
  const before = await snapshot();
  const id = await create();
  const row = (await findTest(id))!;
  expect(row.price).toBeGreaterThan(100);
  expect(testTotal(row)).toBe(2 * row.price + 13806);
  send.mockResolvedValueOnce(false);
  expect(await flushTestMail(id)).toBe(false);
  expect(send).toHaveBeenCalledTimes(5);
  expect(await flushTestMail(id)).toBe(true);
  expect(send).toHaveBeenCalledTimes(6);
  expect(send.mock.calls[0][1].subject).toContain("भुगतान");
  expect(send.mock.calls[0][1].html).toContain("/hi/payment-test/" + id);
  expect(send.mock.calls[1][1].html).toContain("/admin/payments");
  await Promise.all([startTest(id, 0), startTest(id, 0)]);
  const pending = (await findTest(id))!;
  expect(pending).toMatchObject({ state: "pending", attempt: 1 });
  await paymentStep(id, 1, "failed");
  expect((await findTest(id))!.state).toBe("failed");
  await paymentStep(id, 1, "begin");
  await finishTest(pending, "completed");
  expect((await findTest(id))!).toMatchObject({ state: "pending", attempt: 2 });
  await paymentStep(id, 2, "completed");
  await paymentStep(id, 2, "failed");
  await paymentStep(id, 2, "begin");
  expect((await findTest(id))!).toMatchObject({ state: "completed", attempt: 2, mail_queue: [] });
  expect(send).toHaveBeenCalledTimes(26);
  expect(fetcher).not.toHaveBeenCalled();
  expect(await snapshot()).toEqual(before);
  const form = new FormData();
  form.set("id", id);
  form.set("confirm", "on");
  await getDb().transaction((tx) => administerTest(tx, form, "delete-payment-test"));
  expect(await findTest(id)).toBeUndefined();
});

it("uses the V2 sandbox only and verifies a signed notification against the provider order", async () => {
  vi.stubEnv("PHONEPE_UAT_CLIENT_ID", "dummy-id");
  vi.stubEnv("PHONEPE_UAT_CLIENT_VERSION", "1");
  vi.stubEnv("PHONEPE_UAT_CLIENT_SECRET", "dummy-secret");
  vi.stubEnv("PHONEPE_UAT_WEBHOOK_USERNAME", "dummy");
  vi.stubEnv("PHONEPE_UAT_WEBHOOK_PASSWORD", "testing");
  const id = await create("phonepe", "");
  const amount = testTotal((await findTest(id))!);
  let reported = amount + 1;
  const fetcher = vi.fn(async (url: string, init: RequestInit) => {
    expect(url.startsWith("https://api-preprod.phonepe.com/apis/pg-sandbox/")).toBe(true);
    expect(init.redirect).toBe("error");
    if (url.endsWith("/oauth/token")) return Response.json({ access_token: "dummy" });
    expect(init.headers).toMatchObject({ Authorization: "O-Bearer dummy" });
    if (url.endsWith("/pay")) {
      const body = JSON.parse(String(init.body));
      expect(body.amount).toBe(amount);
      expect(body.paymentFlow.merchantUrls.redirectUrl).toContain("/hi/payment-test/" + id);
      return Response.json({
        orderId: "uat-order",
        state: "PENDING",
        expireAt: Date.now() + 1200000,
        redirectUrl: "https://mercury-uat.phonepe.com/transact/uat_v2?token=dummy",
      });
    }
    expect(url).toContain("/status?details=false");
    return Response.json({ state: "COMPLETED", orderId: "uat-order", amount: reported });
  });
  vi.stubGlobal("fetch", fetcher);
  expect((await paymentStep(id, 0, "begin")).url).toContain("mercury-uat");
  const pending = (await findTest(id))!;
  expect(await paymentStep(id, 1, "completed")).toMatchObject({ error: true });
  const notify = (authorization: string) =>
    POST(
      new Request("https://rgagro.me/api/phonepe/uat", {
        method: "POST",
        headers: { authorization },
        body: JSON.stringify({
          event: "checkout.order.completed",
          payload: { merchantOrderId: pending.merchant_order },
        }),
      }),
    );
  const auth = createHash("sha256").update("dummy:testing").digest("hex");
  expect((await notify("bad")).status).toBe(401);
  expect((await notify(auth)).status).toBe(503);
  expect((await findTest(id))!.state).toBe("pending");
  reported = amount;
  expect((await notify(auth)).status).toBe(200);
  expect((await notify(auth)).status).toBe(200);
  expect((await findTest(id))!).toMatchObject({
    state: "completed",
    checkout_url: null,
    mail_queue: [],
  });
  expect(fetcher).toHaveBeenCalledTimes(6);
});
