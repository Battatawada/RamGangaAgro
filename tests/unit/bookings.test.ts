import { expect, it } from "vitest";
import { newBooking, findBooking, updateProblem, packUpdate, stockGrams } from "@/server/booking-rules";
import { packPrice, bookingTotal, ready, parcelRates, retailPostage, type Pack } from "@/content/bookings";
import { wholesaleRecipients } from "@/server/actions/core/wholesale";

it("applies the rice rate to every pack only above 6 kg, excluding packaging", () => {
  expect(packPrice("raktshali-rice", 500, 12, 15000)).toBe(15000);
  expect(packPrice("raktshali-rice", 500, 13, 15000) * 13).toBe(130000);
  expect(packPrice("raktshali-rice", 1000, 6, 30000)).toBe(30000);
  expect(packPrice("raktshali-rice", 1000, 7, 30000) * 7).toBe(140000);
  expect(packPrice("bajra", 1000, 7, 30000)).toBe(30000);
  expect(packPrice("wheat", 1000, 7, 30000)).toBe(30000);
  expect(packPrice("raktshali-rice", 500, 20, 9900)).toBe(9900);
});

it("rounds the two tax components individually before converting to paise", () => {
  expect(retailPostage(501)).toEqual([5600,10700,12600,13400]);
  expect(retailPostage(1000)).toEqual(retailPostage(550));
  expect(retailPostage(1001)).toEqual([7000,13900,16800,20100]);
  expect(retailPostage(5001)[1]).toBe(44200);
});
const pack: Pack = {
  crop: "raktshali-rice",
  grams: 500,
  price_paise: 25000,
  freight_paise: null,
  stock: 0,
  revision: 1,
};
it("keeps rates visible without accepting requests until stock and delivery are set", () => {
  expect(ready({ ...pack, stock: 3 })).toBe(false);
  expect(ready({ ...pack, freight_paise: 0 })).toBe(false);
  expect(ready({ ...pack, freight_paise: 0, stock: 1 })).toBe(true);
  expect(
    bookingTotal({
      ...pack,
      reference: "abc",
      packs: 3,
      freight_paise: 4500,
      status: "requested",
      tracking: "",
    }),
  ).toBe(79500);
  expect(
    packUpdate.parse({ grams: "500", price: "250", freight: "" }).freight,
  ).toBeNull();
});
it("tracks one crop balance as whole grams, in half-kilo increments", () => {
  expect(stockGrams.parse("100")).toBe(100000);
  expect(stockGrams.parse("50")).toBe(50000);
  expect(stockGrams.parse("49.50")).toBe(49500);
  expect(stockGrams.parse("0")).toBe(0);
  for (const value of ["", "-1", "1.25", "1e4", "1000000"])
    expect(stockGrams.safeParse(value).success).toBe(false);
});
it("validates household input independently of client pricing", () => {
  const data = {
    key: crypto.randomUUID(),
    crop: "raktshali-rice",
    grams: "500",
    packs: "2",
    revision: 1,
    name: "Example",
    phone: "9876543210",
    email: "EXAMPLE@example.com",
    pin: "325217",
    address: "Example place, Rajasthan",
    website: "",
    language: "hi",
    consent: "on",
  };
  expect(newBooking.parse({...data, crop: "bajra"}).crop).toBe("bajra");
  expect(newBooking.parse(data).packs).toBe(2);
  expect(newBooking.safeParse({ ...data, crop: "wheat" }).success).toBe(false);
  for (const override of [
    { price: 2 },
    { packs: "0" },
    { packs: "21" },
    { grams: "50" },
    { website: "bot" },
    { consent: "" },
    { pin: "001100" },
    { phone: "" },
  ])
    expect(newBooking.safeParse({ ...data, ...override }).success).toBe(false);
  expect(findBooking.safeParse({ reference: "0000000000000000", website: "" }).success).toBe(false);
});
it("requires explicit acceptance, prevents skips and blocks reopening a closed booking", () => {
  const details = { note: "", tracking: "" };
  expect(updateProblem("requested", { ...details, status: "confirmed" })).toBeTruthy();
  expect(
    updateProblem("requested", { ...details, status: "confirmed", agreed: "on" }),
  ).toBeUndefined();
  expect(updateProblem("confirmed", { ...details, status: "delivered" })).toBeTruthy();
  expect(
    updateProblem("cancelled", { ...details, status: "confirmed", agreed: "on" }),
  ).toBeTruthy();
});
it("only accepts valid, distinct internal alert addresses", () => {
  expect(
    wholesaleRecipients("TEAM@example.com, team@example.com, invalid, buyer@example.org"),
  ).toEqual(["team@example.com", "buyer@example.org"]);
});

it("requires explicit deferred postage, stock and a price", () => {
  const reviewed = { ...pack, review_postage: true, stock: 1 };
  expect(ready(reviewed)).toBe(true);
  expect(ready({ ...reviewed, stock: 0 })).toBe(false);
  expect(ready({ ...reviewed, price_paise: null })).toBe(false);
  expect(bookingTotal({ ...reviewed, packs: 2, reference: "test", status: "requested", tracking: "" })).toBeNull();
  expect(packUpdate.safeParse({grams:"500",price:"250",freight:"0",reviewPostage:"on"}).success).toBe(false);
});
it("selects India Post retail bands by packed weight and rounds additional kilos up", () => {
  expect(parcelRates(500)).toEqual([28, 65, 70, 72]);
  expect(parcelRates(501)).toEqual([48, 91, 106, 114]);
  expect(parcelRates(1000)).toEqual([48, 91, 106, 114]);
  expect(parcelRates(1500)).toEqual([60, 117, 142, 171]);
  expect(parcelRates(5000)).toEqual([174, 324, 420, 515]);
  expect(parcelRates(5001)).toEqual([204, 374, 490, 605]);
  expect(parcelRates(20500)).toEqual([654, 1124, 1540, 1955]);
});
