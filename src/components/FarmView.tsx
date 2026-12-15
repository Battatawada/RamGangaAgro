import Image from "next/image";
import type { Photo } from "@/server/farm-content";

export function FarmView({ photos, slot, portrait = false, priority = false }: {
  photos: Photo[];
  slot: string;
  portrait?: boolean;
  priority?: boolean;
}) {
  const photo = photos.find(p => p.slot === slot);
  if (!photo) return null;
  const src = "/farm-photo/" + slot;
  const light = ["light", "garden", "cows", "fodder", "calves"].includes(slot)
    ? "brightness-110 saturate-[1.04]" : "";
  return (
    <figure className="m-0">
      <a className="block cursor-zoom-in" href={src}>
        <Image unoptimized src={src} width={1280} height={960} alt={photo.description}
          loading={priority ? "eager" : "lazy"}
          className={`w-full rounded-xl object-cover ${portrait ? "aspect-[4/5] object-bottom" : "aspect-[4/3]"} ${light}`} />
      </a>
      <figcaption className="type-caption mt-3 text-ink-muted">{photo.description}</figcaption>
    </figure>
  );
}
