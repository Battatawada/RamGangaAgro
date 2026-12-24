"use client";

import { hindiValidation } from "./hindi-validation";

import { useActionState } from "react";
import { unsubscribeAction } from "@/server/actions";
import type { ActionResult } from "@/server/actions/result";

export function UnsubscribeForm({ hindi = false }: { hindi?: boolean }) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    unsubscribeAction,
    null,
  );

  return (
    <form {...(hindi ? hindiValidation : {})} action={formAction} className="grid max-w-[28rem] gap-4">
      <div>
        <label className="field-label" htmlFor="unsubscribe-email">
          {hindi ? "ईमेल" : "Email"}
        </label>
        <input
          id="unsubscribe-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          className="field-input"
        />
      </div>

      <div>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {hindi ? (pending ? "भेज रहे हैं…" : "ईमेल बंद करें") : pending ? "Sending…" : "Remove this address"}
        </button>
      </div>

      {/* The same sentence for every address, listed or not. */}
      <p aria-live="polite" className="empty:hidden">
        {state && (hindi ? state.ok ? "अगर यह पता हमारी सूची में था, तो अब इस पर फ़सल के ईमेल नहीं आएँगे।" : "अभी यह बदलाव नहीं हो सका। थोड़ी देर बाद फिर कोशिश करें।" : state.message)}
      </p>
    </form>
  );
}
