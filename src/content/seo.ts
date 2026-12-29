import type { Metadata } from "next";
import { farmLocation } from "@/content/contact-config";
import { hreflangAlternates } from "@/content/hreflang";
import { ogImageUrl } from "@/content/og";
import { pageMeta } from "@/content/meta";
import { isPageSearchIndexable } from "@/content/search-index";

type PageSeo = {
  path: string;
  title: string;
  description: string;
  absoluteTitle?: boolean;
  /** Utility pages stay out of the sitemap. Some also use robots here. */
  index?: false;
};

/**
 * One title and description per public page. Crop entries are added beside
 * these paths in the sitemap.
 */
export const publicPageSeo = [
  {
    path: "/",
    title: "Ram Ganga Naturals — Raktshali rice in Baran, Rajasthan",
    description: `Ram Ganga Naturals grows Raktshali (Rakthashali) rice at ${farmLocation}. The farm practices natural farming. See our rice and whole bajra packs.`,
    absoluteTitle: true,
  },
  {
    path: "/our-farm",
    title: "Natural farming in Mamoni, Baran, Rajasthan | Ram Ganga Naturals",
    description: `Ram Ganga Naturals is a working farm at ${farmLocation}. Explore the land, natural farming and the grains we grow.`,
  },
  {
    path: "/our-farm/story",
    title: "Why we started farming in 2021 | Ram Ganga Naturals",
    description: `Why we began farming in 2021 and how we grow rice in Mamoni, Rajasthan.`,
  },
  {
    path: "/our-farm/the-land",
    title: "The land at Mamoni | Ram Ganga Naturals",
    description: `Where Ram Ganga Naturals grows its crops at ${farmLocation}.`,
  },
  {
    path: "/our-farm/practices",
    title: "Natural farming practices | Ram Ganga Naturals",
    description: `How we use Subhash Palekar’s natural farming methods and by-products from our cows in Mamoni, Rajasthan.`,
  },
  {
    path: "/grow",
    title: "What we grow at Mamoni, Baran | Ram Ganga Naturals",
    description: `Raktshali (Rakthashali) rice and whole bajra grown at ${farmLocation} by Ram Ganga Naturals. See the grain and check household pack availability.`,
  },
  {
    path: "/journal",
    title: "Farm journal | Ram Ganga Naturals",
    description: `Family stories and notes on growing Raktshali rice at ${farmLocation}.`,
  },
  {
    path: "/contact",
    title: "Contact Ram Ganga Naturals, Baran | Enquiries",
    description: `Write to Ram Ganga Naturals at ${farmLocation} about Raktshali rice or wholesale enquiries.`,
  },
  {
    path: "/follow",
    title: "First-harvest waitlist | Ram Ganga Naturals",
    description: `One email from Ram Ganga Naturals when the next harvest of Raktshali rice is available from ${farmLocation}.`,
  },
  {
    path: "/unsubscribe",
    title: "Unsubscribe from harvest notes",
    description: "Remove your email from the Ram Ganga Naturals harvest list.",
    index: false,
  },
  {
    path: "/privacy",
    title: "Privacy | Ram Ganga Naturals",
    description:
      "How Ram Ganga Naturals handles contact form messages, harvest waitlist signups, and website analytics.",
  },
  {
    path: "/terms",
    title: "Terms | Ram Ganga Naturals",
    description:
      "Terms for using the Ram Ganga Naturals website. The site describes the farm at Mamoni, Baran. Learn how we confirm bookings and delivery.",
  },
  {
    path: "/book",
    title: "Raktshali rice and whole bajra | 500 g & 1 kg",
    description: `Order Raktshali rice or whole bajra directly from our farm in Mamoni, Rajasthan. Compare pack prices, bulk rates and India Post delivery estimates before booking.`,
  },
  {
    path: "/wholesale",
    title: "Wholesale Raktshali rice and bajra | Ram Ganga Naturals",
    description: `Ask about wholesale bajra, Raktshali paddy and rice from Rajasthan. Ask about a cooking sample, a farm visit or a freight quote for your shop or kitchen.`,
  },
  {
    path: "/shop",
    title: "The harvest | Ram Ganga Naturals",
    description: `Grain packs from Ram Ganga Naturals at ${farmLocation}. Prices and weights appear when the farm confirms them.`,
    index: false,
  },
  {
    path: "/cart",
    title: "Your bag | Ram Ganga Naturals",
    description: "Your bag at Ram Ganga Naturals.",
    index: false,
  },
  {
    path: "/checkout",
    title: "Checkout | Ram Ganga Naturals",
    description: "Checkout for Ram Ganga Naturals.",
    index: false,
  },
  {
    path: "/checkout/success",
    title: "Order received | Ram Ganga Naturals",
    description: "Checkout confirmation for Ram Ganga Naturals.",
    index: false,
  },
  {
    path: "/checkout/cancel",
    title: "Checkout cancelled | Ram Ganga Naturals",
    description: "Checkout was not completed.",
    index: false,
  },
  {
    path: "/account",
    title: "Your account | Ram Ganga Naturals",
    description: "Order history for Ram Ganga Naturals.",
    index: false,
  },
] as const satisfies readonly PageSeo[];

const byPath = new Map(publicPageSeo.map((page) => [page.path, page]));

function robotsForPath(path: string): Metadata["robots"] | undefined {
  const page = byPath.get(path as (typeof publicPageSeo)[number]["path"]);
  if (page && "index" in page && page.index === false) {
    return { index: false, follow: true };
  }
  if (!isPageSearchIndexable(path)) {
    return { index: false, follow: true };
  }
  return undefined;
}

export function metadataFor(path: (typeof publicPageSeo)[number]["path"]): Metadata {
  const page = byPath.get(path);
  if (!page) throw new Error(`No SEO entry for ${path}`);

  const base = pageMeta({
    title: page.title,
    description: page.description,
    path: page.path,
    absoluteTitle: "absoluteTitle" in page ? page.absoluteTitle : undefined,
  });

  const robots = robotsForPath(path);
  const image = ogImageUrl(page.path);

  const alternates = hreflangAlternates(path) ?? base.alternates;

  return {
    ...base,
    alternates,
    ...(robots ? { robots } : {}),
    openGraph: {
      ...base.openGraph,
      images: [{ url: image, alt: page.title }],
    },
    twitter: {
      ...base.twitter,
      images: [image],
    },
  };
}

export function metadataForPath(
  path: string,
  input: { title: string; description: string; absoluteTitle?: boolean },
): Metadata {
  const base = pageMeta({
    title: input.title,
    description: input.description,
    path,
    absoluteTitle: input.absoluteTitle,
  });
  const robots = robotsForPath(path);
  const image = ogImageUrl(path);

  const alternates = hreflangAlternates(path) ?? base.alternates;

  return {
    ...base,
    alternates,
    ...(robots ? { robots } : {}),
    openGraph: {
      ...base.openGraph,
      images: [{ url: image, alt: input.title }],
    },
    twitter: {
      ...base.twitter,
      images: [image],
    },
  };
}

export function indexablePaths(): string[] {
  return publicPageSeo
    .filter((page) => !("index" in page && page.index === false))
    .map((page) => page.path)
    .filter((path) => isPageSearchIndexable(path));
}

/** Descriptions stay inside what the crop page is allowed to say. */
export function cropDescription(slug: string, summary: string): string {
  if (slug === "raktshali-rice") {
    return `Raktshali (Rakthashali, Raktashali) from ${farmLocation}, grown by Ram Ganga Naturals. Check availability for 500 g and 1 kg packs and request a booking.`;
  }
  if (slug === "wheat") {
    return `Farm-grown wheat from ${farmLocation} at Ram Ganga Naturals. Contact the farm about the next harvest.`;
  }
  return summary;
}

export function metadataForShopProduct(name: string, path: string): Metadata {
  return metadataForPath(path, {
    title: `${name} pack | Ram Ganga Naturals`,
    description: `${name} from Ram Ganga Naturals at ${farmLocation}. Net quantity and price are listed when the farm confirms them.`,
  });
}

export function cropTitle(slug: string, name: string): string {
  if (slug === "bajra") return "Whole bajra (pearl millet) from Rajasthan | Ram Ganga Naturals";
  if (slug === "raktshali-rice") {
    return `Raktshali rice (Rakthashali) from Baran, Rajasthan | Ram Ganga Naturals`;
  }
  if (slug === "wheat") {
    return `Farm-grown wheat from Mamoni, Baran, Rajasthan | Ram Ganga Naturals`;
  }
  return `${name} — Ram Ganga Naturals`;
}
