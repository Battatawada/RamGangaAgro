"use client";

import { hindiValidation } from "./hindi-validation";

import type { ReactNode } from "react";
import { useActionState, useEffect, useRef } from "react";
import { trackEvent } from "@/components/Analytics";
import { wholesaleAction } from "@/server/actions";
import type { ActionResult } from "@/server/actions/result";

export function WholesaleForm({ hindi = false, minimum, gstRequired, product = "" }: { hindi?: boolean; product?: string; minimum: number; gstRequired: boolean }) {
  const nameRef = useRef<HTMLInputElement>(null);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    wholesaleAction,
    null,
  );

  useEffect(() => {
    if (state?.ok) trackEvent("contact_submit", { form: "wholesale" });
  }, [state]);

  if (state?.ok) {
    return (
      <div role="status" className="surface p-8">
        <p className="type-h3">{hindi ? "आपकी पूछताछ मिल गई है।" : "Enquiry received."}</p>
        <p className="mt-4 text-ink-muted">
          {hindi ? "उपलब्धता और शर्तों की जानकारी हम आपको ईमेल से दे सकते हैं।" : "The farm can reply to your email with availability and terms."}
        </p>
      </div>
    );
  }

  const errors = { ...((state && !state.ok && state.fieldErrors) || {}) };
  if (hindi) {
    const hints: Record<string, string> = {
      name: "अपना नाम लिखें।", phone: "सही फ़ोन नंबर दें।", email: "सही ईमेल पता दें।",
      company: "फ़र्म का नाम लिखें।", product: "फ़सल चुनें।", gstin: "सही जीएसटीआईएन लिखें।",
      quantityKg: "मात्रा पूरे किलो में लिखें। न्यूनतम मात्रा " + minimum + " किलो है।",
      destination: "शहर, राज्य और पिन कोड दें।", requirements: "अपनी ज़रूरत 800 अक्षरों तक लिखें।",
    };
    for (const key of Object.keys(errors)) errors[key] = hints[key] ?? "यह जानकारी जाँचें।";
  }

  return (
    <form {...(hindi ? hindiValidation : {})} action={formAction} className="quote-fields grid gap-5">
      <h3 className="type-h3">{hindi ? "खरीदार की जानकारी" : "Buyer details"}</h3>
      <FieldBlock label={hindi ? "आपका नाम" : "Your name"} error={errors.name} id="wholesale-name">
        <input
          ref={nameRef}
          id="wholesale-name"
          name="name"
          required
          className="field-input"
          autoComplete="name"
        />
      </FieldBlock>

      <FieldBlock label={hindi ? "ईमेल" : "Email"} error={errors.email} id="wholesale-email">
        <input id="wholesale-email" name="email" type="email" required className="field-input" />
      </FieldBlock>

      <FieldBlock label={hindi ? "फ़ोन" : "Phone"} error={errors.phone} id="wholesale-phone">
        <input id="wholesale-phone" name="phone" type="tel" required className="field-input" />
      </FieldBlock>

      <FieldBlock label={hindi ? "फ़र्म का नाम" : "Company"} error={errors.company} id="wholesale-company">
        <input id="wholesale-company" name="company" required className="field-input" />
      </FieldBlock>

      <h3 className="type-h3 mt-3">{hindi ? "अनाज और डिलीवरी" : "Grain and delivery"}</h3>
      <FieldBlock label={hindi ? "फ़सल" : "Product"} error={errors.product} id="wholesale-product">
        <select id="wholesale-product" name="product" required className="field-input" defaultValue={product}>
          <option value="" disabled>
            {hindi ? "चुनें" : "Choose"}
          </option>
          <option value="raktshali-rice">{hindi ? "रक्तशाली चावल" : "Raktshali rice"}</option>
          <option value="wheat">{hindi ? "गेहूँ" : "Wheat"}</option>
        </select>
      </FieldBlock>

      <FieldBlock label={hindi ? "मात्रा (किलो में)" : "Quantity (kg)"} error={errors.quantityKg} id="wholesale-qty">
        <input
          id="wholesale-qty"
          name="quantityKg"
          type="number"
          min={minimum}
          step={1}
          required
          className="field-input"
        />
      </FieldBlock>

      <FieldBlock label={hindi ? "डिलीवरी का शहर, राज्य और पिन कोड" : "Delivery town, state and PIN code"} error={errors.destination} id="wholesale-dest">
        <input id="wholesale-dest" name="destination" required className="field-input" />
      </FieldBlock>

      <FieldBlock label={hindi ? "आपकी ज़रूरतें (वैकल्पिक)" : "Buyer requirements (optional)"} error={errors.requirements} id="wholesale-requirements">
        <textarea id="wholesale-requirements" name="requirements" rows={4} maxLength={800}
          placeholder={hindi ? "बोरी का वज़न, मिलिंग, मासिक मात्रा और डिलीवरी की तारीख़" : "Preferred bag size, milling, monthly volume and delivery date"} className="field-input" />
      </FieldBlock>

      <FieldBlock label={hindi ? (gstRequired ? "जीएसटीआईएन" : "जीएसटीआईएन (वैकल्पिक)") : gstRequired ? "GSTIN" : "GSTIN (optional)"} error={errors.gstin} id="wholesale-gstin">
        <input id="wholesale-gstin" name="gstin" required={gstRequired} className="field-input" maxLength={15} />
      </FieldBlock>

      <div className="flex items-start gap-3">
        <input id="wholesale-sample" name="sample" type="checkbox" value="on" className="mt-1 h-5 w-5" />
        <label htmlFor="wholesale-sample" className="text-sm text-ink-muted">
          {hindi ? "नमूना उपलब्ध होने पर मुझे भी भेजें।" : "I would like a sample when the farm can offer one."}
        </label>
      </div>

      <input type="text" name="website" hidden defaultValue="" readOnly tabIndex={-1} />

      <button type="submit" className="btn btn-primary" disabled={pending}>
        {hindi ? (pending ? "भेज रहे हैं…" : "भाव पूछें") : pending ? "Sending…" : "Request quote"}
      </button>

      <p aria-live="polite" className="field-error empty:hidden">
        {state && !state.ok && (hindi ? "अनुरोध नहीं भेजा गया। जानकारी जाँचें और कुछ समय बाद फिर कोशिश करें।" : state.message)}
      </p>
    </form>
  );
}

function FieldBlock({
  label,
  error,
  id,
  children,
}: {
  label: string;
  error?: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}