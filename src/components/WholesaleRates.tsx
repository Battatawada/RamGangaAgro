import { bulkRicePaise, paddyPaise, rupees } from "@/content/bookings";
import { retailPacks } from "@/server/bookings";

export async function WholesaleRates({ hi = false }: { hi?: boolean }) {
  const packs = await retailPacks();
  const kilo = packs.find(p => p.crop === "raktshali-rice" && p.grams === 1000)?.price_paise;
  const unit = hi ? " / किलो" : " / kg";
  return <section className="trade-prices">
    <h2>{hi ? "खेत से सीधे ख़रीदने का भाव" : "Prices at the farm"}</h2>
    <dl>
      {!!kilo && <div><dt>{hi ? "चावल, 6 किलो तक" : "Rice, up to 6 kg"}</dt><dd>{rupees(kilo)}{unit}</dd></div>}
      <div><dt>{hi ? "चावल, 6 किलो से ज़्यादा" : "Rice, over 6 kg"}</dt><dd>{rupees(Math.min(kilo ?? bulkRicePaise, bulkRicePaise))}{unit}</dd></div>
      <div><dt>{hi ? "धान (छिलके सहित)" : "Paddy (unmilled)"}</dt><dd>{rupees(paddyPaise)}{unit}</dd></div>
      <div><dt>{hi ? "साबुत बाजरा" : "Whole bajra"}</dt><dd>{hi ? "भाव पूछें" : "On request"}</dd></div>
    </dl>
    <p>{hi ? "भाड़ा अलग से लगेगा। धान के लिए फ़ॉर्म में संदेश लिखें।" : "Freight is extra. For paddy, mention it in your enquiry."}</p>
  </section>;
}
