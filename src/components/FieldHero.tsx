import Image from "next/image";
import Link from "next/link";
import { PhotoReel } from "./PhotoReel";
import { RicePacks } from "./RicePacks";
import type { Photo } from "@/server/farm-content";

export function FieldHero({ views, rice, hi = false }: { views: Photo[]; rice?: Photo; hi?: boolean }) {
  const base = hi ? "/hi" : "";
  return (
    <section aria-label={hi ? "मामोनी में राम गंगा नैचुरल्स" : "Ram Ganga Naturals in Mamoni"} className="field-hero">
      <PhotoReel views={views} hero hindi={hi} label={hi ? "मामोनी के खेत" : "Fields in Mamoni"} />
      <div className="container-page field-spread">
        <div className="field-intro">
          <h1>{hi ? <>मामोनी का<br />रक्तशाली चावल</> : <>Raktshali rice<br />from Mamoni</>}</h1>
          <p className="field-copy">{hi ? "हमने 2021 में अपने घर के लिए अनाज उगाना शुरू किया। राजस्थान के बारां ज़िले में इन्हीं खेतों में हम रक्तशाली धान और गेहूँ उगाते हैं।" : "In 2021 we began growing grain for our own kitchen. This is where we grow our red rice and wheat, in Rajasthan’s Baran district."}</p>
          {rice && <RicePacks hi={hi} />}
          <div className="field-actions">
            <Link href={base + "/book"}>{hi ? "दुकान" : "Shop"}</Link>
            <Link href={base + "/our-farm/story"}>{hi ? "हमारी कहानी" : "Our story"}</Link>
            <Link href={base + "/wholesale"}>{hi ? "थोक ख़रीद" : "Wholesale"}</Link>
          </div>
        </div>
      </div>
      {rice && views.length > 0 && <Link href={base + "/grow/raktshali-rice"} className="field-grain"
        aria-label={hi ? "रक्तशाली के दाने क़रीब से देखें" : "See the Raktshali grains up close"}>
        <Image unoptimized src={"/farm-photo/"+rice.slot} width={240} height={240} alt="" />
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>
        </svg>
      </Link>}
    </section>
  );
}
