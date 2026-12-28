"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// The server verifies the invoice independently. Refresh the view without resubmitting a payment.
export function RefreshStatus() {
  const router = useRouter();
  useEffect(() => {
    let remaining = 12;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
      if (--remaining === 0) clearInterval(timer);
    }, 10000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
