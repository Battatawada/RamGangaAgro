/**
 * Per-page Google indexing. Flip a path to `true` when real content replaces
 * placeholders. The sitemap and page metadata both read this map.
 */
export const pageSearchIndex = {
  "/": true,
  "/our-farm": true,
  "/our-farm/story": true,
  "/our-farm/the-land": true,
  "/our-farm/practices": true,
  "/grow": true,
  "/grow/raktshali-rice": true,
  "/grow/bajra": true,
  "/grow/wheat": false,
  "/journal": false,
  "/contact": true,
  "/follow": true,
  "/privacy": true,
  "/terms": true,
  "/wholesale": true,
  "/book": true,
} as const satisfies Record<string, boolean>;

export type SearchIndexPath = keyof typeof pageSearchIndex;

export function isPageSearchIndexable(path: string): boolean {
  if (path === "/hi") path = "/";
  else if (path.startsWith("/hi/")) path = path.slice(3);
  return path in pageSearchIndex && pageSearchIndex[path as SearchIndexPath] === true;
}
