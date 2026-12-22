"use client";

import Image from "next/image";
import { useReel } from "./PhotoReel";
import { useRef, useState } from "react";

export function RiceGallery({ description, secondaryDescription, secondary = false, hindi = false }: {
  description: string;
  secondaryDescription?: string;
  secondary?: boolean;
  hindi?: boolean;
}) {
  const images = [
    { src: "/farm-photo/rice", title: hindi ? "खेत की असली तस्वीर" : "Farm photograph", alt: description },
    ...(secondary ? [{ src: "/farm-photo/grain", title: hindi ? "दूर से देखें" : "Wider view", alt: secondaryDescription ?? (hindi ? "रोशनी में थोड़ी दूर से दिखते रक्तशाली चावल के दाने।" : "A wider view of the rice in natural light") }] : []),
  ];
  const [expanded, setExpanded] = useState(false);
  const { index, select, playing, toggle, imageEvents } = useReel(images.length, expanded);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = images[index] ?? images[0];
  const enlarge = hindi ? "बड़ा देखें" : "Enlarge";
  const choices = secondary && (
    <div className="mt-4 grid grid-cols-2 gap-4">
      {images.map((item, i) => (
        <button type="button" key={item.src} aria-pressed={index === i}
          className="cursor-pointer text-left text-sm" onClick={() => select(i)}>
          <Image src={item.src} alt="" width={180} height={100} unoptimized
            className="mb-2 aspect-[3/1] w-full object-cover rounded-md" />
          <span className={i === index ? "font-semibold underline underline-offset-4" : ""}>{item.title}</span>
        </button>
      ))}
    </div>
  );
  return (
    <figure className="min-w-0">
      <button type="button" className="relative block w-full cursor-zoom-in"
        aria-label={enlarge + " · " + current.title} onClick={() => { setExpanded(true); dialog.current?.showModal(); }}>
        <span className="relative block aspect-[4/3] overflow-hidden rounded-sm">
          {images.map((item,i) => <Image key={item.src} src={item.src} alt={item.alt} aria-hidden={index !== i}
            {...imageEvents(i)} fill unoptimized loading="eager" className="reel-frame object-cover" />)}
        </span>
        <span className="absolute right-3 bottom-3 bg-paper px-3 py-2 text-sm text-green">{enlarge} ↗</span>
      </button>
      {choices}
      {secondary && <button type="button" onClick={toggle} className="float-right ml-3 min-h-11 cursor-pointer text-sm underline underline-offset-4">
        {hindi ? (playing ? "रोकें" : "चलाएँ") : (playing ? "Pause slideshow" : "Play slideshow")}
      </button>}
      <figcaption aria-live={playing ? "off" : "polite"} className="type-caption mt-4 text-ink-muted">
        {current.alt}
      </figcaption>
      <dialog ref={dialog} onClose={() => setExpanded(false)} aria-label={current.title} className="m-auto w-[min(94vw,64rem)] bg-paper p-4 text-ink backdrop:bg-black/75">
        <div className="mb-3 flex items-center justify-between gap-4">
          <span aria-live="polite">{current.title}</span>
          <button className="text-link cursor-pointer" type="button" onClick={() => dialog.current?.close()}>{hindi ? "बंद करें" : "Close"} ×</button>
        </div>
        <Image unoptimized src={current.src} alt={current.alt} width={1536} height={1024} loading="lazy" className="h-[52dvh] w-full object-contain" />
        {choices}
      </dialog>
    </figure>
  );
}
