import type { Photo } from "@/server/farm-content";

export function farmImage(photo: Photo, width: 320 | 800 | 1200) {
  const version = photo.version ? "&v=" + encodeURIComponent(photo.version) : "";
  return "/farm-photo/" + photo.slot + "?w=" + width + version;
}
