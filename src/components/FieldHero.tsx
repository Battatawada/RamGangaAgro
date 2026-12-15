import { PhotoReel } from "./PhotoReel";
import Link from "next/link";
import type { Photo } from "@/server/farm-content";

export function FieldHero({ views }: { views: Photo[] }) {
  return (
    <section aria-label="Ram Ganga Agro in Mamoni" className="field-hero">
      <div className="container-page field-spread">
        <div className="field-intro">
          <p className="field-place">Baran district, Rajasthan</p>
          <h1>From our fields<br />in Mamoni</h1>
          <p className="field-copy">In 2021, our parents set out to grow the grain they wanted on our table. Today our family grows Raktshali rice and wheat here in Rajasthan.</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/grow/raktshali-rice" className="btn">Explore our rice</Link>
            <Link href="/our-farm/story" className="inline-flex min-h-11 items-center underline underline-offset-6">Our family story</Link>
          </div>
          <Link href="/wholesale" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm lg:hidden">Wholesale enquiries <span aria-hidden="true">↗</span></Link>
        </div>
        <PhotoReel views={views} hero label="Fields in Mamoni" />
      </div>
    </section>
  );
}
