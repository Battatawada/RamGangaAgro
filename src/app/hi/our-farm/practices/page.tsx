import Link from "next/link";
import { HerdGallery } from "@/components/HerdGallery";
import { hindiFarm, hindiMeta, Trail } from "../../shared";
import { hindiPosts } from "../../journal/posts";

export const metadata = hindiMeta("/our-farm/practices");

export default async function Practices() {
  const [{ photos, farm }, [herd]] = await Promise.all([hindiFarm(), hindiPosts("gir-herd")]);
  return <>
    <Trail path="/our-farm/practices" />
    <article className="container-page section">
      <h1 className="type-h1">प्राकृतिक खेती</h1>
      <p className="type-deck mt-5 max-w-2xl">खेत में कभी बुआई की जल्दी होती है, कभी कटाई की। गोशाला में काम का मौसम नहीं बदलता। आख़िरी बोरी अनाज घर आ जाने के बाद भी अगली सुबह नाँद में ताज़ा चारा डालना होता है।</p>
      <div className="family-spread mt-10">
        <div>
          <h2 className="type-h2">हमारी गोशाला</h2>
          <p className="mt-4">हमारी गोशाला में गिर नस्ल की छह गायें, दो बछियाँ, एक बछड़ा और एक वयस्क साँड़ हैं। हम अपनी गायों को गौ माता कहते हैं। चारा डालते वक़्त हम एक-एक का हाल भी देख लेते हैं, ख़ासकर बछड़े और बछियों का।</p>
          <p className="mt-4">ये सब हमारे परिवार का हिस्सा हैं। तस्वीर में पीली डोरी वाले नन्हे को देखिए। आराम करने के लिए जगह भी कहाँ चुनी है, ठीक चारे के बीचोंबीच।</p>
          {herd && <Link className="text-link mt-5 inline-block" href="/hi/journal/gir-herd">{herd.title}</Link>}
        </div>
        <HerdGallery hindi photos={photos} />
      </div>
      <div className="farm-essay space-y-5">
        <h2 className="type-h2">मिट्टी की देखभाल</h2>
        {[farm.motivation, farm.methods].map((text,i) => text && <p className="whitespace-pre-line" key={i}>{text}</p>)}
        <Link href="/hi/grow" className="text-link">हमारी फ़सलें देखें</Link>
      </div>
    </article>
  </>;
}
