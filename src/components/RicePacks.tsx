import Link from "next/link";
import { cache } from "react";
import { retailPacks, availability } from "@/server/bookings";
import { type ShopGrain, ready, rupees, weight } from "@/content/bookings";

const grainOptions = cache(() => Promise.all([availability(), retailPacks()]));

export async function GrainPacks({ hi = false, crop = "raktshali-rice" }: { hi?: boolean; crop?: ShopGrain }) {
  const [stock, options] = await grainOptions();
  if (!stock.some(s => s.crop === crop && s.accepting)) return null;
  const packs = options.filter(p => p.crop === crop && ready(p));
  if (!packs.length) return null;
  return <div className="rice-packs">
    {packs.map(p => <Link key={p.grams} href={(hi ? "/hi" : "") + "/book?crop=" + crop + "&size=" + p.grams}>
      <span>{weight(p.grams, hi)}</span>
      <strong>{rupees(p.price_paise!)}</strong>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
    </Link>)}
  </div>;
}
