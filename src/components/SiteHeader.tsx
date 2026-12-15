import { Brand } from "@/components/Brand";
import Link from "next/link";
import { HeaderAuth } from "@/components/HeaderAuth";
import { MobileMenu } from "@/components/MobileMenu";
import { NavLinks } from "@/components/NavLinks";
import { primaryNav } from "@/content/site";
import { cartItemCount } from "@/server/cart-cookie";
import { flags } from "@/server/flags";

export async function SiteHeader() {
  const links = primaryNav.filter((link) => !link.flag || flags[link.flag]);
  let cartCount = 0;
  if (flags.CHECKOUT_ENABLED) {
    try {
      cartCount = await cartItemCount();
    } catch {
      cartCount = 0;
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper-raised">
      <div className="container-page flex h-[70px] lg:h-[84px] items-center justify-between gap-4 lg:gap-6">
        <Link href="/" className="flex items-center no-underline"><Brand /></Link>
        <div className="flex items-center gap-4">
          <NavLinks links={links} cartCount={cartCount} />
          {flags.ACCOUNTS_ENABLED ? <HeaderAuth /> : null}
          <Link href="/wholesale" className="btn btn-primary rounded-full hidden lg:inline-flex">Wholesale enquiries</Link>
          <MobileMenu links={links} cartCount={cartCount} />
        </div>
      </div>
    </header>
  );
}
