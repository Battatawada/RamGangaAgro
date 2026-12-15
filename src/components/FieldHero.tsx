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
      {current && <Image key={current.slot} src={"/farm-photo/" + current.slot}
        alt={current.description} unoptimized fill loading="eager" fetchPriority="high"
        className="object-cover object-[60%_42%]" />}
      <div className="container-page relative flex flex-col justify-center">
        <p className="flex items-center gap-3 text-sm font-medium">
          <span aria-hidden="true" className="h-px w-9 bg-grain" />Mamoni, Rajasthan
        </p>
        <h1 className="mt-5 font-display">Raktshali rice<br />and wheat</h1>
        <p className="mt-5 max-w-[39ch] text-[clamp(1rem,1.6vw,1.2rem)] leading-relaxed">
          Our family has farmed in Mamoni since 2021. We follow Subhash Palekar’s natural farming methods.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-x-6">
          <Link href="/grow/raktshali-rice" className="btn bg-paper-raised px-3 sm:px-5 text-green hover:bg-white">Explore our rice</Link>
          <Link href="/wholesale" className="inline-flex min-h-11 items-center text-sm font-medium sm:text-base underline underline-offset-6">Wholesale enquiries</Link>
        </div>
        {views.length > 1 && <div className="mt-auto flex items-center gap-4 pt-10 sm:absolute sm:right-8 sm:bottom-9">
          <span aria-live="polite" className="text-sm tabular-nums">{String(active+1).padStart(2,"0")} / {String(views.length).padStart(2,"0")}</span>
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
      </div>
    </section>
  );
}
