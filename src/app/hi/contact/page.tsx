import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";
import { farmTeam } from "@/content/contact-config";
import { hindiFarm, hindiMeta, More, Reach, Trail } from "../shared";

export const metadata = hindiMeta("/contact");

export default async function Contact() {
  const { business } = await hindiFarm();
  return <>
    <Trail path="/contact" />
    <div className="contact-page container-page section">
      <h1 className="type-h1">हमसे संपर्क करें</h1>
      <div className="mt-6 grid gap-12 lg:grid-cols-2">
        <div>
          <p>रक्तशाली चावल, साबुत बाजरे या डिलीवरी के बारे में कुछ पूछना हो तो हमें लिखें। थोक का भाव जानने के लिए नीचे दिए गए नंबर पर फ़ोन कर सकते हैं।</p>
          <Reach business={business} />
          <ContactForm hindi />
        </div>
        <aside className="space-y-5">
          <h2 className="type-h3">ऑर्डर में मदद</h2>
          <p>ऑर्डर के बारे में {farmTeam.hi.orders} को <a className="text-link" href="mailto:orders@rgagro.me">orders@rgagro.me</a> पर लिखें। अगर आपके पास ऑर्डर नंबर है तो वह भी भेजें।</p>
          <p className="flex flex-wrap gap-x-5 gap-y-2">
            <Link className="text-link" href="/hi/terms#shipping">डाक खर्च और डिलीवरी</Link>
            <Link className="text-link" href="/hi/terms#refunds">वापसी और रिफ़ंड</Link>
          </p>
          <h2 className="type-h3">फ़सल की ख़बर</h2>
          <p>नई फ़सल आने पर हम आपको एक ईमेल भेज सकते हैं। <Link className="text-link" href="/hi/follow">फ़सल की ख़बर पाएँ।</Link></p>
          <h2 className="type-h3">पता</h2>
          <p>राम गंगा नैचुरल्स की मालिक {farmTeam.hi.owner} हैं। हम मामोनी, तहसील शाहबाद, ज़िला बारां, राजस्थान 325217 से पार्सल भेजते हैं।</p>
          <More paths={["/follow","/grow","/wholesale"]} />
        </aside>
      </div>
    </div>
  </>;
}
