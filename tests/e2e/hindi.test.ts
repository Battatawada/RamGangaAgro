import { expect, it } from "vitest";
import { hindiPages } from "../../src/content/language";

const base = `http://127.0.0.1:${process.env.E2E_PORT ?? 3111}`;

it.each([...hindiPages.keys()])("renders the Hindi counterpart of %s", async path => {
  const response = await fetch(base + "/hi" + (path === "/" ? "" : path));
  expect(response.status).toBe(200);
  const html = await response.text();
  expect(html).toContain('<html lang="hi"');
  expect(html).toContain('href="' + path + '" lang="en"');
  expect(html).toContain("मुख्य सामग्री");
  expect(html).toContain('href="/hi/privacy"');
  expect(html).not.toContain('href="/checkout"');
});

it("preserves crop preselection in the Hindi enquiry form", async () => {
  const html = await (await fetch(base + "/hi/wholesale?crop=wheat")).text();
  expect(html).toMatch(/<h1\b[^>]*>[^<]*थोक[^<]*<\/h1>/);
  expect(html).toMatch(
    /<option [^>]*value="wheat"[^>]*selected[^>]*>गेहूँ \(सिर्फ़ उपलब्धता की जानकारी\)/,
  );
  expect(html).toContain("माल कहाँ भेजना है?");
  expect(html).toContain("जीएसटी नंबर");
  expect(html).toMatch(/<button [^>]*type="submit"[^>]*>भाव पूछें<\/button>/);
});
