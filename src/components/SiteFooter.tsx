import { hindiNav } from "@/content/language";
import { LanguageSwitch } from "./LanguageSwitch";
import { Brand } from "@/components/Brand";
import { publicFarm } from "@/server/farm-content";
import Link from "next/link";
import { farmLocation, filledSocialProfiles } from "@/content/contact-config";
import { footerLegalNav, primaryNav, site } from "@/content/site";
import { flags } from "@/server/flags";

export async function SiteFooter({ hindi = false }: { hindi?: boolean }) {
  const { business: trustDetails } = await publicFarm(hindi);
  const links = hindi ? hindiNav(primaryNav) : primaryNav.filter((link) => !link.flag || flags[link.flag]);
  const social = filledSocialProfiles(trustDetails);

  return (
    <footer className="border-t border-line bg-green-soft">
      <div className="container-page pt-12 pb-16">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.2fr)_auto_auto] md:items-start md:gap-16">
          <div className="max-w-[34ch]">
            <Link href={hindi ? "/hi" : "/"} className="inline-flex"><Brand hindi={hindi} /></Link>
            <p className="mt-3 text-ink-muted">
              {hindi ? "हम मामोनी गाँव में प्राकृतिक खेती करते हैं। हमारा गाँव राजस्थान के बारां ज़िले की शाहबाद तहसील में है।" : <>Ram Ganga Naturals practices natural farming. {farmLocation}.</>}
            </p>
            {trustDetails.fssai ? (
              <p className="type-caption mt-3">FSSAI: {trustDetails.fssai}</p>
            ) : null}
            {trustDetails.gstin ? (
              <p className="type-caption">GSTIN: {trustDetails.gstin}</p>
            ) : null}
            <p className="type-caption mt-4">{site.domain}</p>
            <a className="mt-2 block break-all text-link" href="mailto:orders@rgagro.me">orders@rgagro.me</a>
            {trustDetails.email && <a className="mt-2 block break-all text-link" href={"mailto:" + trustDetails.email}>{trustDetails.email}</a>}
            {trustDetails.phone && <a className="mt-2 block text-link" href={"tel:" + trustDetails.phone.replace(/[^+0-9]/g,"")}>{trustDetails.phone}</a>}
            <p className="mt-4 flex flex-wrap items-center gap-5">
              <LanguageSwitch />
              {hindi && flags.ACCOUNTS_ENABLED && <Link href="/hi/account" prefetch={false} className="text-link">मेरा खाता</Link>}
              <Link href={hindi ? "/hi/wholesale" : "/wholesale"} className="text-link">{hindi ? "थोक ख़रीद" : "Wholesale enquiries"}</Link>
            </p>
            {social.length > 0 ? (
              <ul className="mt-4 flex flex-wrap gap-4">
                {social.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="text-sm text-link"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <nav aria-label={hindi ? "अन्य पन्ने" : "Footer"}>
            <ul className="flex flex-col gap-1">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-11 items-center no-underline hover:text-raktshali"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label={hindi ? "नीतियाँ" : "Legal"}>
            <div className="flex flex-col items-start mb-1">
              <Link className="inline-flex items-center min-h-11" href={(hindi ? "/hi" : "")+"/book?track=1"}>{hindi ? "बुकिंग देखें" : "Track booking"}</Link>
              <Link className="inline-flex items-center min-h-11" href={(hindi ? "/hi" : "")+"/terms#shipping"}>{hindi ? "डिलीवरी और डाक खर्च" : "Shipping and delivery"}</Link>
              <Link className="inline-flex items-center min-h-11" href={(hindi ? "/hi" : "")+"/terms#refunds"}>{hindi ? "ऑर्डर रद्द करना और रिफ़ंड" : "Cancellations and refunds"}</Link>
              <Link className="inline-flex items-center min-h-11" href={(hindi ? "/hi" : "")+"/wholesale"}>{hindi ? "थोक ख़रीद" : "Wholesale"}</Link>
            </div>
            <ul className="flex flex-col gap-1">
              {(hindi ? hindiNav(footerLegalNav) : footerLegalNav).map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-11 items-center no-underline hover:text-raktshali"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
