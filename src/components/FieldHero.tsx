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
          <p className="farm-origin">{hi ? "मामोनी, बारां ज़िला, राजस्थान" : "Mamoni, Baran district, Rajasthan"}</p>
          <h1>{hi ? <>मामोनी का<br />रक्तशाली चावल</> : <>Raktshali rice<br />from Mamoni</>}</h1>
          <p className="field-copy">{hi ? "हमने 2021 में अपने घर के लिए अनाज उगाना शुरू किया। राजस्थान के बारां ज़िले में इन्हीं खेतों में हम रक्तशाली धान और गेहूँ उगाते हैं।" : "We first grew grain here for our own kitchen in 2021. Today you can order our red rice directly from the farm."}</p>
          {rice && <RicePacks hi={hi} />}
          <div className="field-actions">
            <Link href={base + "/book"}>{hi ? "दुकान" : "Shop"}</Link>
            <Link href={base + "/our-farm/story"}>{hi ? "हमारी कहानी" : "Our story"}</Link>
            <Link href={base + "/wholesale"}>{hi ? "थोक ख़रीद" : "Wholesale"}</Link>
          </div>
        </div>
      </div>

    </section>
  );
}
