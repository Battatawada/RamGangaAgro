import Image from "next/image";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 sm:gap-3">
      <Image src="/rg-logo.png" unoptimized width={64} height={64} alt={compact ? "Ram Ganga Agro" : ""}
        className={compact ? "size-20" : "size-12 sm:size-16"} />
      {!compact && <span className="font-display text-[clamp(1.04rem,2vw,1.48rem)] leading-tight font-semibold tracking-tight text-green">Ram Ganga Agro</span>}
    </span>
  );
}
