import * as Sentry from "@sentry/nextjs";
import { monitoringPrivacy } from "@/lib/monitoring";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim();

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  // Send directly to Sentry. Proxying envelopes through Vercel caused 300s timeouts.
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.1,
  ...monitoringPrivacy,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
