"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function Refresh() {
  const router = useRouter();
  useEffect(() => {
    let attempts = 0;
    const id = setInterval(() => {
      if (document.hidden) return;
      router.refresh();
      if (++attempts >= 60) clearInterval(id);
    }, 5000);
    return () => clearInterval(id);
  }, [router]);
  return <p role="status" className="my-5 border-l-2 border-grain bg-paper p-4 text-base text-green">Preparing a private Hindi draft. This page will update automatically.</p>;
}
