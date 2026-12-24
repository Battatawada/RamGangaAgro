import Link from "next/link";
import { PhotoReel } from "@/components/PhotoReel";
import { FarmView } from "@/components/FarmView";
import { hindiPages } from "@/content/language";
import { hindiFarm, hindiMeta, Trail } from "../shared";

export const metadata = hindiMeta("/our-farm");

const sections = [
  ["/our-farm/story", "हमारी रोटी का गेहूँ किसने उगाया? इसी सवाल से हमारी खेती की शुरुआत हुई।", "हमारी कहानी पढ़ें"],
  ["/our-farm/the-land", "हमारे खेत राजस्थान के बारां ज़िले की शाहबाद तहसील में हैं।", "खेत की तस्वीरें देखें"],
  ["/our-farm/practices", "पहले हम केंचुआ खाद डालते थे। आज अपनी गिर गायों के गोबर और गोमूत्र से खेत के लिए खाद और घोल बनाते हैं।", "जानिए हम कैसे खेती करते हैं"],
  ["/grow", "हम रक्तशाली धान और गेहूँ उगाते हैं। यहाँ आप चावल के दाने क़रीब से देख सकते हैं।", "फ़सलें देखें"],
  ["/follow", "अगली फ़सल की ख़बर चाहिए तो अपना ईमेल पता छोड़ दें। हम आपको सिर्फ़ एक बार लिखेंगे।", "ईमेल से ख़बर पाएँ"],
];

export default async function Farm() {
  const { photos, views, farm } = await hindiFarm();
  return <>
    <Trail path="/our-farm" />
    <div className="container-page section">
      <div className="family-spread">
        <div>
          <p className="type-eyebrow">राम गंगा नैचुरल्स</p>
          <h1 className="type-h1 mt-4">मामोनी में हमारा खेत</h1>
          <p className="type-deck mt-5">हम अपने खेतों के लिए खाद कैसे बनाते हैं? आइए, आपको अपनी गोशाला दिखाएँ।</p>
          {farm.others && <p className="mt-4 whitespace-pre-line">अन्य फ़सलें · {farm.others}</p>}
        </div>
        <PhotoReel hindi label="मामोनी के खेत" views={views("farm","path","light","garden")} />
      </div>
      <div className="mt-10 grid gap-10 md:grid-cols-2">
        {sections.map(([path, text, link], i) => <section key={path}>
          <FarmView photos={photos} slot={["calves","cows","fodder","grain","rice"][i]} portrait={!i} />
          <h2 className="type-h3 mt-5">{hindiPages.get(path)}</h2>
          <p className="my-4">{text}</p>
          <Link className="text-link" href={"/hi"+path}>{link}</Link>
        </section>)}
      </div>
    </div>
  </>;
}
