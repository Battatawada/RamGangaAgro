import { hindiNav } from "@/content/language";
import { LanguageSwitch } from "./LanguageSwitch";
import { Brand } from "@/components/Brand";
import Link from "next/link";
import { HeaderAuth } from "@/components/HeaderAuth";
import { MobileMenu } from "@/components/MobileMenu";
import { NavLinks } from "@/components/NavLinks";
import { primaryNav } from "@/content/site";
import { cartItemCount } from "@/server/cart-cookie";
import { flags } from "@/server/flags";

export async function SiteHeader({ hindi = false }: { hindi?: boolean }) {
  const links = hindi ? hindiNav(primaryNav) : primaryNav.filter((link) => !link.flag || flags[link.flag]);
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
        <span>{hindi ? "मामोनी, राजस्थान से सीधे आपके घर" : "From our farm in Mamoni, Rajasthan"}</span>
        <Link href={(hindi ? "/hi" : "") + "/book?track=1"}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/></svg>
          {hindi ? "बुकिंग देखें" : "Track booking"}
        </Link>
      </div>
    </div>
    <header className="sticky top-0 z-30 border-b border-line bg-paper-raised">
      <div className="container-page flex h-[70px] lg:h-[84px] items-center justify-between gap-1 lg:gap-4">
        <Link href={hindi ? "/hi" : "/"} className="flex items-center no-underline"><Brand hindi={hindi} /></Link>
        <div className="flex items-center gap-2 xl:gap-4">
          <NavLinks hindi={hindi} links={links} cartCount={cartCount} />
          <LanguageSwitch />
          {flags.ACCOUNTS_ENABLED ? <HeaderAuth /> : null}
          <Link href={hindi ? "/hi/wholesale" : "/wholesale"} className="btn btn-primary rounded-full hidden lg:inline-flex">{hindi ? "थोक ख़रीद" : "Wholesale"}</Link>
          <MobileMenu hindi={hindi} links={links} cartCount={cartCount} />
        </div>
      </div>
    </header>
    </>
  );
}
