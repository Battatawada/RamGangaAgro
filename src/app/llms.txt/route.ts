import { publicFarm } from "@/server/farm-content";
import { publishedPosts } from "@/server/farm-content";
import { hindiPages } from "@/content/language";
import { crops } from "@/content/crops";
import { farmLocation } from "@/content/contact-config";
import { listDiscoveryPaths } from "@/content/discovery-paths";
export const dynamic = "force-dynamic";
import { publicPageSeo } from "@/content/seo";
import { site } from "@/content/site";

const seoByPath = new Map(publicPageSeo.map((page) => [page.path, page]));

function pageUrl(path: string): string {
  return path === "/" ? `${site.url}/` : `${site.url}${path}`;
}

function contactFacts(publicContact: Record<string,string>): string[] {
  const lines: string[] = [];
  if (publicContact.email) {
    lines.push(`Public email: ${publicContact.email}`);
  }
  if (publicContact.phone) {
    lines.push(`Telephone: ${publicContact.phone}`);
  }
  if (lines.length === 0) {
    lines.push(
      "Use the contact form on the contact page for enquiries. No public email address or telephone is listed on the site.",
    );
  }
  return lines;
}

/** A plain-text summary for answer engines. It repeats only published facts. */
export async function GET() {
  const {business} = await publicFarm();
  const journalPosts = await publishedPosts();
  const paths = await listDiscoveryPaths();
  const hindi = await publishedPosts(undefined, true);

  const pageLinks = paths
    .map((path) => {
      if (path === "/hi" || path.startsWith("/hi/")) {
        const label = hindiPages.get(path.slice(3) || "/") ?? hindi.find(p => "/hi/journal/"+p.slug === path)?.title;
        return label ? `- [${label}](${pageUrl(path)})` : null;
      }
      const page = seoByPath.get(path as (typeof publicPageSeo)[number]["path"]);
      if (page) {
        return `- [${page.title}](${pageUrl(path)}): ${page.description}`;
      }

      const crop = crops.find((entry) => `/grow/${entry.slug}` === path);
      if (crop) {
        return `- [${crop.name}](${pageUrl(path)}): ${crop.summary}`;
      }

      const post = journalPosts.find((entry) => `/journal/${entry.slug}` === path);
      if (post) {
        return `- [${post.title}](${pageUrl(path)}): ${post.excerpt}`;
      }

      return null;
    })
    .filter((line): line is string => line !== null);

  const body = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${site.name} is a working farm at ${farmLocation}. The canonical site is ${site.url}.`,
    "",
    "The farm grows Raktshali (Rakthashali) rice and wheat and practices natural farming.",
    "Check https://rgagro.me/book for household bookings. The farm confirms stock and delivery before accepting requests. No online payment is taken.",
    "Farm size, founding year, and certification claims are not published unless a page states them.",
    ...contactFacts(business),
    "",
    "## Indexable pages",
    "These URLs match the site sitemap and are intended for search indexing:",
    ...pageLinks,
    "",
    `Sitemap: ${site.url}/sitemap.xml`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
