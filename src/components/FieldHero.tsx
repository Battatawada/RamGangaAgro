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
          <h1>{hi ? <>मामोनी के<br />हमारे खेत</> : <>Our fields<br />in Mamoni</>}</h1>
          <p className="field-copy">{hi ? "हमने 2021 में अपने घर के लिए अनाज उगाना शुरू किया था। आज इन्हीं खेतों में हम प्राकृतिक खेती से रक्तशाली धान और गेहूँ उगाते हैं।" : "In 2021 we began growing the grain we wanted to eat at home. These are the fields where we grow our Raktshali rice and wheat."}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href={base + "/book"} className="btn btn-primary">{hi ? "दुकान" : "Shop"} <span aria-hidden="true">→</span></Link>
            <Link href={base + "/our-farm/story"} className="inline-flex min-h-11 items-center underline underline-offset-6">{hi ? "हमारी कहानी" : "Our story"}</Link>
            {!rice && <Link href={base + "/wholesale"} className="text-link">{hi ? "थोक ख़रीद" : "Wholesale enquiries"}</Link>}
          </div>
        </div>
      </div>
      {rice && <div className="container-page harvest-ticket">
          <Link href={base + "/grow/raktshali-rice"} className="flex items-center gap-4">
            <Image unoptimized src={"/farm-photo/"+rice.slot} width={74} height={74} className="size-[74px] rounded-sm object-cover" alt="" />
            <span><strong className="block font-display text-2xl font-medium">{hi ? "रक्तशाली चावल" : "Raktshali rice"}</strong>
              <span className="text-sm underline underline-offset-4">{hi ? "दाने क़रीब से देखें" : "See the grain up close"}</span></span>
          </Link>
          <RicePacks hi={hi} />
      </div>}
    </section>
  );
}
