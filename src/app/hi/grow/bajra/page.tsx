import Link from "next/link";
import { PhotoReel } from "@/components/PhotoReel";
import { GrainPacks } from "@/components/RicePacks";
import { bajraPhotos } from "@/content/bajra";
import { hindiMeta, Trail } from "../../shared";

export const metadata = hindiMeta("/grow/bajra");

export default function Bajra() {
  return <>
    <Trail path="/grow/bajra" />
    <div className="container-page crop-feature">
      <div className="crop-lead">
        <h1 className="type-h1 mt-3">साबुत बाजरा</h1>
        <p className="type-deck mt-5 text-ink-muted">हम मामोनी में बाजरा साबुत पैक करते हैं। आधा किलो या एक किलो का पैकेट चुनें और पिन कोड डालकर डाक खर्च देखें।</p>
        <GrainPacks hi crop="bajra" />
        <div className="mt-7 flex flex-wrap items-center gap-5">
          <Link className="btn btn-primary" href="/hi/book?crop=bajra">बाजरा ख़रीदें</Link>
          <Link className="text-link" href="/hi/wholesale?crop=bajra#quote">थोक का भाव पूछें</Link>
        </div>
      </div>
      <PhotoReel views={bajraPhotos(true)} hindi product label="मामोनी का साबुत बाजरा" />
    </div>
    <section className="container-page pb-16">
      <h2 className="type-h2">बाजरा कैसे पकाएँ</h2>
      <p className="mt-4 max-w-prose">खिचड़ी के लिए बाजरा धोकर रात भर भिगो दें। सुबह पानी निकालें, दानों को हल्का सा कूट लें और मूँग की दाल के साथ नरम होने तक पकाएँ।</p>
      <p className="mt-4 max-w-prose">रोटी बनानी हो तो जितना आटा चाहिए उतना ही पिसवाएँ। गुनगुने पानी से आटा गूँधें और गरम रहते ही हाथों से थपथपाकर रोटी बना लें।</p>
    </section>
  </>;
}
