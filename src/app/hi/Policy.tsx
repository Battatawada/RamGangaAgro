import type { ReactNode } from "react";
import { hindiFarm, Trail } from "./shared";
import { hindiPages } from "@/content/language";
import { farmTeam } from "@/content/contact-config";

export async function Policy({ path, children }: { path: "/privacy" | "/terms"; children: ReactNode }) {
  const { business, policyDate, policy } = await hindiFarm();
  const custom = path === "/terms" ? policy.terms : policy.privacy;
  const date = new Date(((custom && policyDate) || "2 January 2027")+" UTC");
  return <>
    <Trail path={path} />
    <div className="container-page section">
      <h1 className="type-h1">{hindiPages.get(path)}</h1>
      <p className="type-caption mt-4">अंतिम बदलाव · {date.toLocaleDateString("hi-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" })}</p>
      {business.legalName && <p>{business.legalName} {business.entity}</p>}
      {!custom && <p className="mt-5">राम गंगा नैचुरल्स मामोनी, तहसील शाहबाद, ज़िला बारां, राजस्थान 325217 से रक्तशाली चावल और साबुत बाजरा भेजता है। ऑर्डर के बारे में {farmTeam.hi.orders} से <a className="text-link" href="mailto:orders@rgagro.me">orders@rgagro.me</a> पर संपर्क करें{business.phone && <> या <a className="text-link" href={"tel:" + business.phone.replace(/[^+0-9]/g, "")}>{business.phone}</a> पर कॉल करें</>}।</p>}
      {business.postalAddress && <p>{business.postalAddress}</p>}
      {business.privacyEmail && <p>गोपनीयता और शिकायतें · <a className="text-link" href={"mailto:"+business.privacyEmail}>{business.privacyEmail}</a></p>}
      <div className="prose-page mt-8 space-y-5 [&_h2]:mt-10 [&_a]:underline">{custom ? <p className="whitespace-pre-line">{custom}</p> : children}</div>
    </div>
  </>;
}
