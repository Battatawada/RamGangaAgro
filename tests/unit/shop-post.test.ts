import { afterEach, expect, it, vi } from "vitest";
import { articleNumber } from "@/content/shipment";
import { parcelQuote, sandboxPostage, sandboxTracking } from "@/server/postal";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  ["325217", 5664, 7080], ["302001", 10738, 13806], ["324001", 10738, 13806],
  ["380001", 12508, 16756], ["110001", 13452, 20178], ["560001", 13452, 20178],
])("calculates GST-inclusive postage to %s with one packing allowance", (pin, half, full) => {
  expect(parcelQuote(pin, 500)).toBe(half);
  expect(parcelQuote(pin, 1000)).toBe(full);
});

it("refuses invalid shipments and unknown PINs", () => {
  for (const pin of ["123", "000000", "888888", "11000a"]) expect(parcelQuote(pin, 500)).toBeNull();
  expect(parcelQuote("325217", 0)).toBeNull();
  expect(parcelQuote("325217", 20001)).toBeNull();
  expect(parcelQuote("302001", 6500)).toBe(424 * 118);
});

it("recognises only a complete India Post article number in a dispatch note", () => {
  expect(articleNumber("Parcel cp 123456789 in.")).toBe("CP123456789IN");
  expect(articleNumber("CP1234567890IN")).toBeUndefined();
  expect(articleNumber("123456789")).toBeUndefined();
});

it("uses the test API only, checks the destination and reads tracking separately", async () => {
  vi.stubEnv("INDIA_POST_TEST_USERNAME", "demo");
  vi.stubEnv("INDIA_POST_TEST_PASSWORD", "test");
  const tariff = { success: true, currency:"INR", product_code:"PARCEL", weight:600, total_amount:107.38 };
  const send = vi.fn()
    .mockResolvedValueOnce(Response.json({ success:true, data:{ access_token:"dummy", expires_in:3600 } }))
    .mockResolvedValueOnce(Response.json({ ...tariff, destination_pincode:"302001" }))
    .mockResolvedValueOnce(Response.json({ ...tariff, destination_pincode:"110001" }))
    .mockResolvedValueOnce(Response.json({ success:true, data:{ current_status:"In transit" } }));
  vi.stubGlobal("fetch",send);
  expect(await sandboxPostage("302001",600,[20,15,5])).toBe(10738);
  await expect(sandboxPostage("302001",600,[20,15,5])).rejects.toThrow();
  expect(await sandboxTracking("CP123456789IN")).toBe("In transit");
  await expect(sandboxTracking("../")).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(4);
  for (const [url] of send.mock.calls) expect(new URL(url).origin).toBe("https://test.cept.gov.in");
  expect(send.mock.calls[1][0]).toContain("source-pincode=325217");
});
