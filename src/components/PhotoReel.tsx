"use client";

import Image from "next/image";
import { farmImage } from "@/content/farm-image";
import { useEffect, useEffectEvent, useState } from "react";
import type { Photo } from "@/server/farm-content";

const interval = 6500;

export function useReel(count: number, hold = false) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState<boolean | null>(null);
  const [reduce, setReduce] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});
  const [requested, setRequested] = useState<number | null>(null);
  const index = current < count ? current : 0;
  const playing = count > 1 && !(paused ?? reduce);
  const running = playing && !hold && !hidden && !!loaded[index];

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(query.matches);
    const visibility = () => setHidden(document.hidden);
    sync();
    visibility();
    query.addEventListener("change", sync);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      query.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  // Stay on a decoded image until the next one is available.
  function neighbor(step: number) {
    for (let n = 1; n < count; n++) {
      const i = (index + n * step + count) % count;
      if (loaded[i] !== false) return i;
    }
    return index;
  }
  const next = neighbor(1);
  const advance = useEffectEvent(() => {
    if (loaded[next]) setCurrent(next);
    else setRequested(next);
  });
  useEffect(() => {
    if (!running || next === index || requested !== null) return;
    const timer = window.setTimeout(advance, interval);
    return () => window.clearTimeout(timer);
  }, [index, running, next, requested]);

  function select(i: number) {
    if (loaded[i] === false) return;
    setRequested(loaded[i] ? null : i);
    if (loaded[i]) setCurrent(i);
  }
  function imageEvents(i: number) {
    return {
      onLoad() {
        setLoaded(prev => ({ ...prev, [i]: true }));
        if (requested === i || loaded[index] === false) {
          setCurrent(i);
          setRequested(null);
        }
      },
      onError() {
        setLoaded(prev => ({ ...prev, [i]: false }));
        if (requested === i) setRequested(null);
        if (i === index) setCurrent(next);
      },
    };
  }
  function toggle() {
    setRequested(null);
    setPaused(playing);
  }
  return { index, requested, playing, running, select, toggle, neighbor, imageEvents, loaded };
}

export function PhotoReel({ views, label, hindi = false, hero = false, thumbnails = false, product = false }: { views: Photo[]; hindi?: boolean; label: string; hero?: boolean; thumbnails?: boolean; product?: boolean }) {
  const [focused, setFocused] = useState(false);
  const { index, requested, playing, select, toggle, neighbor, imageEvents, running, loaded } = useReel(views.length, product || focused);
  if (!views.length) return null;
  return (
    <figure aria-label={label} className={thumbnails ? "photo-reel min-w-0 herd-gallery" : "photo-reel min-w-0"}>
      <div className={hero ? "field-window" : "reel-window"}>
        {views.map((photo, i) => (
          <a key={photo.slot} href={farmImage(photo)} aria-hidden={i !== index}
            tabIndex={i === index ? 0 : -1} className="reel-frame" onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
            {(i === index || requested === i || loaded[i] === true) && <Image src={farmImage(photo, hero ? 1200 : 800)} alt={photo.description} unoptimized fill
              {...imageEvents(i)} {...((hero || product) && i === 0
                ? { preload: true }
                : { loading: requested === i ? "eager" as const : "lazy" as const, fetchPriority: "low" as const })}
              className={thumbnails ? "object-contain" : "object-cover"} />}
          </a>
        ))}
      </div>
      {product && views.length > 1 && <div className="grain-photos" role="group" aria-label={hindi ? "तस्वीर चुनें" : "Product photographs"}>
        <span aria-live="polite" aria-atomic="true">{views[index].description}</span>
        <div>
          {[-1, 1].map(step => <button key={step} type="button" disabled={neighbor(step) === index}
            aria-label={hindi ? (step < 0 ? "पिछली तस्वीर" : "अगली तस्वीर") : step < 0 ? "Previous photo" : "Next photo"}
            onClick={() => select(neighbor(step))}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d={step < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
            </svg>
          </button>)}
          <span aria-hidden="true">{index + 1} / {views.length}</span>
        </div>
      </div>}
      {thumbnails && views.length > 1 && (
        <div role="group" aria-label={hindi ? "गोवंश की तस्वीर चुनें" : "Choose a herd photograph"} className="mt-3 flex gap-3">
          {views.map((photo, i) => (
            <button key={photo.slot} type="button" onClick={() => select(i)}
              aria-label={photo.description} aria-pressed={index === i} disabled={loaded[i] === false}
              className="relative aspect-[4/3] min-h-11 cursor-pointer rounded-md bg-paper-raised aria-pressed:ring-2 aria-pressed:ring-green aria-pressed:ring-offset-2 flex-1">
              <Image src={farmImage(photo, 320)} alt="" unoptimized fill className="object-contain" />
            </button>
          ))}
        </div>
      )}
      {!product && views.length > 1 && <div aria-hidden="true" className="reel-track">
        {views.map((view, i) => <span key={view.slot}>
          {i === index && <i data-running={running} style={{ animationDuration: interval + "ms" }} />}
        </span>)}
      </div>}
      {(!product || views.length === 1) && <figcaption className={product ? "sr-only" : "reel-caption"}>
        {views.length > 1 && <span className="reel-count" aria-hidden="true">
          {String(index + 1).padStart(2, "0")} / {String(views.length).padStart(2, "0")}
        </span>}
        <span aria-live={playing ? "off" : "polite"} className="min-w-32 flex-1">{views[index].description}</span>
        {!product && views.length > 1 && <div className="reel-controls">
          <button type="button" onClick={toggle} aria-label={hindi ? (playing ? "तस्वीरें रोकें" : "तस्वीरें चलाएँ") : playing ? "Pause slideshow" : "Play slideshow"}>
            <svg aria-hidden="true" viewBox="0 0 20 20" width="17" fill="currentColor">
              <path d={playing ? "M5 3h3v14H5zm7 0h3v14h-3z" : "M5 3v14l12-7z"} />
            </svg>
          </button>
          {[-1,1].map(step => (
            <button type="button" key={step} aria-label={hindi ? (step < 0 ? "पिछली तस्वीर" : "अगली तस्वीर") : step < 0 ? "Previous farm photo" : "Next farm photo"}
              onClick={() => select(neighbor(step))}>
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={step < 0 ? "rotate-180" : ""}>
                <path d="M4 12h16m-7-7 7 7-7 7"/>
              </svg>
            </button>
          ))}
        </div>}
      </figcaption>}
    </figure>
  );
}
