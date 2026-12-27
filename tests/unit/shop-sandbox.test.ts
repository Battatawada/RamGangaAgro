import { beforeEach, expect, it, vi } from "vitest";
import { shopTest } from "@/server/actions/shop";
import { PgDialect } from "drizzle-orm/pg-core";

const { execute, check } = vi.hoisted(() => ({ execute:vi.fn(), check:vi.fn() }));
vi.mock("@/server/db", () => ({ getDb: () => ({ transaction: (fn: (tx: object) => unknown) => fn({execute}) }) }));
vi.mock("@/server/rate-limit", () => ({ getRateLimiter: () => ({check}) }));
vi.mock("@/server/actions/request-context", () => ({ getClientIp: async () => "127.0.0.1" }));
vi.mock("@/server/farm-content", () => ({contentEnabled: () => true}));
vi.mock("@/server/payments/payu-test", () => ({hasPayuTest: () => true}));

const input = { key:crypto.randomUUID(), language:"hi", pin:"302001", grams:1000, packs:7, revision:2 };
const pack = { price_paise:30000, review_postage:true, freight_paise:null };
beforeEach(() => {
  execute.mockReset();
  check.mockReset().mockResolvedValue(true);
});

it("uses server pricing and creates only an anonymous PayU test", async () => {
  execute.mockResolvedValueOnce([pack]).mockResolvedValueOnce([{id:input.key}]);
  expect(await shopTest(input)).toEqual({path:"/hi/payment-test/"+input.key});
  expect(execute).toHaveBeenCalledTimes(2);
  const query = new PgDialect().sqlToQuery(execute.mock.calls[1][0]);
  expect(query.sql).toContain("insert into payment_tests");
  expect(query.sql).not.toMatch(/recipient|harvest_bookings|mail_queue/);
  expect(query.params).toEqual([input.key,"hi",1000,20000,7,474*118]);
});

it("will not accept supplied amounts, emails or invalid packs", async () => {
  for (const extra of [{price:1},{recipient:"user@example.com"},{packs:21},{packs:0},{grams:750}])
    expect(await shopTest({...input,...extra})).toEqual({error:"invalid"});
  expect(execute).not.toHaveBeenCalled();
});

it("rejects a missing PIN, stale inventory or a throttled test", async () => {
  execute.mockResolvedValueOnce([pack]).mockResolvedValueOnce([]);
  expect(await shopTest({...input,pin:undefined})).toEqual({error:"pin"});
  expect(await shopTest(input)).toEqual({error:"closed"});
  check.mockResolvedValueOnce(false);
  expect(await shopTest(input)).toEqual({error:"busy"});
  expect(execute).toHaveBeenCalledTimes(2);
});
