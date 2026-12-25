import type { Metadata } from "next";
import { isPageSearchIndexable } from "@/content/search-index";
import { site } from "@/content/site";

/** Supply both directions only when the translation is published. */
export function hreflangAlternates(path: string, publishedPair = false): Metadata["alternates"] | undefined {
  const hi = /^\/hi(?:\/|$)/.test(path);
  const source = hi ? path.slice(3) || "/" : path;
  if (!publishedPair && !isPageSearchIndexable(source)) return undefined;
  const english = source === "/" ? site.url : new URL(source, site.url).href;
  const hindi = site.url + "/hi" + (source === "/" ? "" : source);
  return {
    canonical: hi ? hindi : english,
    languages: { "en-IN": english, "hi-IN": hindi, "x-default": english },
  };
}
