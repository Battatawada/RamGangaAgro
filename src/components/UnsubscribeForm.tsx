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
          {hindi ? (pending ? "भेज रहे हैं…" : "यह पता हटाएँ") : pending ? "Sending…" : "Remove this address"}
        </button>
      </div>

      {/* The same sentence for every address, listed or not. */}
      <p aria-live="polite" className="empty:hidden">
        {state && (hindi ? state.ok ? "यदि यह पता सूची में था, तो उसे हटा दिया गया है।" : "अनुरोध पूरा नहीं हुआ। कुछ समय बाद फिर कोशिश करें।" : state.message)}
      </p>
    </form>
  );
}
