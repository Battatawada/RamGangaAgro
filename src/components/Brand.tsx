import Image from "next/image";

export function Brand({ compact = false, hindi = false }: { hindi?: boolean; compact?: boolean }) {
  const name = hindi ? "राम गंगा नैचुरल्स" : "Ram Ganga Naturals";
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 sm:gap-3">
      <Image src="/rg-logo.png" unoptimized width={64} height={64} alt={compact ? name : ""}
        className={compact ? "size-20" : "size-12 sm:size-16"} />
      {!compact && <span className="max-w-[7em] sm:max-w-none font-display text-[clamp(1.04rem,2vw,1.48rem)] leading-tight font-semibold tracking-tight text-green">{name}</span>}
    </span>
  );
}
