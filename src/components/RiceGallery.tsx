"use client";

import Image from "next/image";
import { useRef, useState } from "react";

export function RiceGallery({ description, secondary = false, hindi = false }: {
  description: string;
  secondary?: boolean;
  hindi?: boolean;
}) {
  const images = [
    { src: "/farm-photo/rice", title: hindi ? "खेत की असली तस्वीर" : "Farm photograph", alt: hindi ? "रक्तशाली चावल के दाने" : description },
    ...(secondary ? [{ src: "/farm-photo/grain", title: hindi ? "दूसरी तस्वीर" : "Wider view", alt: hindi ? "चावल के दानों की दूसरी तस्वीर" : "A wider view of the rice in natural light" }] : []),
    { src: "/raktshali-bowl.webp", title: hindi ? "कटोरी · एआई चित्र" : "Bowl · AI illustration", alt: hindi ? "मिट्टी की कटोरी में चावल का एआई चित्र" : "AI illustration of Raktshali grains in a clay bowl" },
    { src: "/raktshali-scoop.webp", title: hindi ? "चम्मच · एआई चित्र" : "Spoon · AI illustration", alt: hindi ? "लकड़ी के चम्मच में चावल का एआई चित्र" : "AI illustration of Raktshali grains on a wooden spoon" },
  ];
  const [index, select] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = images[index] ?? images[0];
  const real = current.src.startsWith("/farm-photo/");
  const enlarge = hindi ? "बड़ा देखें" : "Enlarge";
  const choices = (
    <div className={secondary ? "mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4" : "mt-4 grid grid-cols-3 gap-3"}>
      {images.map((item, i) => (
        <button type="button" key={item.src} aria-pressed={index === i}
          className="cursor-pointer text-left text-sm" onClick={() => select(i)}>
          <Image src={item.src} alt="" width={180} height={100} unoptimized={item.src.startsWith("/farm-photo/")}
            className="mb-2 aspect-[2/1] w-full object-cover" />
          <span className={i === index ? "font-semibold underline underline-offset-4" : ""}>{item.title}</span>
        </button>
      ))}
    </div>
  );
  return (
    <figure className="min-w-0">
      <button type="button" className="relative block w-full cursor-zoom-in"
        aria-label={enlarge + " · " + current.title} onClick={() => dialog.current?.showModal()}>
        <Image src={current.src} alt={current.alt} width={900} height={675} unoptimized={real}
          sizes="(min-width: 1024px) 46vw, 95vw" className="aspect-[4/3] w-full object-cover" />
        <span className="absolute right-3 bottom-3 bg-paper px-3 py-2 text-sm text-green">{enlarge} ↗</span>
      </button>
      {choices}
      <figcaption aria-live="polite" className="type-caption mt-4 text-ink-muted">
        {real ? current.alt : hindi ? "खेत की तस्वीर के आधार पर एआई से बनाया गया चित्र।" : "AI illustration based on the farm photograph. See the first image for the actual grain."}
      </figcaption>
      <dialog ref={dialog} aria-label={current.title} className="m-auto w-[min(94vw,64rem)] bg-paper p-4 text-ink backdrop:bg-black/75">
        <div className="mb-3 flex items-center justify-between gap-4">
          <span aria-live="polite">{current.title}</span>
          <button className="text-link cursor-pointer" type="button" onClick={() => dialog.current?.close()}>{hindi ? "बंद करें" : "Close"} ×</button>
        </div>
        <Image unoptimized src={current.src} alt={current.alt} width={1536} height={1024} loading="lazy" className="h-[58dvh] w-full object-contain" />
        {choices}
      </dialog>
    </figure>
  );
}
