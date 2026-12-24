import { hindiNav } from "@/content/language";
import { LanguageSwitch } from "./LanguageSwitch";
import { Brand } from "@/components/Brand";
import Link from "next/link";
import { MobileMenu } from "@/components/MobileMenu";
import { NavLinks } from "@/components/NavLinks";
import { primaryNav } from "@/content/site";
import { cartItemCount } from "@/server/cart-cookie";
import { flags } from "@/server/flags";

export async function SiteHeader({ hindi = false }: { hindi?: boolean }) {
  const links = hindi ? hindiNav(primaryNav) : primaryNav.filter((link) =>
    link.href !== "/account" && (!link.flag || flags[link.flag]));
  let cartCount = 0;
  if (flags.CHECKOUT_ENABLED) {
    try {
      cartCount = await cartItemCount();
    } catch {
      cartCount = 0;
    }
  }

  return (
    <>
    <div className="farm-service print:hidden">
      <div className="container-page flex items-center justify-between gap-3">
        <span>{hindi ? "मामोनी, राजस्थान" : "Mamoni, Rajasthan"}</span>
        <div className="flex items-center gap-3 sm:gap-6">
        <Link href={(hindi ? "/hi" : "") + "/book?track=1"}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/></svg>
          {hindi ? "बुकिंग देखें" : "Track booking"}
        </Link>
        {flags.ACCOUNTS_ENABLED && <Link href={hindi ? "/hi/account" : "/account"} prefetch={false}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
          {hindi ? "मेरा खाता" : "My account"}
        </Link>}
        </div>
      </div>
    </div>
    <header className="site-masthead sticky top-0 z-30 border-b border-line bg-paper-raised">
      <div className="container-page flex h-[70px] lg:h-[84px] items-center justify-between gap-1 lg:gap-4">
        <Link href={hindi ? "/hi" : "/"} className="flex items-center no-underline"><Brand hindi={hindi} /></Link>
        <div className="flex items-center gap-2 xl:gap-4">
          <NavLinks hindi={hindi} links={links} cartCount={cartCount} />
          <Link className="mobile-shop lg:hidden" aria-label={hindi ? "दुकान" : "Shop"} href={hindi ? "/hi/book" : "/book"}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinejoin="round">
              <path d="M5 7h14l1.5 14h-17zM9 10V6a3 3 0 0 1 6 0v4"/>
            </svg>
          </Link>
          <LanguageSwitch />
          <Link href={hindi ? "/hi/wholesale" : "/wholesale"} className="hidden min-h-11 items-center gap-2 border-l border-line-strong pl-4 font-semibold text-green lg:inline-flex">{hindi ? "थोक ख़रीद" : "Wholesale"} <span aria-hidden="true">↗</span></Link>
          <MobileMenu hindi={hindi} links={links} cartCount={cartCount} />
        </div>
      </div>
    </header>
    </>
  );
}
