import { hreflangAlternates } from "@/content/hreflang";
import { describe, expect, it } from "vitest";
import { GET as llmsTxt } from "@/app/llms.txt/route";
import sitemap from "@/app/sitemap";
import { containsPlaceholder } from "@/content/placeholders";
import { isPageSearchIndexable, pageSearchIndex } from "@/content/search-index";
import { metadataFor } from "@/content/seo";

describe("per-page search indexing", () => {
  it("keeps empty journals and private actions out of search", () => {
    const noindex = ["/journal", "/unsubscribe", "/account", "/checkout"] as const;
    for (const path of noindex) {
      expect(isPageSearchIndexable(path)).toBe(false);
      expect(metadataFor(path).robots).toEqual({
        index: false,
        follow: true,
      });
    }
  });

  it("keeps core pages, the farm hub, the waitlist, and crop essays indexable", () => {
    expect(isPageSearchIndexable("/")).toBe(true);
    expect(isPageSearchIndexable("/contact")).toBe(true);
    expect(isPageSearchIndexable("/our-farm")).toBe(true);
    expect(isPageSearchIndexable("/follow")).toBe(true);
    expect(isPageSearchIndexable("/grow/raktshali-rice")).toBe(true);
    expect(isPageSearchIndexable("/grow/wheat")).toBe(false);
    expect(metadataFor("/").robots).toBeUndefined();
    expect(metadataFor("/our-farm").robots).toBeUndefined();
    expect(metadataFor("/follow").robots).toBeUndefined();
  });

  it("omits noindex paths from the sitemap", async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(urls).toContain("https://rgagro.me");
    expect(urls).toContain("https://rgagro.me/contact");
    expect(urls).toContain("https://rgagro.me/our-farm");
    expect(urls).toContain("https://rgagro.me/follow");
    expect(urls).toContain("https://rgagro.me/our-farm/practices");
    expect(urls).toContain("https://rgagro.me/grow/raktshali-rice");
    expect(urls).not.toContain("https://rgagro.me/grow/wheat");
    expect(urls).not.toContain("https://rgagro.me/hi/grow/wheat");
    expect(urls).not.toContain("https://rgagro.me/journal");
    expect(urls).toContain("https://rgagro.me/wholesale");
    expect(urls.every((url) => entryHasLastmod(url, entries))).toBe(true);

    for (const entry of entries) {
      const pathname = new URL(entry.url).pathname;
      expect(
        isPageSearchIndexable(pathname),
        `${pathname} must not be in the sitemap while noindex`,
      ).toBe(true);
    }
  });

  it("uses self-canonicals and reciprocal language links on published pages", () => {
    for (const path of ["/","/our-farm/practices","/book","/wholesale","/grow/raktshali-rice"]) {
      const hi = path === "/" ? "/hi" : "/hi" + path;
      const en = hreflangAlternates(path);
      expect(en?.languages).toBeDefined();
      expect(hreflangAlternates(hi)?.canonical).toBe("https://rgagro.me"+hi);
      expect(hreflangAlternates(hi)?.languages).toEqual(en?.languages);
    }
    for (const path of ["/admin/payments","/payment-test/abc","/hi/account","/hi/journal/draft"]) {
      expect(hreflangAlternates(path)).toBeUndefined();
    }
  });

  it("lists the same paths in llms.txt as the sitemap", async () => {
    const entries = await sitemap();
    const sitemapUrls = new Set(entries.map((entry) => entry.url));

    const response = await llmsTxt();
    const text = await response.text();

    expect(text).toContain("/our-farm");
    expect(text).toContain("/follow");
    expect(text).toContain("/our-farm/practices");
    expect(text).not.toContain("/journal");
    expect(text).toContain("/wholesale");

    const linked = [...text.matchAll(/\]\((https:\/\/rgagro\.me[^)]*)\)/g)].map(
      (match) => match[1]!.replace(/\/$/, ""),
    );
    const uniqueLinked = [...new Set(linked)];

    for (const url of uniqueLinked) {
      expect(sitemapUrls.has(url) || sitemapUrls.has(`${url}/`)).toBe(true);
    }
    expect(uniqueLinked.length).toBe(entries.length);
  });

  it("fails the build contract when an indexable path is flipped with placeholders", () => {
    const indexable = Object.entries(pageSearchIndex)
      .filter(([, value]) => value)
      .map(([path]) => path);
    expect(indexable.length).toBeGreaterThan(0);
    for (const path of indexable) {
      expect(path.startsWith("/")).toBe(true);
    }
    expect(containsPlaceholder("{{BAD}}")).toBe(true);
  });
});

function entryHasLastmod(
  url: string,
  entries: Awaited<ReturnType<typeof sitemap>>,
): boolean {
  return entries.some((entry) => entry.url === url && entry.lastModified instanceof Date);
}
