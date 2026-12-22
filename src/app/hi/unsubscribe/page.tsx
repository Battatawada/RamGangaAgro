import { UnsubscribeForm } from "@/components/UnsubscribeForm";
import { hindiMeta, Trail } from "../shared";

export const metadata = hindiMeta("/unsubscribe");

export default function Unsubscribe() {
  return <>
    <Trail path="/unsubscribe" />
    <div className="container-page section">
      <h1 className="type-h1">सूची से हटें</h1>
      <p className="my-6 max-w-xl">वह ईमेल पता लिखें जिसे आप फ़सल की सूचना वाली सूची से हटाना चाहते हैं। पता सूची में हो या न हो, जवाब एक जैसा होगा।</p>
      <UnsubscribeForm hindi />
    </div>
  </>;
}
