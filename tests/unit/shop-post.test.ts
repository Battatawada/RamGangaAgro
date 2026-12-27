import { afterEach, expect, it, vi } from "vitest";
import { articleNumber } from "@/content/shipment";
import { sandboxBulk, sandboxOffices, parcelQuote, sandboxPostage, sandboxTracking, sandboxPackRate, postalIssue } from "@/server/postal";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  ["325217", 5600, 7000], ["302001", 10700, 13900], ["324001", 10700, 13900],
  ["380001", 12600, 16800], ["110001", 13400, 20100], ["560001", 13400, 20100],
])("calculates GST-inclusive postage to %s with one packing allowance", (pin, half, full) => {
  expect(parcelQuote(pin, 500)).toBe(half);
  expect(parcelQuote(pin, 1000)).toBe(full);
});

it("refuses invalid shipments and unknown PINs", () => {
  for (const pin of ["123", "000000", "888888", "11000a"]) expect(parcelQuote(pin, 500)).toBeNull();
  expect(parcelQuote("325217", 0)).toBeNull();
  expect(parcelQuote("325217", 20001)).toBeNull();
  expect(parcelQuote("302001", 6500)).toBe(50000);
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

it("renews an expired sandbox token once and uses the larger parcel dimensions", async () => {
  vi.stubEnv("INDIA_POST_TEST_USERNAME", "expired");
  vi.stubEnv("INDIA_POST_TEST_PASSWORD", "dummy");
  const login = (access_token: string) => Response.json({ success:true, data:{ access_token, expires_in:900 } });
  const send = vi.fn()
    .mockResolvedValueOnce(login("old"))
    .mockResolvedValueOnce(new Response("", {status:401}))
    .mockResolvedValueOnce(login("new"))
    .mockResolvedValueOnce(Response.json({success:true,weight:1100,currency:"INR",product_code:"PARCEL",total_amount:138.06}))
    .mockResolvedValueOnce(new Response("sensitive error", {status:404}));
  vi.stubGlobal("fetch",send);
  expect(await sandboxPackRate("302001",1000)).toBe(13806);
  expect(send.mock.calls[3][0]).toContain("length=24&width=17&height=6");
  expect(send.mock.calls[3][1].headers.Authorization).toBe("Bearer new");
  expect(await sandboxTracking("RM019388105IN").catch(postalIssue)).toBe("No sandbox tracking record for this article.");
  expect(postalIssue(new Error("secret"))).not.toContain("secret");
});

it("keeps only matching test article events, PIN offices and merchandise rates",async ()=>{
  vi.stubEnv("INDIA_POST_TEST_USERNAME","office-test");
  vi.stubEnv("INDIA_POST_TEST_PASSWORD","dummy");
  const article="RM019388105IN";
  const scan={article_number:article,events:[{event_date:"12 May",office_name:"Jaipur",event_description:"Arrived",recipient:"Private"}]};
  const send=vi.fn();
  for (const payload of [
    {data:{access_token:"dummy",expires_in:500}},
    {data:[{pincode:302001,officename:"Jaipur GPO"},{pincode:110001,officename:"Delhi"}]},
    {data:scan},
    {data:[scan,{article_number:"AA123456789IN",status:"Unrelated"}]},
    {product_code:"SP",weight:600,currency:"INR",final_amount:120,is_document:false},
    {product_code:"SP",weight:600,currency:"INR",final_amount:50,is_document:true},
  ]) send.mockResolvedValueOnce(Response.json({success:true,...payload}));
  vi.stubGlobal("fetch",send);
  expect(await sandboxOffices("302001")).toBe("Jaipur GPO");
  expect(await sandboxTracking(article)).toBe("12 May · Jaipur · Arrived");
  expect(await sandboxBulk([article,"EB126023474IN"])).toBe(article+"\n12 May · Jaipur · Arrived\n\nEB126023474IN\nNo matching sandbox scans.");
  expect(send.mock.calls[3][1].method).toBe("POST");
  expect(await sandboxPackRate("302001",500,true)).toBe(12000);
  expect(send.mock.calls[4][0]).toContain("/speed-post/tariffs?product-code=SP");
  await expect(sandboxPackRate("302001",500,true)).rejects.toThrow("Document");
  await expect(sandboxBulk([article,"../../"])).rejects.toThrow();
  await expect(sandboxOffices("bad")).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(6);
});
