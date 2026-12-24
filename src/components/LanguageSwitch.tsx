"use client";

import { usePathname } from "next/navigation";
import { alternatePage } from "@/content/language";

export function LanguageSwitch() {
  const path = usePathname();
  const href = alternatePage(path);
  if (!href) return null;
  const hindi = href.startsWith("/hi");
  const label = hindi ? "हिन्दी में देखें" : "View in English";
  // A full navigation also updates the root document language and server layout.
  return (
    <a href={href} lang={hindi ? "hi" : "en"} hrefLang={hindi ? "hi" : "en"}
      aria-label={label} title={label}
      className="inline-grid size-11 shrink-0 place-items-center rounded-full hover:bg-current/10 active:scale-[0.96]"
      onClick={event => { event.currentTarget.href = href + location.search + location.hash; }}>
      <svg aria-hidden="true" width="25" height="25" viewBox="0 0 26 26" fill="none"
        stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 13 6 3l4 10M3.3 10h5.4M14 5h7l-2.5-2.5M12 21H5l2.5 2.5" />
        <path d="M14 13c4-2 6 3 1.5 4 5-.8 4 7-1.5 4M18.5 17H22m0-5v11m-2-11h4" />
      </svg>
    </a>
  );
}
