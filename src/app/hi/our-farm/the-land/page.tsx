import Link from "next/link";
import { FarmView } from "@/components/FarmView";
import { PhotoReel } from "@/components/PhotoReel";
import { hindiFarm, hindiMeta, More, Trail } from "../../shared";

export const metadata = hindiMeta("/our-farm/the-land");

export default async function Land() {
  const { photos, views, farm } = await hindiFarm();
  return <>
    <Trail path="/our-farm/the-land" />
    <div className="container-page section">
      <h1 className="type-h1">मामोनी, राजस्थान</h1>
      <p className="type-deck my-6 max-w-2xl">मेड़ से देखें तो पूरा खेत हरा दिखता है। ज़रा पास आइए। कतारों के बीच मिट्टी दिखने लगती है, फिर सिंचाई की नलियाँ। जहाँ थोड़ा पानी ठहरा है, वहाँ आसमान भी दिखता है।</p>
      <p className="mb-6">मामोनी गाँव राजस्थान के बारां ज़िले की शाहबाद तहसील में है। यहीं हमने 2021 में खेती शुरू की।</p>
      {farm.size && <p className="mb-6">क्षेत्रफल · {farm.size}</p>}
      <div className="grid gap-8 md:grid-cols-2">
        {["rows","path","garden","light"].map(slot => <FarmView key={slot} photos={photos} slot={slot} />)}
      </div>
      <h2 className="type-h2 my-8">खेत की झलकियाँ</h2>
      <div className="family-spread">
        <PhotoReel hindi label="खेत की तस्वीरें" views={views("farm","path","garden","light")} />
        <div>
          <h2 className="type-h3">खेत तक कैसे पहुँचें</h2>
          <p className="my-5 whitespace-pre-line">{farm.visits || "खेत देखने आना चाहते हैं तो निकलने से पहले हमसे बात कर लें। हम आपको रास्ता बता देंगे।"}</p>
          <Link className="text-link" href="/hi/contact">रास्ता पूछें</Link>
          <More paths={["/our-farm/practices","/grow","/our-farm"]} />
        </div>
      </div>
    </div>
  </>;
}
