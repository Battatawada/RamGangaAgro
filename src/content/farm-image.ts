import type { Photo } from "@/server/farm-content";

export function farmImage(photo: Photo, width?: 320 | 800 | 1200) {
  if (/^bajra-[1-4]$/.test(photo.slot)) return "/" + photo.slot + "-" + (width ?? 1200) + ".webp";
  if (!width) return "/farm-photo/" + photo.slot;
  const version = photo.version ? "&v=" + encodeURIComponent(photo.version) : "";
  return "/farm-photo/" + photo.slot + "?w=" + width + version;
}
