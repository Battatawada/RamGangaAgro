import type { SyntheticEvent } from "react";

function field(event: SyntheticEvent) {
  const target = event.target;
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement) return target;
}

// Native validation otherwise uses the browser's UI language.
export const hindiValidation = {
  onInput(event: SyntheticEvent) { field(event)?.setCustomValidity(""); },
  onInvalid(event: SyntheticEvent) {
    const input = field(event);
    if (!input) return;
    const { valueMissing, typeMismatch, tooShort, rangeUnderflow, stepMismatch } = input.validity;
    let message = "कृपया सही जानकारी भरें।";
    if (valueMissing) message = input.type === "checkbox" ? "आगे बढ़ने के लिए इस खाने पर निशान लगाएँ।" : "कृपया यह जानकारी भरें।";
    else if (typeMismatch && input.type === "email") message = "सही ईमेल पता लिखें।";
    else if (tooShort && "minLength" in input) message = `कम से कम ${input.minLength} अक्षर लिखें।`;
    else if ((rangeUnderflow || stepMismatch) && "min" in input) message = `मात्रा पूरे किलो में लिखें। कम से कम ${input.min} किलो होना चाहिए।`;
    input.setCustomValidity(message);
  },
};
