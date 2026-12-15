import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/Button";
import { site } from "@/content/site";
import { isEnabled } from "@/server/flags";

export const metadata: Metadata = {
  title: "राम गंगा एग्रो — मामोनी, बारां",
  description: `राजस्थान के बारां ज़िले के मामोनी गाँव में राम गंगा एग्रो रक्तशाली चावल और गेहूँ उगाता है।`,
  alternates: { canonical: site.url },
  robots: { index: false, follow: true },
};

export default function HindiHomePage() {
  return (
    <div className="container-page section max-w-[40rem]">
      <p className="type-caption text-ink-muted">
        <Link href="/" className="text-link">
          English
        </Link>
      </p>
      <p className="type-eyebrow mt-6 text-green tracking-[0.14em]">
        राम गंगा एग्रो · मामोनी, बारां
      </p>
      <h1 className="type-h1 mt-4">मामोनी, बारां में रक्तशाली चावल और गेहूँ।</h1>
      <p className="mt-6 text-ink-muted">
        हम राजस्थान के बारां ज़िले की शाहबाद तहसील के मामोनी गाँव में प्राकृतिक खेती करते हैं।
        आप यहाँ फ़सलों के बारे में पूछ सकते हैं। ऑनलाइन बिक्री बंद है।
      </p>
      <section className="mt-10 border-t border-line pt-8">
        <h2 className="type-h2">हमारे खेत की कहानी</h2>
        <p className="mt-5 leading-relaxed">
          जब हमने पापा से पूछा कि उन्होंने खेती क्यों शुरू की, तो उन्होंने मिलावट की बात की।
          बाज़ार में खाने की चीज़ों का हाल देखकर उन्हें दुख होता था। वे चाहते थे कि घर में जो
          अनाज आए, उसके बारे में हमें पता हो कि वह कहाँ और कैसे उगा है।
        </p>
        <p className="mt-5 leading-relaxed">
          सन् 2021 में पापा ने माँ, अंजना वर्मा, के नाम से खेती की शुरुआत की। आज दोनों मिलकर
          मामोनी में राम गंगा एग्रो चलाते हैं।
        </p>
        <p className="mt-5 leading-relaxed">
          शुरुआत जैविक खेती और केंचुआ खाद से हुई। बेहतर फ़सल की तलाश में माँ और पापा ने सुभाष
          पालेकर की प्राकृतिक खेती की विधियाँ अपनाईं। हमारी गायों से मिलने वाले उपोत्पादों से
          हम खेत के लिए सामग्री तैयार करते हैं।
        </p>
        <p className="mt-5 leading-relaxed">
          गंगा, यमुना और संतोषी हमारी गिर गायों में से तीन हैं। हमारे यहाँ एक गिर बैल भी है।
          हम गौ माता कहते हैं तो उसका मतलब है कि वे हमारे परिवार का हिस्सा हैं।
          हम अपनी गायें या उनसे मिलने वाली चीज़ें नहीं बेचते। खेत में जो घोल और खाद इस्तेमाल
          करते हैं, उन्हें अपनी ही गायों से मिलने वाली सामग्री से बनाते हैं।
        </p>
      </section>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button href="/hi/grow/raktshali-rice">रक्तशाली चावल</Button>
        <Button href="/hi/grow/wheat" variant="quiet">
          गेहूँ
        </Button>
        <Button href="/hi/contact" variant="quiet">
          संपर्क
        </Button>
        {isEnabled("STOREFRONT_ENABLED") ? (
          <Link href="/shop" className="btn btn-quiet min-h-11">
            The harvest (English shop)
          </Link>
        ) : null}
      </div>
    </div>
  );
}
