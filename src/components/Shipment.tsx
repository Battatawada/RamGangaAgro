"use client";
import { useState } from "react";
import { articleNumber, postalTrackingUrl } from "@/content/shipment";

export function Shipment({ tracking, hi }: {tracking: string; hi: boolean}) {
  const [copied,setCopied] = useState(false);
  const article = articleNumber(tracking);
  if (!article) return <p className="break-words">{hi ? "पार्सल" : "Shipment"} · {tracking}</p>;
  return <div className="shipment-detail">
    <p>{hi ? "इंडिया पोस्ट" : "India Post"} · <strong className="select-all">{article}</strong></p>
    <div className="flex flex-wrap items-center gap-x-5 text-sm">
      <button className="text-link min-h-11 cursor-pointer" type="button" onClick={async()=>{
        try { await navigator.clipboard.writeText(article); setCopied(true); }
        catch { setCopied(false); }
      }}>{copied ? (hi ? "कॉपी हो गया" : "Copied") : (hi ? "नंबर कॉपी करें" : "Copy number")}</button>
      <a className="text-link" target="_blank" rel="noopener noreferrer" href={postalTrackingUrl}>
        {hi ? "इंडिया पोस्ट पर ट्रैक करें" : "Track on India Post"} ↗
      </a>
    </div>
  </div>;
}
