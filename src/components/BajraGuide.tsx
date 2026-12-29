import Image from "next/image";
import Link from "next/link";
import { bajraPhotos } from "@/content/bajra";
import { farmImage } from "@/content/farm-image";
import type { Photo } from "@/server/farm-content";
import { GrainPacks } from "./RicePacks";

type Props = { hi?: boolean; photos: Photo[]; notes?: {slug: string; title: string}[] };

export function BajraGuide({ hi = false, photos, notes = [] }: Props) {
  const base = hi ? "/hi" : "";
  const cover = bajraPhotos(hi)[2];
  const rice = photos.find(p => p.slot === "rice" || p.slot === "grain");
  const farm = photos.find(p => p.slot === "farm" || p.slot === "rows");
  const links = [
    { photo: rice, path: "/grow/raktshali-rice", label: hi ? "रक्तशाली चावल" : "Raktshali rice" },
    { photo: farm, path: "/our-farm/practices", label: hi ? "हमारी खेती का तरीक़ा" : "How we farm" },
  ];
  return <article className="container-page bajra-guide">
    <div className="bajra-intro">
      <Image src={farmImage(cover, 800)} unoptimized width={800} height={600} preload alt={cover.description} />
      <div>
        <h1 className="type-h1">{hi ? "साबुत बाजरा" : "Whole bajra"}</h1>
        <p>{hi ? "मामोनी के खेत का बाजरा हम साबुत पैक करते हैं। खिचड़ी के लिए दाने हल्के कूट लें या रोटी के लिए ताज़ा आटा पिसवाएँ।" :
          "We pack our pearl millet whole in Mamoni, Rajasthan. Keep the grains for khichdi or grind a little at a time for rotis."}</p>
        <GrainPacks hi={hi} crop="bajra" />
        <Link className="bajra-stock text-link" href={base + "/book?crop=bajra"}>{hi ? "उपलब्धता देखें" : "Check availability"}</Link>
        <p className="bajra-delivery">{hi ? "डाक खर्च देखने के लिए पैकेट चुनकर पिन कोड डालें।" : "Choose a pack and enter your PIN to see India Post charges."}</p>
        <Link className="text-link" href={base + "/wholesale?crop=bajra#quote"}>{hi ? "थोक का भाव पूछें" : "Ask about bulk quantities"}</Link>
      </div>
    </div>
    <section className="bajra-kitchen" id="kitchen">
      <h2 className="type-h2">{hi ? "बाजरा कैसे पकाएँ" : "Bajra in the kitchen"}</h2>
      <div>
        <section>
          <svg viewBox="0 0 64 52" aria-hidden="true">
            <path d="M9 25q0 16 14 20h18q14-4 14-20M7 25h50v-4H7zM10 29c-11-7-10 9 4 7m40-7c11-7 10 9-4 7M23 45v3h18v-3M15 29q1 8 9 11M14 21q2-5 8-4 3-6 11-3 6-2 10 3 5-1 7 4M23 12c3-4-3-5 0-9m9 7c3-4-3-5 0-9m9 11c3-4-3-5 0-9"/>
          </svg>
          <div><h3>{hi ? "मूँग दाल की खिचड़ी" : "Moong dal khichdi"}</h3>
            <p>{hi ? "बाजरा धोकर रात भर भिगो दें। सुबह पानी निथारें, दानों को हल्का कूटें और मूँग दाल के साथ नरम होने तक पकाएँ।" :
              "Rinse and soak the grains overnight. Drain, crush lightly and cook with moong dal until soft."}</p>
          </div>
        </section>
        <section>
          <svg viewBox="0 0 64 52" aria-hidden="true">
            <ellipse cx="32" cy="20" rx="27" ry="13"/>
            <path d="M5 20v4c0 7 12 13 27 13s27-6 27-13v-4M6 28c-7 10 12 14 26 14s33-4 26-14M6 34c-5 8 12 13 26 13s31-5 26-13M15 19l3-1m5-5 4 1m7 6 3-2m-17 6 2 1m10 2h4m9-5 3-1m-8-8 2 1"/>
          </svg>
          <div><h3>{hi ? "बाजरे की रोटी" : "Bajra roti"}</h3>
            <p>{hi ? "जितना आटा चाहिए उतना ही पिसवाएँ। गुनगुने पानी से गूँधें और आटा गरम रहते ही हाथों से थपथपाकर रोटी बनाएँ।" :
              "Grind just enough grain for the meal. Knead with warm water and pat out each roti while the dough is still warm."}</p>
          </div>
        </section>
      </div>
    </section>
    <nav className="bajra-more" aria-label={hi ? "खेत से और भी" : "More from the farm"}>
      {links.map(({photo, path, label}) => <Link key={path} href={base + path}>
        {photo && <Image unoptimized width={112} height={84} src={farmImage(photo, 320)} alt="" />}
        {label}
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
      </Link>)}
    </nav>
    {notes.map(post => <p key={post.slug}><Link className="text-link" href={base + "/journal/" + post.slug}>{post.title}</Link></p>)}
  </article>;
}
