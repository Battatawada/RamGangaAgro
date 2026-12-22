"use client";

import { usePathname } from "next/navigation";
import { alternatePage } from "@/content/language";

export function LanguageSwitch() {
  const path = usePathname();
  const href = alternatePage(path);
  if (!href) return null;
  const hindi = href.startsWith("/hi");
  // A full navigation also updates the root document language and server layout.
  return (
    <a href={href} lang={hindi ? "hi" : "en"} hrefLang={hindi ? "hi" : "en"}
      className="text-link inline-flex min-h-11 items-center text-sm"
      onClick={event => { event.currentTarget.href = href + location.search + location.hash; }}>
      {hindi ? "हिन्दी" : "English"}
    </a>
  );
}
