import Link from "next/link";
import { FarmView } from "@/components/FarmView";
import { hindiFarm, hindiMeta, Trail } from "../../shared";

export const metadata = hindiMeta("/our-farm/story");

export default async function Story() {
  const { photos } = await hindiFarm();
  return <>
    <Trail path="/our-farm/story" />
    <article className="container-page section">
      <div className="family-spread">
        <div>
          <h1 className="type-h1">आटे से पहले एक खेत था</h1>
          <p className="type-deck mt-6">रोटी बनाने का तरीक़ा हम पीढ़ी-दर-पीढ़ी सिखा सकते हैं। लेकिन उस रोटी का गेहूँ किसने उगाया? हमारी रसोई में इस सवाल का जवाब नहीं था।</p>
          <p className="mt-5">साल 2021 से खेती</p>
        </div>
        <FarmView photos={photos} slot="garden" priority />
      </div>
      <div className="farm-essay space-y-5">
        <p>बाज़ार में हमें सबसे ज़्यादा फ़िक्र मिलावट की थी। खाना बनाते वक़्त हम एक-एक चीज़ का ध्यान रखते थे। फिर भी जो अनाज घर लाते थे, उसके बारे में कितना कम जानते थे।</p>
        <p>साल 2021 में हमने अपना अनाज ख़ुद उगाने का फ़ैसला किया। राजस्थान के बारां ज़िले के मामोनी गाँव में हमारी खेती शुरू हुई।</p>
        <p>पहले हमने केंचुआ खाद का इस्तेमाल किया। और अच्छी फ़सल की तलाश में हमने सुभाष पालेकर की प्राकृतिक खेती की विधियाँ अपनाईं। आज अपनी गिर गायों की मदद से हम खेत के लिए खाद और घोल यहीं बनाते हैं।</p>
        <p>अब जब हम दाल-चावल या रोटी खाने बैठते हैं, तो बता सकते हैं कि थाली का ये अनाज मामोनी में हमारे किस खेत से आया है।</p>
        <Link className="text-link" href="/hi/our-farm/practices">हमारे गिर गोवंश से मिलिए</Link>
      </div>
    </article>
  </>;
}
