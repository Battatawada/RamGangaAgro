"use client";

import { useState } from "react";
import { rupees } from "@/content/bookings";

export function ConfirmPostage({ subtotal, pin, quote }: { quote: number | null; subtotal: number; pin: string }) {
  const [fee, setFee] = useState("");
  return (
    <div className="grid gap-3 rounded-lg bg-green-soft p-4 sm:col-span-3">
      {quote !== null && <p>India Post retail for {pin} with 100 g packing · <strong>{rupees(quote)}</strong></p>}
      <p>
        <a className="text-link" href="https://www.indiapost.gov.in/calculate-postage" target="_blank" rel="noopener noreferrer">
          Check India Post postage
        </a>{" "}
        from 325217 to {pin} with the packed weight and dimensions.
      </p>
      <label>
        Final delivery including tax (₹) · saved on confirmation
        <input className="field-input" type="number" name="postage" min="0" step="0.01"
          value={fee} onChange={(event) => setFee(event.target.value)} />
      </label>
      <strong aria-live="polite">
        {fee && Number(fee) >= 0
          ? "Confirm with the buyer · " + rupees(subtotal + Math.round(Number(fee) * 100))
          : "Grain subtotal · " + rupees(subtotal)}
      </strong>
    </div>
  );
}
