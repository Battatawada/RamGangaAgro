"use client";
import { useState } from "react";
import { articleNumber, postalTrackingUrl } from "@/content/shipment";

export function Shipment({ tracking, hi }: {tracking: string; hi: boolean}) {
  const [copyResult, setCopyResult] = useState<"copied" | "manual">();
  const article = articleNumber(tracking);
  if (!article) return <p className="break-words">{hi ? "पार्सल" : "Shipment"} · {tracking}</p>;
  return <div className="shipment-detail">
    <p>{hi ? "इंडिया पोस्ट" : "India Post"} · <strong className="select-all">{article}</strong></p>
    <p className="mt-1 text-sm text-ink-muted" role="status">
      {copyResult === "manual"
        ? (hi ? "ऊपर दिया नंबर चुनकर कॉपी करें।" : "Select the number above to copy it manually.")
        : (hi ? "इंडिया पोस्ट पर यह नंबर पेस्ट करें और कैप्चा भरें।" : "Paste this number on India Post and enter the CAPTCHA to see tracking updates.")}
    </p>
    <div className="flex flex-wrap items-center gap-x-5 text-sm">
      <button className="text-link min-h-11 cursor-pointer" type="button" onClick={async()=>{
        try { await navigator.clipboard.writeText(article); setCopyResult("copied"); }
        catch { setCopyResult("manual"); }
      }}>{copyResult === "copied" ? (hi ? "कॉपी हो गया" : "Copied") : (hi ? "नंबर कॉपी करें" : "Copy number")}</button>
      <a className="text-link" target="_blank" rel="noopener noreferrer" href={postalTrackingUrl}>
        {hi ? "इंडिया पोस्ट पर ट्रैक करें" : "Track on India Post"} ↗
      </a>
    </div>
  </div>;
}
