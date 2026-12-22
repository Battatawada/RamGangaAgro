import Link from "next/link";
import { PhotoReel } from "@/components/PhotoReel";
import { FarmView } from "@/components/FarmView";
import { hindiPages } from "@/content/language";
import { hindiFarm, hindiMeta, Trail } from "../shared";

export const metadata = hindiMeta("/our-farm");

const sections = [
  ["/our-farm/story", "घर की रोटी में लगे गेहूँ के बारे में एक सवाल हमें मामोनी के खेतों तक कैसे ले आया।", "हमारी कहानी पढ़ें"],
  ["/our-farm/the-land", "राजस्थान के बारां ज़िले में हमारे खेत कहाँ हैं।", "ज़मीन के बारे में पढ़ें"],
  ["/our-farm/practices", "केंचुआ खाद से सुभाष पालेकर की विधियों तक हम कैसे पहुँचे और हमारी गायें इसमें कैसे साथ देती हैं।", "हमारी विधि जानें"],
  ["/grow", "रक्तशाली चावल और गेहूँ के बारे में जानें और फ़सल की उपलब्धता पूछें।", "फ़सलें देखें"],
  ["/follow", "अगली फ़सल तैयार होने पर एक ईमेल पाने के लिए अपना पता दें।", "सूची में शामिल हों"],
];

export default async function Farm() {
  const { photos, views, farm } = await hindiFarm();
  return <>
    <Trail path="/our-farm" />
    <div className="container-page section">
      <div className="family-spread">
        <div>
          <p className="type-eyebrow">राम गंगा एग्रो</p>
          <h1 className="type-h1 mt-4">मामोनी में हमारा खेत</h1>
          <p className="type-deck mt-5">बारां ज़िले में हम धान और गेहूँ उगाते हैं। अनाज के पीछे-पीछे खेत तक आएँगे तो गोशाला में हमारे परिवार के कुछ और सदस्यों से भी मुलाक़ात होगी।</p>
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
