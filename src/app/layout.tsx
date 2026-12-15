import { publicFarm } from "@/server/farm-content";
import { filledSocialProfiles } from "@/content/contact-config";
import type { Metadata } from "next";
import { Fraunces, Noto_Sans, Noto_Serif_Devanagari } from "next/font/google";
import { connection } from "next/server";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { Analytics } from "@/components/Analytics";
import { ClerkRoot } from "@/components/ClerkRoot";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SkipLink } from "@/components/SkipLink";
import { jsonLd, publicStructuredData } from "@/content/structured-data";
import { site } from "@/content/site";
import { flags } from "@/server/flags";
import { indexingDecision } from "@/server/indexing";
import { requestNonce } from "@/server/request-nonce";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
  axes: ["opsz", "SOFT", "WONK"],
});

const notoSans = Noto_Sans({
  subsets: ["latin", "devanagari"],
  display: "swap",
  variable: "--font-noto-sans",
});

const notoSerifDevanagari = Noto_Serif_Devanagari({
  subsets: ["devanagari"],
  display: "swap",
  variable: "--font-noto-serif-devanagari",
});

export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get("host");
  const indexable = indexingDecision(host) === "index";

  const gsc = process.env.NEXT_PUBLIC_GSC_VERIFICATION?.trim();

  return {
    metadataBase: new URL(site.url),
    ...(gsc ? { verification: { google: gsc } } : {}),
    title: {
      default: `${site.name} — a working farm`,
      template: `%s — ${site.name}`,
    },
    description: site.description,
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      siteName: site.name,
      type: "website",
      locale: "en_IN",
    },
    twitter: {
      card: "summary_large_image",
    },
    icons: { icon: "/rg-logo.png", apple: "/rg-logo.png" },
  };
}



export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Strict CSP needs a per-request nonce, so the tree renders on the request.
  await connection();
  const { business } = await publicFarm();
  const structuredData = jsonLd(publicStructuredData(filledSocialProfiles(business).map(p => p.href)));
  const nonce = requestNonce(await headers());

  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${notoSans.variable} ${notoSerifDevanagari.variable}`}
    >
      <body>
        {nonce ? (
          <script
            type="application/ld+json"
            nonce={nonce}
            dangerouslySetInnerHTML={{ __html: structuredData }}
          />
        ) : null}
        <ClerkRoot enabled={flags.ACCOUNTS_ENABLED || flags.CHECKOUT_ENABLED}>
          <SkipLink />
          <div id="app-shell">
            <svg aria-hidden="true" width="0" height="0" className="absolute">
              <defs>
                <filter id="grain-detail" colorInterpolationFilters="sRGB">
                  <feGaussianBlur stdDeviation="1.25" result="soft" />
                  <feComposite in="SourceGraphic" in2="soft" operator="arithmetic" k2="1.48" k3="-0.48" />
                </filter>
              </defs>
            </svg>
            <SiteHeader />
            <main id="content">{children}</main>
            <SiteFooter />
          </div>
          <Analytics nonce={nonce} />
        </ClerkRoot>
      </body>
    </html>
  );
}
