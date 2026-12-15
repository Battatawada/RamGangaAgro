"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Photo } from "@/server/farm-content";

export function FieldHero({ views }: { views: Photo[] }) {
  const [active, setActive] = useState(0);
  const current = views[active] ?? views[0];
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
        {current && <figure>
          <div className="field-window">
            <Image key={current.slot} src={"/farm-photo/" + current.slot}
              alt={current.description} unoptimized fill loading="eager" fetchPriority="high"
              className="object-cover object-center" />
          </div>
          <figcaption className="flex items-center justify-between gap-4 py-4">
            <span aria-live="polite" className="text-sm leading-snug">{current.description}</span>
            {views.length > 1 && <div className="flex shrink-0 gap-2">
                {[-1,1].map(step => (
                  <button type="button" key={step} aria-label={step < 0 ? "Previous farm photo" : "Next farm photo"}
                    className="grid size-11 cursor-pointer place-items-center rounded-full border border-white/70 bg-green/30 hover:bg-green"
                    onClick={() => setActive((active + step + views.length) % views.length)}>
                    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={step < 0 ? "rotate-180" : ""}>
                      <path d="M4 12h16m-7-7 7 7-7 7"/>
                    </svg>
                  </button>
                ))}
            </div>}
          </figcaption>
        </figure>}
      </div>
    </section>
  );
}
