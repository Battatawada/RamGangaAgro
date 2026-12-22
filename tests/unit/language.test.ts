import { describe, expect, it } from "vitest";
import { alternatePage, hindiNav, hindiPages } from "@/content/language";
import { footerLegalNav, primaryNav } from "@/content/site";

describe("public languages", () => {
  it("switches in both directions on every public page and journal article", () => {
    for (const path of [...hindiPages.keys(), "/journal/gir-herd"]) {
      const translated = alternatePage(path);
      expect(translated).toBe(path === "/" ? "/hi" : "/hi" + path);
      expect(alternatePage(translated!)).toBe(path);
    }
  });
  it("keeps the menus in Hindi and excludes disabled routes", () => {
    const items = [...primaryNav, ...footerLegalNav];
    expect(hindiNav(items).map(link => link.href))
      .toEqual(items.filter(item => !item.flag).map(item => "/hi" + item.href));
    for (const href of ["/admin", "/shop", "/cart", "/checkout", "/history"]) {
      expect(alternatePage(href)).toBeNull();
    }
  });
});
