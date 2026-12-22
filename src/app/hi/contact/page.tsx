import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";
import { hindiFarm, hindiMeta, More, Reach, Trail } from "../shared";

export const metadata = hindiMeta("/contact");

export default async function Contact() {
  const { business } = await hindiFarm();
  return <>
    <Trail path="/contact" />
    <div className="container-page section">
      <h1 className="type-h1">हमसे संपर्क करें</h1>
      <div className="mt-6 grid gap-12 lg:grid-cols-2">
        <div>
          <p>रक्तशाली चावल, गेहूँ या थोक ख़रीद के बारे में हमें लिखें। अपने सवाल के साथ वह ईमेल पता दें जहाँ हम जवाब भेज सकें।</p>
          <Reach business={business} />
          <ContactForm hindi />
        </div>
        <aside className="space-y-5">
          <h2 className="type-h3">इसके बाद क्या होगा?</h2>
          <p>हम आपका संदेश पढ़कर जहाँ संभव हो ईमेल से जवाब देंगे।</p>
          <h2 className="type-h3">फ़सल की ख़बर</h2>
          <p>सिर्फ़ कटाई के समय ईमेल चाहिए? <Link className="text-link" href="/hi/follow">सूची में शामिल हों।</Link></p>
          <h2 className="type-h3">पता</h2>
          <p>मामोनी, तहसील शाहबाद, ज़िला बारां, राजस्थान</p>
          <More paths={["/follow","/grow","/wholesale"]} />
        </aside>
      </div>
    </div>
  </>;
}
