import type { Event } from "@sentry/nextjs";
import { isPrivateRoute } from "./private-routes";

function safeLocation(value: string) {
  try {
    const { pathname } = new URL(value, "https://rgagro.me");
    return isPrivateRoute(pathname) ? "/[private]" : pathname;
  } catch {
    return "/[unknown]";
  }
}

// Keep stack traces and timing data without retaining form bodies or receipt URLs.
export function sanitizeEvent<T extends Event>(event: T): T {
  const url = event.request?.url ??
    (typeof window === "undefined" ? undefined : window.location.pathname);
  const location = url && safeLocation(url);
  const privateTransaction = event.transaction && isPrivateRoute(event.transaction.replace(/^[A-Z]+ /, ""));
  delete event.user;
  delete event.extra;
  delete event.breadcrumbs;
  if (event.request) event.request = { method: event.request.method, url: location };
  if (location === "/[private]" || privateTransaction) {
    event.transaction = "/[private]";
    delete event.spans;
    delete event.contexts;
    delete event.message;
    for (const error of event.exception?.values ?? []) error.value = "Private page error";
  } else {
    for (const span of event.spans ?? []) {
      if (span.op?.startsWith("http") || span.op?.startsWith("resource") || span.op?.startsWith("db")) {
        span.description = span.op;
        span.data = {};
      }
    }
  }
  return event;
}

export const monitoringPrivacy = {
  sendDefaultPii: false,
  // The streaming SDK sends spans before beforeSendTransaction can redact them.
  traceLifecycle: "static" as const,
  beforeSend: sanitizeEvent,
  beforeSendTransaction<T extends Event>(event: T) {
    const clean = sanitizeEvent(event);
    return clean.transaction === "/[private]" ? null : clean;
  },
};
