import { HindiCrops } from "./Crops";
import { hindiMeta, More, Trail } from "../shared";

export const metadata = hindiMeta("/grow");

export default function Grow() {
  return <>
    <Trail path="/grow" />
    <div className="container-page section">
      <h1 className="type-h1">हम क्या उगाते हैं</h1>
      <p className="type-deck mt-5">मामोनी में हम रक्तशाली धान और गेहूँ उगाते हैं। अनाज के बारे में पढ़ने और उपलब्धता पूछने के लिए फ़सल चुनें।</p>
      <HindiCrops />
      <More paths={["/our-farm/practices","/our-farm/the-land","/journal","/our-farm"]} />
    </div>
  </>;
}
