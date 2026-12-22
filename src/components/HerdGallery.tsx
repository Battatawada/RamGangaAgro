import { PhotoReel } from "@/components/PhotoReel";
import type { Photo } from "@/server/farm-content";

export function HerdGallery({ photos }: { photos: Photo[] }) {
  const views = ["calves", "cows", "fodder"].flatMap(slot => photos.filter(p => p.slot === slot));
  return <PhotoReel views={views} label="Our Gir herd" thumbnails />;
}
