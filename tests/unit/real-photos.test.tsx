import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RiceGallery } from "@/components/RiceGallery";
import { FieldHero } from "@/components/FieldHero";
import { Brand } from "@/components/Brand";

it("only offers available farm photos in both rice galleries", () => {
  for (const hindi of [true, false]) {
    for (const secondary of [true, false]) {
      const html = renderToStaticMarkup(<RiceGallery description="Rice" hindi={hindi} secondary={secondary} />);
      const paths = new Set(Array.from(html.matchAll(/<img [^>]*src="([^"]+)"/g), match => match[1]));
      expect([...paths]).toEqual(secondary ? ["/farm-photo/rice", "/farm-photo/grain"] : ["/farm-photo/rice"]);
    }
  }
});

it("keeps the hero usable without a photo and uses the supplied emblem", () => {
  const html = renderToStaticMarkup(<FieldHero views={[]} />);
  expect(html).not.toContain("<img");
  expect(html).toContain('href="/wholesale"');
  expect(renderToStaticMarkup(<Brand compact />)).toContain('/rg-logo.png');
});
