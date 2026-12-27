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


  const base = hindi ? "/hi" : "";
  const track = {href:base + "/book?track=1", label:hindi ? "बुकिंग देखें" : "Track booking"};
  const account = {href:base + "/account",label:hindi ? "मेरा खाता" : "My account"};
  const desktop = links.filter(l => l.href !== base + "/book" && l.href !== account.href);
  const menu = [...desktop,{href:base+"/wholesale",label:hindi ? "थोक ख़रीद" : "Wholesale"}];
  return (
    <header className="site-masthead sticky top-0 z-30">
      <div className="mast-inner">
        <Link href={base || "/"} className="farm-name"><Brand hindi={hindi} /></Link>
        <NavLinks hindi={hindi} links={menu} cartCount={cartCount} />
        <div className="mast-tools">
          <LanguageSwitch />
          <Link href={track.href} className="mast-icon" aria-label={track.label} title={track.label}>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/></svg>
          </Link>
          {flags.ACCOUNTS_ENABLED && <Link className="mast-icon" href={account.href} prefetch={false} aria-label={account.label} title={account.label}>
            <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
          </Link>}
          <Link className="mast-shop" href={base+"/book"}>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 7h14l1.5 14h-17zM9 10V6a3 3 0 0 1 6 0v4"/></svg>
            <span>{hindi ? "दुकान" : "Shop"}</span>
          </Link>
          <MobileMenu hindi={hindi} links={[...links.filter(l=>l.href !== account.href),track,...(flags.ACCOUNTS_ENABLED?[account]:[])]} cartCount={cartCount} />
        </div>
      </div>
    </header>
  );
}
