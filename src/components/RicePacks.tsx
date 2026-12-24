import Link from "next/link";
import { cache } from "react";
import { retailPacks, availability } from "@/server/bookings";
import { ready, rupees, weight } from "@/content/bookings";

const riceOptions = cache(() => Promise.all([availability(), retailPacks()]));

export async function RicePacks({ hi = false }: { hi?: boolean }) {
  const [stock, options] = await riceOptions();
  if (!stock.some(s => s.crop === "raktshali-rice" && s.accepting)) return null;
  const packs = options.filter(p => p.crop === "raktshali-rice" && ready(p));
  if (!packs.length) return null;
  return <div className="rice-packs">
    {packs.map(p => <Link key={p.grams} href={(hi ? "/hi" : "") + "/book?crop=raktshali-rice&size=" + p.grams}>
      <span>{weight(p.grams, hi)}</span>
      <strong>{rupees(p.price_paise!)}</strong>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
    </Link>)}
  </div>;
}
