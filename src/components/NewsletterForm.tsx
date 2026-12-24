"use client";

import { hindiValidation } from "./hindi-validation";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";
import { trackEvent } from "@/components/Analytics";
import { newsletterAction } from "@/server/actions";
import type { ActionResult } from "@/server/actions/result";

export function NewsletterForm({
  hindi = false,
  source,
  redirectTo = hindi ? "/hi/follow" : "/follow",
  submitLabel = hindi ? "फ़सल की ख़बर पाएँ" : "Join the harvest waitlist",
}: {
  hindi?: boolean;
  source: string;
  redirectTo?: string;
  submitLabel?: string;
}) {
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    newsletterAction,
    null,
  );

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      trackEvent("newsletter_signup", { source });
      router.push(redirectTo);
      return;
    }
    if (state.fieldErrors?.email) emailRef.current?.focus();
    else if (state.fieldErrors?.consent) consentRef.current?.focus();
  }, [state, router, redirectTo, source]);

  const emailError = state && !state.ok ? state.fieldErrors?.email : undefined;
  const consentError = state && !state.ok ? state.fieldErrors?.consent : undefined;

  return (
    <form {...(hindi ? hindiValidation : {})} action={formAction} className="grid gap-4">
      <input type="hidden" name="source" value={source} />

      <div>
        <label className="field-label" htmlFor={`newsletter-email-${source}`}>
          {hindi ? "ईमेल" : "Email"}
        </label>
        <input
          ref={emailRef}
          id={`newsletter-email-${source}`}
          name="email"
          type="email"
          autoComplete="email"
          required
          className="field-input"
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? `newsletter-email-error-${source}` : undefined}
        />
        {emailError ? (
          <p className="field-error" id={`newsletter-email-error-${source}`}>
            {hindi ? "सही ईमेल पता लिखें।" : emailError}
          </p>
        ) : null}
      </div>

      <div className="flex items-start gap-3">
        <input
          ref={consentRef}
          id={`newsletter-consent-${source}`}
          name="consent"
          type="checkbox"
          required
          className="mt-1 h-5 w-5 shrink-0"
          aria-invalid={consentError ? true : undefined}
          aria-describedby={
            consentError ? `newsletter-consent-error-${source}` : undefined
          }
        />
        <label
          className="text-sm text-ink-muted"
          htmlFor={`newsletter-consent-${source}`}
        >
          {hindi ? "नई फ़सल का रक्तशाली चावल या गेहूँ उपलब्ध होने पर मुझे एक बार ईमेल भेजें। ईमेल कभी भी बंद किए जा सकते हैं।" : "Email me once when the next harvest of Raktshali rice or wheat is available. I can unsubscribe any time."}
        </label>
      </div>
      {consentError ? (
        <p className="field-error" id={`newsletter-consent-error-${source}`}>
          {hindi ? "ईमेल पाने के लिए इस खाने पर निशान लगाएँ।" : consentError}
        </p>
      ) : null}

      {/* Honeypot. Hidden from everyone, including assistive technology. */}
      <input type="text" name="company" hidden defaultValue="" />

      <div>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? (hindi ? "भेज रहे हैं…" : "Sending…") : submitLabel}
        </button>
      </div>

      <p aria-live="polite" className="field-error empty:hidden">
        {state && !state.ok && (hindi ? "अभी आपका ईमेल पता दर्ज नहीं हो सका। पता जाँचें और थोड़ी देर बाद फिर कोशिश करें।" : state.message)}
      </p>

      <p className="text-sm text-ink-muted">
        <Link href={hindi ? "/hi/privacy" : "/privacy"} className="text-link">
          {hindi ? "हम आपके ईमेल पते का इस्तेमाल कैसे करते हैं" : "How the farm handles your address"}
        </Link>
      </p>
    </form>
  );
}
