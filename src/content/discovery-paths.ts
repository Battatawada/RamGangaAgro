import { publicCrops } from "@/content/crops";
import { publishedPosts } from "@/server/farm-content";

import { indexablePaths } from "@/content/seo";
import { isPageSearchIndexable } from "@/content/search-index";
import { isEnabled } from "@/server/flags";
import { listCatalog } from "@/server/catalog";

/** Paths that belong in the sitemap, robots discovery, and llms.txt together. */
export async function listDiscoveryPaths(): Promise<string[]> {
  const [journalPosts, translations] = await Promise.all([publishedPosts(), publishedPosts(undefined, true)]);
  const paths = [
    ...indexablePaths(),
    ...publicCrops
      .map((crop) => `/grow/${crop.slug}`)
      .filter((path) => isPageSearchIndexable(path)),
  ];
  paths.push(...paths.map(path => path === "/" ? "/hi" : "/hi"+path));
  paths.push(
    ...(translations.length ? ["/hi/journal", ...translations.map(post => "/hi/journal/"+post.slug)] : []),
    ...(journalPosts.length ? ["/journal", ...journalPosts.map(post => "/journal/"+post.slug)] : []),
  );

  if (isEnabled("STOREFRONT_ENABLED")) {
    paths.push("/shop");
    try {
      const groups = await listCatalog();
      for (const group of groups) {
        for (const product of group.products) {
          paths.push(`/shop/${product.slug}`);
        }
      }
    } catch {
      // Database may be absent in static generation.
    }
  }

  return [...new Set(paths)];
}
