import Link from "next/link";
import { cookies } from "next/headers";
import { NewsletterForm } from "@/components/NewsletterForm";
import { hindiMeta, More, Trail } from "../shared";

export const metadata = hindiMeta("/follow");

export default async function Follow() {
  const joined = (await cookies()).get("rga_followed")?.value === "1";
  return <>
    <Trail path="/follow" />
    <div className="container-page section">
      <h1 className="type-h1">{joined ? "आपका ईमेल पता दर्ज हो गया है।" : "अगली फ़सल की ख़बर"}</h1>
      <div className="max-w-xl">
        <p className="my-6">नई फ़सल का रक्तशाली चावल या गेहूँ उपलब्ध होने पर हम आपको सिर्फ़ एक ईमेल भेजेंगे। हम हर हफ़्ते ख़बरें या प्रचार के ईमेल नहीं भेजते।</p>
        {joined ? <Link className="text-link" href="/hi/unsubscribe">ईमेल बंद करें</Link> : <NewsletterForm hindi source="waitlist:follow" />}
        <More paths={["/journal","/grow","/contact"]} />
      </div>
    </div>
  </>;
}
