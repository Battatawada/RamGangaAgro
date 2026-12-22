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
      <h1 className="type-h1">{joined ? "आप सूची में जुड़ गए हैं।" : "अगली फ़सल की ख़बर"}</h1>
      <div className="max-w-xl">
        <p className="my-6">मामोनी में रक्तशाली चावल या गेहूँ की अगली फ़सल उपलब्ध होने पर हम आपको एक बार ईमेल भेजेंगे। इसके अलावा कोई साप्ताहिक या प्रचार का ईमेल नहीं आएगा।</p>
        {joined ? <Link className="text-link" href="/hi/unsubscribe">सूची से हटें</Link> : <NewsletterForm hindi source="waitlist:follow" />}
        <More paths={["/journal","/grow","/contact"]} />
      </div>
    </div>
  </>;
}
