"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { Photo } from "@/server/farm-content";

export function useReel(count: number) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState<boolean | null>(null);
  const [reduce, setReduce] = useState(false);
  const playing = count > 1 && !(paused ?? reduce);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex(i => (i + 1) % count);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [playing, count]);

  function select(next: number) {
    setPaused(true);
    setIndex(next);
  }
  return { index: index < count ? index : 0, playing, select, toggle: () => setPaused(playing) };
}

export function PhotoReel({ views, label, hindi = false, hero = false, thumbnails = false }: { views: Photo[]; hindi?: boolean; label: string; hero?: boolean; thumbnails?: boolean }) {
  const { index, playing, select, toggle } = useReel(views.length);
  if (!views.length) return null;
  return (
    <figure aria-label={label} className={thumbnails ? "photo-reel min-w-0 herd-gallery" : "photo-reel min-w-0"}>
      <div className={hero ? "field-window" : "reel-window"}>
        {views.map((photo, i) => (
          <a key={photo.slot} href={"/farm-photo/" + photo.slot} aria-hidden={i !== index}
            tabIndex={i === index ? 0 : -1} className="reel-frame" onFocus={() => select(i)}>
            <Image src={"/farm-photo/" + photo.slot} alt={photo.description} unoptimized fill
              loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "low"}
              className={thumbnails ? "object-contain" : "object-cover"} />
          </a>
        ))}
      </div>
      {thumbnails && views.length > 1 && (
        <div role="group" aria-label={hindi ? "गोवंश की तस्वीर चुनें" : "Choose a herd photograph"} className="mt-3 flex gap-3">
          {views.map((photo, i) => (
            <button key={photo.slot} type="button" onClick={() => select(i)}
              aria-label={photo.description} aria-pressed={index === i}
              className="relative aspect-[4/3] min-h-11 flex-1 cursor-pointer rounded-sm bg-paper-raised aria-pressed:ring-2 aria-pressed:ring-green aria-pressed:ring-offset-2">
              <Image src={"/farm-photo/" + photo.slot} alt="" unoptimized fill className="object-contain" />
            </button>
          ))}
        </div>
      )}
      <figcaption className="flex flex-wrap items-center justify-between gap-3 py-4">
        <span aria-live={playing ? "off" : "polite"} className="min-w-32 flex-1 text-sm leading-snug">{views[index].description}</span>
        {views.length > 1 && <div className="reel-controls">
          <button type="button" onClick={toggle} aria-label={hindi ? (playing ? "तस्वीरें रोकें" : "तस्वीरें चलाएँ") : playing ? "Pause slideshow" : "Play slideshow"}>
            <svg aria-hidden="true" viewBox="0 0 20 20" width="17" fill="currentColor">
              <path d={playing ? "M5 3h3v14H5zm7 0h3v14h-3z" : "M5 3v14l12-7z"} />
            </svg>
          </button>
          {[-1,1].map(step => (
            <button type="button" key={step} aria-label={hindi ? (step < 0 ? "पिछली तस्वीर" : "अगली तस्वीर") : step < 0 ? "Previous farm photo" : "Next farm photo"}
              onClick={() => select((index + step + views.length) % views.length)}>
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={step < 0 ? "rotate-180" : ""}>
                <path d="M4 12h16m-7-7 7 7-7 7"/>
              </svg>
            </button>
          ))}
        </div>}
      </figcaption>
    </figure>
  );
}
