import { UnsubscribeForm } from "@/components/UnsubscribeForm";
import { hindiMeta, Trail } from "../shared";

export const metadata = hindiMeta("/unsubscribe");

export default function Unsubscribe() {
  return <>
    <Trail path="/unsubscribe" />
    <div className="container-page section">
      <h1 className="type-h1">फ़सल के ईमेल बंद करें</h1>
      <p className="my-6 max-w-xl">जिस पते पर आप फ़सल की ख़बर नहीं पाना चाहते, वह ईमेल पता यहाँ लिखें। आपकी गोपनीयता के लिए हम यह नहीं बताते कि कोई पता पहले से सूची में है या नहीं।</p>
      <UnsubscribeForm hindi />
    </div>
  </>;
}
