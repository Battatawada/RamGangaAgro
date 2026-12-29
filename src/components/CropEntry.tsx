import Link from "next/link";
import { farmImage } from "@/content/farm-image";
import Image from "next/image";
import type { Photo } from "@/server/farm-content";
import { HarvestStatus } from "@/components/HarvestStatus";
import { type CropStatus, type CropTone } from "@/content/crops";
import { flags } from "@/server/flags";
import { GrainPacks } from "./RicePacks";

type Props = {
  hindi?: boolean;
  name: string;
  summary: string;
  href: string;
  status: CropStatus | null;
  tone?: CropTone;
  photo?: Photo;
  pricePaise: number | null;
  purchasable: boolean;
  titleAs?: "h2" | "h3";
};

/** A crop, linked to its page. It is not a product tile. */
export function CropEntry({
  hindi = false,
  name,
  summary,
  href,
  status,
  photo,
  pricePaise,
  purchasable,
  titleAs = "h3",
  tone = "farm",
}: Props) {
  const bajra = href.endsWith("/bajra");
  const showPrice = flags.STOREFRONT_ENABLED && pricePaise != null && purchasable;
  const Title = titleAs;

  return (
    <article className="harvest-entry">
      <Link
        href={href}
        className="group block no-underline"
      >
        <div className="relative aspect-[8/5] overflow-hidden rounded-sm bg-green-soft">
          <Image unoptimized src={photo ? farmImage(photo, 800) : "/rg-logo.png"}
            alt={photo?.description ?? (hindi ? "राम गंगा नैचुरल्स" : "Ram Ganga Naturals")} fill
            className={(photo ? "object-cover" : "object-contain p-10") + " transition-transform duration-500 group-hover:scale-[1.035]"} />
        </div>
        <div className="mt-6 border-t border-line pt-5">
          {status ? <HarvestStatus status={status} /> : <p className="type-status">{hindi ? "हमारे खेत से" : tone === "wheat" ? "Also grown in Mamoni" : "Our crop"}</p>}
          <Title className="type-h2 mt-2 transition-colors duration-150 group-hover:text-raktshali">
            {name}
          </Title>
          <p className="mt-3 max-w-[36ch] text-ink-muted">{summary}</p>
          <span className="text-link mt-5 inline-block">{bajra ? (hindi ? "बाजरा कैसे पकाएँ" : "Cooking with bajra") : hindi ? (tone === "wheat" ? "गेहूँ के बारे में पढ़ें" : "चावल के दाने देखें") : tone === "wheat" ? "Read about our wheat" : "See the rice up close"}</span>
          {showPrice ? (
            <p className="mt-3">
              {new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: "INR",
              }).format(pricePaise / 100)}
            </p>
          ) : null}
        </div>
      </Link>
      {(bajra || href.endsWith("/raktshali-rice")) && <GrainPacks hi={hindi} crop={bajra ? "bajra" : "raktshali-rice"} />}
    </article>
  );
}
