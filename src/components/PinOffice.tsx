"use client";

import { useEffect, useState } from "react";

// A PIN can cover several villages. Show a reference office without changing the address.
export function PinOffice({ pin, hi }: { pin: string; hi: boolean }) {
  const [office, setOffice] = useState<{ pin: string; name: string }>();
  useEffect(() => {
    if (!/^[1-8]\d{5}$/.test(pin)) return;
    const controller = new AbortController();
    fetch("/postal/" + pin[0] + ".json", { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!controller.signal.aborted && typeof data?.[pin] === "string") setOffice({pin, name:data[pin]});
      })
      .catch(() => { /* The directory is optional. Postage remains available. */ });
    return () => controller.abort();
  }, [pin]);

  return <div className="postal-place">
    <span aria-live="polite">{office?.pin === pin && <>
      {hi ? "इस पिन का एक डाकघर" : "Post office in this PIN"} · <bdi lang="en">{office.name}</bdi>
    </>}</span>
    <a href="https://www.indiapost.gov.in/locate-postoffice" target="_blank" rel="noopener noreferrer">
      {hi ? "डाकघर खोजें" : "Find a post office"} ↗
    </a>
  </div>;
}
