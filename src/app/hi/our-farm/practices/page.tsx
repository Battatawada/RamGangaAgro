import Link from "next/link";
import { HerdGallery } from "@/components/HerdGallery";
import { hindiFarm, hindiMeta, Trail } from "../../shared";

export const metadata = hindiMeta("/our-farm/practices");

export default async function Practices() {
  const { photos } = await hindiFarm();
  return <>
    <Trail path="/our-farm/practices" />
    <article className="container-page section">
      <h1 className="type-h1">प्राकृतिक खेती</h1>
      <p className="type-deck mt-5 max-w-2xl">फ़सल का एक मौसम होता है। अपने गिर गोवंश की देखभाल हम पूरे साल करते हैं। मामोनी में हमारी खेती इन दोनों से जुड़ी है।</p>
      <div className="family-spread mt-10">
        <div>
          <h2 className="type-h2">हमारा गिर गोवंश</h2>
          <p className="mt-4">हमारे यहाँ छह गिर गायें, दो बछियाँ, एक बछड़ा और एक वयस्क गिर साँड़ हैं। हम जब गौ माता कहते हैं तो रोज़ की देखभाल की बात भी करते हैं। खेत से अनाज की आख़िरी बोरी उठ जाने के बाद भी चारा लाना है, छोटों का हाल देखना है।</p>
          <p className="mt-4">हमारी गायें हमारे परिवार का हिस्सा हैं। हम न इन्हें बेचते हैं, न इनसे मिलने वाली कोई चीज़।</p>
        </div>
        <HerdGallery hindi photos={photos} />
      </div>
      <div className="farm-essay space-y-5">
        <h2 className="type-h2">मिट्टी की देखभाल</h2>
        <p>जैविक खेती के शुरुआती दिनों में हमने केंचुआ खाद से मिट्टी की देखभाल सीखी। अगली फ़सल के लिए हम सोचने लगे कि खेत में पहले से जो है, उससे हम यहाँ मामोनी में ही कितना कुछ तैयार कर सकते हैं।</p>
        <p>सुभाष पालेकर की प्राकृतिक खेती से हमें रास्ता मिला। धान और गेहूँ के लिए जो खाद और घोल हम बनाते हैं, उनका आधार हमारी गिर गायों का गोबर और गोमूत्र है। हम उन्हें ख़ुद बनाते हैं, इसलिए जानते हैं कि उनमें क्या डाला है।</p>
        <Link href="/hi/grow" className="text-link">हमारी फ़सलें देखें</Link>
      </div>
    </article>
  </>;
}
