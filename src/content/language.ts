import type { NavLink } from "./site";

export const hindiPages = new Map([
  ["/", "मुख्य पृष्ठ"], ["/our-farm", "हमारा खेत"], ["/grow", "फ़सलें"],
  ["/our-farm/story", "हमारी कहानी"], ["/our-farm/the-land", "हमारी ज़मीन"],
  ["/our-farm/practices", "प्राकृतिक खेती"], ["/grow/raktshali-rice", "रक्तशाली चावल"],
  ["/grow/bajra", "साबुत बाजरा"],
  ["/book", "दुकान"], ["/journal", "खेत की डायरी"], ["/contact", "संपर्क"],
  ["/wholesale", "थोक ख़रीद"], ["/privacy", "गोपनीयता नीति"],
  ["/terms", "उपयोग की शर्तें"], ["/unsubscribe", "ईमेल बंद करें"], ["/follow", "फ़सल की ख़बर"],
]);

export function hindiNav(links: NavLink[]) {
  return links.flatMap(({ href }) => {
    const label = hindiPages.get(href);
    return label ? [{ label, href: "/hi" + href }] : [];
  });
}

export function alternatePage(pathname: string) {
  const hindi = /^\/hi(?:\/|$)/.test(pathname);
  const path = hindi ? pathname.slice(3) || "/" : pathname;
  if (path !== "/account" && !hindiPages.has(path) && !/^\/(journal|payment-test)\/[^/]+$/.test(path)) return null;
  return hindi ? path : path === "/" ? "/hi" : "/hi" + path;
}
