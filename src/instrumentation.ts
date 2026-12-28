import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.PAYU_LIVE_CLIENT_ID) {
    const { canReconcile } = await import("./server/payments/payu-live");
    if (canReconcile()) {
      const { sweepOrders } = await import("./server/payments/paid-orders");
      const tick = async () => {
        try { await sweepOrders(); }
        catch { console.error("PayU reconciliation deferred"); }
        finally { setTimeout(tick, 60000).unref(); }
      };
      setTimeout(tick, 10000).unref();
    }
  }
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN?.trim()) return;

  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

export const onRequestError = Sentry.captureRequestError;
