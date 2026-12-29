import Link from "next/link";
import { PhotoReel } from "./PhotoReel";

import type { Photo } from "@/server/farm-content";
export function FieldHero({ views, hi = false }: { views: Photo[]; hi?: boolean }) {
  const base = hi ? "/hi" : "";
  return (
    <section aria-label={hi ? "मामोनी में राम गंगा नैचुरल्स" : "Ram Ganga Naturals in Mamoni"} className="field-hero">
      <PhotoReel views={views} hero hindi={hi} label={hi ? "मामोनी के खेत" : "Fields in Mamoni"} />
      <div className="container-page field-spread">
        <div className="field-intro">
          <h1>{hi ? <>मामोनी का<br />रक्तशाली चावल</> : <>Raktshali rice<br />from Mamoni</>}</h1>
          <p className="field-copy">{hi ? "हमने 2021 में अपने घर के लिए खेती शुरू की थी। अब हम सीधे मामोनी से लाल चावल और साबुत बाजरा भेजते हैं।" : "We started growing grain for our own kitchen in 2021. Today we send red rice and whole bajra straight from our farm in Rajasthan."}</p>
          <div className="field-actions">
            <Link href={base + "/book"}>{hi ? "दुकान" : "Shop"}</Link>
            <Link href={base + "/wholesale"}>{hi ? "थोक ख़रीद" : "Wholesale"}</Link>
          </div>
        </div>
      </div>
      <FarmSeal hi={hi} />
    </section>
  );
}

function FarmSeal({ hi }: { hi: boolean }) {
  return <svg className="farm-seal" viewBox="0 0 160 160" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <defs>
      <path id="farm-arc" d="M20 80a60 60 0 0 1 120 0"/>
      <path id="farm-year" d="M10 80a70 70 0 0 0 140 0"/>
      <clipPath id="farm-view"><circle cx="80" cy="80" r="49"/></clipPath>
    </defs>
    <circle cx="80" cy="80" r="78"/><circle cx="80" cy="80" r="49"/>
    <g fill="currentColor" stroke="none" fontSize={hi?15:12} letterSpacing={hi?0:1.7} textAnchor="middle">
      <text><textPath href="#farm-arc" startOffset="50%">{hi ? "मामोनी, राजस्थान" : "Mamoni, Rajasthan"}</textPath></text>
      <text><textPath href="#farm-year" startOffset="50%">{hi ? "सन् 2021 से" : "Farming since 2021"}</textPath></text>
      <circle cx="16" cy="81" r="2.5"/><circle cx="144" cy="81" r="2.5"/>
    </g>
    <g clipPath="url(#farm-view)">
      <circle cx="80" cy="67" r="11"/>
      {Array.from({length:15},(_,i)=><path key={i} d={i%2 ? "M80 51v-4" : "M80 51v-10"} transform={"rotate("+(i*15-105)+" 80 67)"}/>)}
      <path d="M22 83Q75 72 134 111M57 114Q73 104 88 97M64 127Q77 111 97 101M85 133Q95 115 108 105M111 130Q111 119 119 110M18 102Q40 89 65 87M28 112Q51 96 76 91M28 96Q37 89 48 84M85 91Q103 80 139 81M94 96Q111 87 135 88M103 100Q116 93 135 94M40 120Q53 106 83 94"/>
    </g>
  </svg>;
}
