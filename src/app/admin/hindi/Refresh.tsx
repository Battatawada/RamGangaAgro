"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function Refresh() {
  const router = useRouter();
  useEffect(() => {
    let attempts = 0;
    const id = setInterval(() => {
      if (!document.hidden) router.refresh();
      if (++attempts >= 60) clearInterval(id);
    }, 5000);
    return () => clearInterval(id);
  }, [router]);
  return <p role="status">Preparing a draft on the server. This page will refresh automatically.</p>;
}
