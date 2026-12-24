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
          <p className="field-place">{hi ? "मामोनी, बारां, राजस्थान" : "Mamoni, Baran district, Rajasthan"}</p>
          <h1>{hi ? <>हमारे खेत से<br />आपकी रसोई तक</> : <>From our fields<br />in Mamoni</>}</h1>
          <p className="field-copy">{hi ? "2021 में हमने घर के लिए अनाज उगाना शुरू किया। आज इन्हीं खेतों में हम रक्तशाली धान और गेहूँ की प्राकृतिक खेती करते हैं।" : "We started growing grain for our own kitchen in 2021. Today, we grow Raktshali rice and wheat here in Rajasthan."}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href={base + "/book"} className="btn">{hi ? "रक्तशाली चावल बुक करें" : "Book Raktshali rice"}</Link>
            <Link href={base + "/our-farm/story"} className="inline-flex min-h-11 items-center underline underline-offset-6">{hi ? "हमारी कहानी" : "Our story"}</Link>
          </div>
        </div>
        {rice ? <div className="harvest-ticket">
          <Link href={base + "/grow/raktshali-rice"} className="flex items-center gap-4">
            <Image unoptimized src={"/farm-photo/"+rice.slot} width={74} height={74} className="size-[74px] rounded-full object-cover" alt="" />
            <span><strong className="block font-display text-2xl font-medium">{hi ? "रक्तशाली चावल" : "Raktshali rice"}</strong>
              <span className="text-sm underline underline-offset-4">{hi ? "दाने क़रीब से देखें" : "See the grain up close"}</span></span>
          </Link>
          <RicePacks hi={hi} />
        </div> : <Link className="btn pointer-events-auto" href={base + "/wholesale"}>{hi ? "थोक का भाव पूछें" : "Wholesale enquiries"}</Link>}
      </div>
    </section>
  );
}
