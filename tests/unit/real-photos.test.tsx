import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RiceGallery } from "@/components/RiceGallery";
import { FieldHero } from "@/components/FieldHero";
import { HerdGallery } from "@/components/HerdGallery";
import { PhotoReel } from "@/components/PhotoReel";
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

it("keeps the whole Gir herd available with controls only for multiple photographs", () => {
  const views = ["calves", "cows", "fodder"].map(slot => ({ slot, description: slot }));
  const reel = (count: number) => renderToStaticMarkup(<PhotoReel views={views.slice(0,count)} label="Our Gir herd" />);
  expect(reel(0)).toBe("");
  expect(reel(1)).not.toContain("Pause slideshow");
  const html = reel(3);
  for (const {slot} of views) expect(html).toContain("/farm-photo/" + slot);
  expect(html).toContain("Pause slideshow");
  expect(html).toContain("Next farm photo");
});

it("shows only herd photos with a selector for each available view", () => {
  const photos = ["rice", "fodder", "calves", "cows"].map(slot => ({ slot, description: slot }));
  const html = renderToStaticMarkup(<HerdGallery photos={photos} />);
  expect(html).not.toContain("/farm-photo/rice");
  expect(html.match(/aria-pressed=/g)).toHaveLength(3);
  for (const slot of ["calves", "cows", "fodder"]) {
    expect(html).toContain('href="/farm-photo/' + slot + '"');
  }
  expect(renderToStaticMarkup(<HerdGallery photos={photos.slice(0,2)} />)).not.toContain("aria-pressed");
});

it("provides the same slideshow position and controls on the Hindi home page", () => {
  const views = ["farm", "garden"].map(slot => ({ slot, description: slot }));
  const html = renderToStaticMarkup(<PhotoReel views={views} hero hindi label="मामोनी के खेत" />);
  expect(html).toContain("01 / 02");
  expect(html).toContain("तस्वीरें रोकें");
  expect(html).toContain("अगली तस्वीर");
  expect(html).toContain("पिछली तस्वीर");
  expect(html).toContain("reel-track");
});

it("keeps product photos manual and loads only the first view initially", () => {
  const views = ["bajra-1", "farm", "bajra-3"].map(slot => ({ slot, description: slot }));
  for (const hindi of [false, true]) {
    const html = renderToStaticMarkup(<PhotoReel product views={views} hindi={hindi} label="Bajra" />);
    expect(html.match(/<img /g)).toHaveLength(1);
    expect(html).toContain("bajra-1-800.webp");
    expect(html).toContain(hindi ? "अगली तस्वीर" : "Next photo");
    expect(html).not.toContain(hindi ? "तस्वीरें रोकें" : "Pause slideshow");
  }
});
