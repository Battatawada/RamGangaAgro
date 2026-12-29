import { bajraPhotos } from "@/content/bajra";
import { CropEntry } from "@/components/CropEntry";
import type { Crop } from "@/content/crops";
import type { Photo } from "@/server/farm-content";

/** Every published crop, in the order the content record lists them. */
export function CropIndex({
  crops,
  photos,
  titleAs = "h2",
}: {
  crops: Crop[];
  photos: Photo[];
  titleAs?: "h2" | "h3";
}) {
  return (
    <ul className="mt-9 grid list-none gap-10 p-0 md:grid-cols-2">
      {crops.map((crop) => {
        const slots = crop.slug === "wheat" ? ["wheat", "rows", "farm"] : ["rice", "grain"];
        const photo = crop.slug === "bajra" ? bajraPhotos()[0] : slots.flatMap(slot => photos.filter(p => p.slot === slot))[0];
        return (
          <li key={crop.slug}>
            <CropEntry
              name={crop.name}
              summary={crop.summary}
              href={`/grow/${crop.slug}`}
              status={crop.status}
              tone={crop.tone}
              photo={photo}
              pricePaise={crop.pricePaise}
              purchasable={crop.purchasable}
              titleAs={titleAs}
            />
          </li>
        );
      })}
    </ul>
  );
}
