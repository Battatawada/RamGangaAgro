import { publishedPosts } from "@/server/farm-content";

export function hindiPosts(slug?: string) {
  return publishedPosts(slug, true);
}
