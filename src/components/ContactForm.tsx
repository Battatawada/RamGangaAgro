"use client";

import { hindiValidation } from "./hindi-validation";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { trackEvent } from "@/components/Analytics";
import { contactAction } from "@/server/actions";
import { messages, type ActionResult } from "@/server/actions/result";

export function ContactForm({ hindi = false }: { hindi?: boolean }) {
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    contactAction,
    null,
  );

  useEffect(() => {
    if (state?.ok) trackEvent("contact_submit");
  }, [state]);

  useEffect(() => {
    if (!state || state.ok) return;
    if (state.fieldErrors?.name) nameRef.current?.focus();
    else if (state.fieldErrors?.email) emailRef.current?.focus();
    else if (state.fieldErrors?.message) messageRef.current?.focus();
  }, [state]);

  if (state?.ok) {
    return (
      <div role="status" className="surface p-8">
        <p className="type-h3">{hindi ? "आपका संदेश मिल गया है।" : "Your note has been received."}</p>
        <p className="mt-4 text-ink-muted">
          {hindi ? "हम आपके संदेश का जवाब इसी ईमेल पते पर दे सकते हैं।" : "The farm can reply to the email address you provided."}
        </p>
        <p className="mt-4">
          <Link href={hindi ? "/hi" : "/"} className="text-link">
            {hindi ? "मुख्य पृष्ठ" : "Back to the farm"}
          </Link>
        </p>
      </div>
    );
  }

  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  return (
    <form {...(hindi ? hindiValidation : {})} action={formAction} className="grid max-w-[40rem] gap-5">
      <div>
        <label className="field-label" htmlFor="contact-name">
          {hindi ? "नाम" : "Name"}
        </label>
        <input
          ref={nameRef}
          id="contact-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          maxLength={80}
          className="field-input"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "contact-name-error" : undefined}
        />
        {errors.name ? (
          <p className="field-error" id="contact-name-error">
            {hindi ? "अपना नाम लिखें।" : errors.name}
          </p>
        ) : null}
      </div>

      <div>
        <label className="field-label" htmlFor="contact-email">
          {hindi ? "ईमेल" : "Email"}
        </label>
        <input
          ref={emailRef}
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          className="field-input"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "contact-email-error" : undefined}
        />
        {errors.email ? (
          <p className="field-error" id="contact-email-error">
            {hindi ? "सही ईमेल पता लिखें।" : errors.email}
          </p>
        ) : null}
      </div>

      <div>
        <label className="field-label" htmlFor="contact-message">
          {hindi ? "संदेश (कम से कम 10 अक्षर)" : "Message"}
        </label>
        <textarea
          ref={messageRef}
          id="contact-message"
          name="message"
          required
          rows={7}
          minLength={10}
          maxLength={2000}
          className="field-input"
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
        />
        {errors.message ? (
          <p className="field-error" id="contact-message-error">
            {hindi ? "10 से 2000 अक्षरों का संदेश लिखें।" : errors.message}
          </p>
        ) : null}
      </div>

      {/* Honeypot. Hidden from everyone, including assistive technology. */}
      <input type="text" name="company" hidden defaultValue="" />

      <div>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {hindi ? (pending ? "भेज रहे हैं…" : "संदेश भेजें") : (pending ? "Sending…" : "Send")}
        </button>
      </div>

      <p aria-live="polite" className="field-error empty:hidden">
        {state && !state.ok && (hindi
          ? state.message === messages.contactTooMany
            ? "थोड़ी देर बाद फिर कोशिश करें।"
            : "आपका संदेश नहीं जा सका। भरी हुई जानकारी जाँचें और फिर कोशिश करें।"
          : state.message)}
      </p>

      <p className="text-sm text-ink-muted">
        <Link href={hindi ? "/hi/privacy" : "/privacy"} className="text-link">
          {hindi ? "गोपनीयता नीति" : "What the farm does with this note"}
        </Link>
      </p>
    </form>
  );
}
