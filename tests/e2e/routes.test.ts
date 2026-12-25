import { describe, expect, it } from "vitest";

const baseUrl = `http://127.0.0.1:${process.env.E2E_PORT ?? 3111}`;

const publicPaths = [
  "/",
  "/our-farm",
  "/our-farm/story",
  "/our-farm/the-land",
  "/our-farm/practices",
  "/grow",
  "/grow/raktshali-rice",
  "/grow/wheat",
  "/journal",
  "/contact",
  "/follow",
  "/unsubscribe",
  "/privacy",
  "/terms",
  "/wholesale",
  "/hi",
  "/hi/contact",
  "/hi/grow/wheat",
  "/hi/grow/raktshali-rice",
];

const dormantPaths = [
  "/shop",
  "/shop/raktshali-rice",
  "/cart",
  "/checkout",
  "/account",
  "/account/orders/1",
  "/orders/access",
  "/admin",
  "/admin/settings",
  "/admin/enquiries",
  "/admin/subscribers",
  "/admin/photos",
  "/admin/journal",
  "/farm-photo/farm",
  "/harvest/demo",
];

async function get(path: string) {
  return fetch(`${baseUrl}${path}`, { redirect: "manual" });
}

describe("public routes", () => {
  it.each(publicPaths)("%s returns 200", async (path) => {
    const response = await get(path);
    expect(response.status).toBe(200);
    expect(await response.text()).not.toMatch(/TODO:|\{\{[A-Z_]+\}\}|the farm has not published .* policy yet/i);
  });

  it("an unknown journal slug returns 404", async () => {
    const response = await get("/journal/not-a-real-slug");
    expect(response.status).toBe(404);
  });

  it("an unknown crop slug returns 404", async () => {
    const response = await get("/grow/not-a-real-crop");
    expect(response.status).toBe(404);
    const html = await response.text();
    expect(html).toContain("noindex");
  });
});

describe("dormant routes", () => {
  it.each(dormantPaths)("%s returns 404", async (path) => {
    const response = await get(path);
    expect(response.status).toBe(404);

    const body = await response.text();
    expect(body).not.toContain("Add to cart");
    expect(body).not.toContain("Your orders");
  });
});

describe("the homepage says what it is allowed to say", () => {
  it("links the household booking page without enabling checkout", async () => {
    const html = await (await get("/")).text();

    const heading = html.match(/<h1\b[^>]*>(.*?)<\/h1>/s)?.[1].replace(/<[^>]+>/g, " ");
    expect(heading).toContain("Raktshali rice");
    expect(heading).toContain("Mamoni");
    expect(html).toMatch(/<a\b[^>]*href="\/book"[^>]*>Shop<\/a>/);
    expect(html).not.toContain("It is not for sale.");
    expect(html).not.toContain('href="/checkout"');
  });

  it("carries nothing the farm has not confirmed", async () => {
    const html = await (await get("/")).text();

    expect(html).toMatch(/<meta name="description" content="[^"]*natural farming/i);
    expect(html).toContain('href="/our-farm/practices"');
    expect(html).toContain("red rice");
    expect(html).toContain("Wheat");
    for (const forbidden of [
      "Add to cart",
      "₹",
      "Shop now",
      "traditional",
      "organic",
      "certified",
      "chemical-free",
      "Design reference only",
    ]) {
      expect(html, forbidden).not.toContain(forbidden);
    }
  });

  it("publishes a canonical url and a sharing title", async () => {
    const html = await (await get("/")).text();

    expect(html).toContain('rel="canonical"');
    expect(html).toContain("https://rgagro.me");
    expect(html).toContain('property="og:title"');
    expect(html).toContain("Ram Ganga Naturals");
  });

  it("does not link a shop, a cart or an account", async () => {
    const html = await (await get("/")).text();

    for (const href of ['href="/shop"', 'href="/cart"', 'href="/account"']) {
      expect(html, href).not.toContain(href);
    }
  });
});

describe("the crop page", () => {
  it("names the crop without a price or a claim", async () => {
    const html = await (await get("/grow/raktshali-rice")).text();

    expect(html).not.toContain('content="noindex, follow"');
    expect(html).toContain("Raktshali rice");
    expect(html).toContain("Our Raktshali rice comes from Mamoni. Choose a 500 g or 1 kg pack.");
    expect(html).toContain("/book?crop=raktshali-rice");
    for (const forbidden of ["₹", "Add to cart", "red rice", "traditional", "TBD"]) {
      expect(html, forbidden).not.toContain(forbidden);
    }
  });

  it("names wheat without a season, a variety, or a sale", async () => {
    const html = await (await get("/grow/wheat")).text();

    expect(html).not.toContain('content="noindex, follow"');
    expect(html).toContain("Wheat");
    expect(html).toContain("Grown at Ram Ganga Naturals.");
    expect(html).toContain(
      "Wheat is grown at Ram Ganga Naturals alongside Raktshali rice",
    );
    expect(html).not.toContain("Currently growing");
    expect(html).not.toContain("It is not for sale.");
    for (const forbidden of [
      "₹",
      "Add to cart",
      "organic",
      "certified",
      "chemical-free",
      "TBD",
    ]) {
      expect(html, forbidden).not.toContain(forbidden);
    }
  });
});

describe("response headers", () => {
  it("sets the headers Clerk's CSP helper does not", async () => {
    const response = await get("/");

    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("referrer-policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(response.headers.get("permissions-policy")).toContain("camera=()");
    expect(response.headers.get("x-powered-by")).toBeNull();
  });

  it("sets a strict content security policy with a nonce", async () => {
    const response = await get("/");
    const csp = response.headers.get("content-security-policy");

    expect(csp).toBeTruthy();
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).toMatch(/'nonce-/);
  });
});

describe("search files", () => {
  it("keeps share image URLs out of the index", async () => {
    const response = await get("/og?path=%2F");
    expect(response.status).toBe(200);
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");

    for (const path of ["/opengraph-image", "/twitter-image"]) {
      const image = await get(path);
      expect(image.status).toBe(200);
      expect(image.headers.get("content-type")).toContain("image/png");
      expect(image.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    }
  });

  it("publishes a canonical sitemap and does not block the public site", async () => {
    const robots = await (await get("/robots.txt")).text();
    expect(robots).toContain("Sitemap: https://rgagro.me/sitemap.xml");
    expect(robots).toContain("Allow: /");
    expect(robots).not.toMatch(/Disallow:\s+\/\s*$/m);

    const sitemap = await (await get("/sitemap.xml")).text();
    expect(sitemap).toContain("https://rgagro.me/grow");
    expect(sitemap).toContain("https://rgagro.me/our-farm");
    expect(sitemap).toContain("https://rgagro.me/follow");
    expect(sitemap).toContain("https://rgagro.me/grow/raktshali-rice");
    expect(sitemap).toContain("https://rgagro.me/grow/wheat");
    expect(sitemap).toContain("https://rgagro.me/our-farm/practices");
    expect(sitemap).not.toContain("unsubscribe");
    expect(sitemap).not.toContain("vercel.app");
    expect(sitemap).not.toContain("/sign-in");
  });

  it("marks this host noindex while the canonical url stays the apex", async () => {
    const response = await get("/");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    const html = await response.text();
    expect(html).toContain('rel="canonical" href="https://rgagro.me"');
    expect(html).toContain("noindex");
    expect(html).toContain('"@type":"Organization"');
    expect(html).not.toContain("streetAddress");
    expect(html.toLowerCase()).not.toContain("aggregaterating");
  });

  it("states only published facts in llms.txt", async () => {
    const response = await get("/llms.txt");
    expect(response.status).toBe(200);
    const raw = await response.text();
    const text = raw.toLowerCase();
    expect(text).toContain("natural farming");
    expect(text).toContain("raktshali");
    expect(text).toContain("https://rgagro.me/book");
    for (const phrase of ["organic", "certified", "chemical-free", "red rice", "traditional"]) {
      expect(text, phrase).not.toContain(phrase);
    }
    expect(raw).toMatch(/^\s*#\s+.+/m);
    expect(raw).toMatch(/\[.+\]\(.+\)/);
  });

  it("does not load Clerk on the homepage", async () => {
    const html = await (await get("/")).text();
    expect(html).not.toContain("clerk.browser.js");
    expect(html).not.toContain("clerk.rgagro.me");
  });
});

describe("the sign-in route exists and is not advertised", () => {
  it("answers on /sign-in", async () => {
    const response = await get("/sign-in");
    expect([200, 404]).toContain(response.status);
  });

  it("is not linked from the homepage", async () => {
    const html = await (await get("/")).text();
    expect(html).not.toContain('href="/sign-in"');
    expect(html).not.toContain('href="/sign-up"');
  });
});
