import * as Sentry from "@sentry/nextjs";
import { monitoringPrivacy } from "@/lib/monitoring";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim();

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  tunnel: true,
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.1,
  ...monitoringPrivacy,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
