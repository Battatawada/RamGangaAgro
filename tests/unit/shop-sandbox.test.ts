import { beforeEach, expect, it, vi } from "vitest";
import { shopTest } from "@/server/actions/shop";
import { PgDialect } from "drizzle-orm/pg-core";

const { execute, check, adminActor } = vi.hoisted(() => ({ execute:vi.fn(), check:vi.fn(), adminActor:vi.fn() }));
vi.mock("@/server/admin-access", () => ({adminActor}));
const { startTest, findTest, resumeTest } = vi.hoisted(() => ({
  startTest: vi.fn(), findTest: vi.fn(), resumeTest: vi.fn(),
}));
vi.mock("@/server/payments/test-orders", () => ({ startTest, findTest, resumeTest }));
vi.mock("@/server/db", () => ({ getDb: () => ({ transaction: (fn: (tx: object) => unknown) => fn({execute}) }) }));
vi.mock("@/server/rate-limit", () => ({ getRateLimiter: () => ({check}) }));
vi.mock("@/server/actions/request-context", () => ({ getClientIp: async () => "127.0.0.1" }));
vi.mock("@/server/farm-content", () => ({contentEnabled: () => true}));
vi.mock("@/server/payments/payu-test", () => ({hasPayuTest: () => true}));

const input = { key:crypto.randomUUID(), language:"hi", pin:"302001", grams:"1000", packs:"7", revision:2,
  crop:"raktshali-rice", website:"", consent:"on", name:"Test Buyer", email:"Buyer@example.org",
  phone:"9123412345", address:"Test address Jaipur" };
const pack = { price_paise:30000, review_postage:true, freight_paise:null };
const checkout = "https://dashboard-staging.payu.in/invoice/test";
beforeEach(() => {
  execute.mockReset();
  check.mockReset().mockResolvedValue(true);
  startTest.mockReset().mockResolvedValue(checkout);
  findTest.mockReset();
  resumeTest.mockReset();
});

it("requires admin access before a sandbox order can reach the database or PayU", async () => {
  adminActor.mockRejectedValueOnce(new Error("Not authorized"));
  await expect(shopTest(input)).rejects.toThrow("Not authorized");
  expect(execute).not.toHaveBeenCalled();
  expect(startTest).not.toHaveBeenCalled();
});

it("uses server pricing and records delivery only against a sandbox order", async () => {
  execute.mockResolvedValueOnce([pack]).mockResolvedValueOnce([{id:input.key}]);
  expect(await shopTest(input)).toEqual({path:checkout});
  expect(startTest).toHaveBeenCalledWith(input.key, 0);
  expect(execute).toHaveBeenCalledTimes(2);
  const query = new PgDialect().sqlToQuery(execute.mock.calls[1][0]);
  expect(query.sql).toContain("insert into payment_tests");
  expect(query.sql).not.toMatch(/harvest_bookings|mail_queue/);
  expect(query.params.slice(0,8)).toEqual([input.key,input.crop,"hi",1000,20000,7,56000,"buyer@example.org"]);
  expect(JSON.parse(query.params[8] as string)).toEqual({
    name:input.name,address:input.address,phone:input.phone,pin:input.pin,
  });
});

it("checks the bajra stock and saves a separate seven-kilo invoice at the bajra price", async () => {
  execute.mockResolvedValueOnce([{...pack,price_paise:7000}]).mockResolvedValueOnce([{id:input.key}]);
  expect(await shopTest({...input,crop:"bajra"})).toEqual({path:checkout});
  const dialect = new PgDialect();
  expect(dialect.sqlToQuery(execute.mock.calls[0][0]).params[0]).toBe("bajra");
  const invoice = dialect.sqlToQuery(execute.mock.calls[1][0]);
  expect(invoice.params.slice(0,7)).toEqual([input.key,"bajra","hi",1000,7000,7,56000]);
});

it("goes straight to the hosted test for the exact displayed single-pack total", async () => {
  execute.mockResolvedValueOnce([pack]).mockResolvedValueOnce([{id:input.key}]);
  expect(await shopTest({...input,packs:"1"})).toEqual({path:checkout});
  const query = new PgDialect().sqlToQuery(execute.mock.calls[1][0]);
  expect(query.params.slice(0,7)).toEqual([input.key,input.crop,"hi",1000,30000,1,13900]);
});

it("resumes an existing invoice and returns to its receipt on an uncertain result", async () => {
  startTest.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("timeout"));
  findTest.mockResolvedValueOnce({id:input.key});
  resumeTest.mockReturnValueOnce(checkout);
  for (const path of [checkout, "/hi/payment-test/"+input.key]) {
    execute.mockResolvedValueOnce([pack]).mockResolvedValueOnce([]).mockResolvedValueOnce([{id:input.key}]);
    expect(await shopTest(input)).toEqual({path});
  }
  expect(startTest.mock.calls).toEqual([[input.key,0],[input.key,0]]);
});

it("will not accept supplied amounts, invalid packs, incomplete details or missing consent", async () => {
  for (const extra of [{price:1},{recipient:"user@example.com"},{packs:"21"},{packs:"0"},{grams:"750"},
    {email:"invalid"},{address:""},{phone:"000"},{name:""},{consent:""},{website:"spam"},{pin:undefined}])
    expect(await shopTest({...input,...extra})).toEqual({error:"invalid"});
  expect(execute).not.toHaveBeenCalled();
});

it("rejects an unknown PIN, stale inventory or a throttled test", async () => {
  execute.mockResolvedValueOnce([pack]).mockResolvedValueOnce([]);
  expect(await shopTest({...input,pin:"100000"})).toEqual({error:"pin"});
  expect(await shopTest(input)).toEqual({error:"closed"});
  check.mockResolvedValueOnce(false);
  expect(await shopTest(input)).toEqual({error:"busy"});
  expect(execute).toHaveBeenCalledTimes(2);
});
