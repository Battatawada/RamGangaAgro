import { PhotoReel } from "@/components/PhotoReel";
import type { Photo } from "@/server/farm-content";

export function HerdGallery({ photos, hindi = false }: { hindi?: boolean; photos: Photo[] }) {
  const views = ["calves", "cows", "fodder"].flatMap(slot => photos.filter(p => p.slot === slot));
  return <PhotoReel views={views} hindi={hindi} label={hindi ? "हमारा गिर गोवंश" : "Our Gir herd"} thumbnails />;
}
