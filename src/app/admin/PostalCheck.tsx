"use client";

import { useActionState } from "react";

export function PostalCheck({ check }: { check: (previous: string, data: FormData) => Promise<string> }) {
  const [message, submit, busy] = useActionState(check, "");
  const [rates, quote, quoting] = useActionState(check, "");
  return (
    <>
      <form action={quote} className="mt-4 grid gap-3">
        <label>Destination PIN
          <input required className="field-input" name="pin" inputMode="numeric" maxLength={6} pattern="[1-8][0-9]{5}" defaultValue="302001" />
        </label>
        <p className="text-sm">From 325217, including 100 g for packaging. Test dimensions are 20 × 15 × 5 cm for 500 g and 24 × 17 × 6 cm for 1 kg.</p>
        <label>Sandbox service
          <select className="field-input" name="service">
            <option value="parcel">Parcel rates</option>
            <option value="speed">Speed Post rates</option>
            <option value="offices">Post offices for this PIN</option>
          </select>
        </label>
        <button disabled={quoting} className="btn btn-secondary">{quoting ? "Checking…" : "Check destination"}</button>
        <p role="status" className="whitespace-pre-line text-sm tabular-nums">{rates}</p>
        <a className="text-link text-sm" href="https://www.indiapost.gov.in/calculate-postage" target="_blank" rel="noopener noreferrer">
          Verify the packed parcel in India Post’s retail calculator ↗
        </a>
      </form>
      <form action={submit} className="mt-3 grid gap-3">
        <label>India Post test article numbers
          <input required className="field-input" name="article" maxLength={160} defaultValue="RM019388105IN" />
        </label>
        <p className="text-sm">Enter one number or up to ten separated by commas. Use test numbers only. This never updates a booking.</p>
        <button disabled={busy} className="btn btn-secondary">{busy ? "Checking…" : "Check test tracking"}</button>
        <p role="status" className="whitespace-pre-line text-sm">{message}</p>
      </form>
    </>
  );
}
