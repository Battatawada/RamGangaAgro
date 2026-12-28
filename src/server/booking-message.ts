import { articleNumber, postalTrackingUrl } from "@/content/shipment";
import { bookingTotal, grains, rupees, stages, weight, type Receipt, type Stage } from "@/content/bookings";

const copy: Record<Stage, [string, string, string]> = {
  requested: [
    "Thank you for your request. We’ll check availability and delivery with you before reserving the grain. No payment has been taken.",
    "आपका अनुरोध मिल गया है। अनाज अलग रखने से पहले हम उपलब्धता और डिलीवरी के बारे में आपसे बात करेंगे। अभी कोई भुगतान नहीं लिया गया है।",
    "Check stock and postage. Agree the total with the customer before confirming.",
  ],
  confirmed: [
    "We’ve set your grain aside. We’ll write again when it’s packed.",
    "आपके लिए अनाज अलग रख दिया है। पैक होते ही हम आपको ईमेल करेंगे।",
    "Stock has been reserved. Check the lot and pack count before packing.",
  ],
  packed: [
    "Your grain is packed and ready to leave the farm. We’ll let you know when it’s on its way.",
    "आपका अनाज पैक हो गया है। पार्सल भेजते ही हम आपको ख़बर देंगे।",
    "Record the tracking number when you hand over the parcel.",
  ],
  dispatched: [
    "Your parcel is on its way. Keep your booking reference handy if you need to reach us.",
    "हमने आपका पार्सल भेज दिया है। हमसे बात करते समय बुकिंग नंबर पास रखें।",
    "Check delivery progress before marking this booking delivered.",
  ],
  delivered: [
    "Your parcel has been marked as delivered. If it hasn’t reached you, please reply to this email or call us.",
    "हमारे रिकॉर्ड के मुताबिक आपका पार्सल पहुँच गया है। अगर आपको पार्सल नहीं मिला तो इसी ईमेल का जवाब दें या हमें फ़ोन करें।",
    "Delivery has been recorded. Check the dashboard for any follow-up.",
  ],
  cancelled: [
    "This booking has been cancelled. If you weren’t expecting this, please reply or call us.",
    "आपकी बुकिंग रद्द हो गई है। अगर आपको इसकी जानकारी नहीं थी तो इसी ईमेल का जवाब दें या हमें फ़ोन करें।",
    "This booking is closed. Do not dispatch a parcel.",
  ],
};

const escapeHtml = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const site = "https://rgagro.me";
const email = "orders@rgagro.me";
export const bookingSender = "Ram Ganga Naturals <" + email + ">";

export function bookingMessage(r: Receipt & { language: string }, team: boolean, test = false) {
  const hi = !team && r.language === "hi";
  const title = stages[r.status][hi ? 1 : 0];
  const brand = hi ? "राम गंगा नैचुरल्स" : "Ram Ganga Naturals";
  const intro = copy[r.status][team ? 2 : hi ? 1 : 0];
  const link = team ? site + "/admin/bookings?ref=" + r.reference : site + (hi ? "/hi" : "") + "/book?track=1";
  const label = team ? "Open booking in dashboard" : hi ? "बुकिंग की स्थिति देखें" : "Check booking status";
  const hint = team ? "Customer details are in the dashboard." : hi ? "इसी ईमेल पते और बुकिंग नंबर से स्थिति देखें।" : "Use this email address and the reference above.";
  const total = bookingTotal(r);
  const details = [
    (hi ? "बुकिंग नंबर " : "Reference ") + r.reference,
    grains[r.crop][hi ? 1 : 0] + " · " + r.packs + " × " + weight(r.grams, hi),
  ];
  if (r.status !== "cancelled" && r.price_paise !== null) {
    details.push((hi ? "अनाज की कीमत " : "Grain subtotal ") + rupees(r.price_paise * r.packs));
    details.push(r.freight_paise === null ? (hi ? "डाक खर्च की पुष्टि बाकी है।" : "Postage to be confirmed")
      : (hi ? "डिलीवरी " : "Delivery ") + rupees(r.freight_paise));
    if (total !== null) details.push((hi ? "कुल रकम " : "Total ") + rupees(total));
  }
  if (r.payu_invoice) details.push((hi ? "PayU से भुगतान मिल गया · " : "Paid via PayU · ") + r.payu_invoice);
  let postalArticle: string | undefined;
  if (!team && r.tracking && ["dispatched", "delivered"].includes(r.status)) {
    postalArticle = articleNumber(r.tracking);
    details.push((hi ? "पार्सल की जानकारी " : "Tracking ") + r.tracking);
  }
  const subject = (test ? "[TEST] " : "") + (team ? "Farm team · " : "") + title + " · " + r.reference + " · " + brand;
  const banner = test ? "TEST ONLY · No parcel or payment. Please ignore." : "";
  const heading = team ? "Farm team · Household booking" : hi ? "आपकी बुकिंग" : "Your farm booking";
  return brandedMessage({ hi,subject,banner,heading,title,intro,details,hint,label,link,postalArticle });
}

export function brandedMessage({ hi,subject,banner,heading,title,intro,details,hint,label,link,postalArticle }: {
  hi: boolean; subject: string; banner: string; heading: string; title: string; intro: string;
  details: string[]; hint: string; label: string; link: string; postalArticle?: string;
}) {
  const brand = hi ? "राम गंगा नैचुरल्स" : "Ram Ganga Naturals";
  const location = hi ? "मामोनी, शाहबाद, बारां, राजस्थान 325217" : "Mamoni, Shahbad, Baran, Rajasthan 325217";
  const trackLabel = hi ? "इंडिया पोस्ट पर ट्रैक करें" : "Track on India Post";
  const instructions = hi
    ? "इंडिया पोस्ट पर यह नंबर पेस्ट करें और कैप्चा भरें।"
    : "Paste this number on India Post and enter the CAPTCHA to see tracking updates.";
  const tracking = postalArticle ? [trackLabel, postalArticle, instructions, postalTrackingUrl].join("\n") : "";
  const text = [banner, heading, title, intro, details.join("\n"), tracking, hint, label, link, brand, "+91 96022 86531", email, site, location].filter(Boolean).join("\n\n");
  const html = `<!doctype html><html lang="${hi ? "hi" : "en"}"><body style="margin:0;background:#f6f3eb;color:#1b392d;font:16px/1.6 Arial,sans-serif">
    <div style="max-width:550px;margin:20px auto;background:white;border-top:6px solid #204637;padding:26px">
    ${banner ? "<strong>" + banner + "</strong><br>" : ""}
    <strong style="color:#785522;font-size:14px">${heading}</strong>
    <h1 style="font:normal 29px/1.3 Georgia,serif;margin:8px 0">${title}</h1>
    <p>${intro}</p><div style="background:#f6f3eb;padding:16px;overflow-wrap:anywhere">${details.map(escapeHtml).join("<br>")}</div>
    ${postalArticle ? `<p><a href="${postalTrackingUrl}" style="color:#204637">${trackLabel}</a> · <strong>${escapeHtml(postalArticle)}</strong><br>${instructions}</p>` : ""}
    <p style="font-size:14px">${hint}</p>
    <a href="${link}" style="display:inline-block;background:#204637;color:white;padding:11px 18px;text-decoration:none;border-radius:6px">${label}</a>
    <table role="presentation" style="width:100%;margin-top:26px;border-top:1px solid #ded6bf;padding-top:16px;font:14px/1.6 Arial,sans-serif;color:#204637"><tr>
    <td width="82"><a href="${site}"><img width="70" height="70" src="${site}/rg-logo.png" alt="${brand}"></a></td>
    <td style="border-left:2px solid #ba8c41;padding-left:14px"><strong style="font: bold 18px Georgia,serif">${brand}</strong><br>
    <a href="tel:+919602286531">+91 96022 86531</a><br><a href="mailto:${email}">${email}</a><br>
    <a href="${site}">rgagro.me</a><br>${location}</td></tr></table></div></body></html>`;
  return { subject, text, html };
}
