import { z } from "zod";
import { notFound, redirect } from "next/navigation";
import { receipt, reconcile, receiptPath } from "@/server/payments/paid-orders";
import { grains, rupees, weight } from "@/content/bookings";
import { CheckoutSteps } from "@/components/CheckoutSteps";
import { RefreshStatus } from "./RefreshStatus";

export const dynamic = "force-dynamic";
export const metadata = { title:"PayU · Ram Ganga Naturals",robots:{index:false,follow:false},referrer:"no-referrer" as const };

async function refresh(id:string, resume:boolean) {
  "use server";
  if (!z.uuidv4().safeParse(id).success) notFound();
  const url = await reconcile(id).catch(()=>undefined);
  redirect(resume && url ? url : receiptPath(id));
}

export default async function OrderPage({params}:{params:Promise<{id:string}>}) {
  const {id} = await params;
  if (!z.uuidv4().safeParse(id).success) notFound();
  const order = await receipt(id);
  if (!order) notFound();
  const hi = order.language==="hi";
  const t = (en:string,h:string)=>hi?h:en;
  const paid = order.state==="paid";
  const expired = order.state==="expired";
  const base = hi?"/hi":"";
  return <main className="container-page section max-w-2xl" lang={order.language}>
    <CheckoutSteps hi={hi} payu stage={paid ? 3 : 2} />
    {!paid && !expired && <RefreshStatus />}
    <h1 className="type-h2 mt-8">{paid ? t("Payment received","भुगतान मिल गया है")
      : expired ? t("Checkout closed","भुगतान की समय सीमा समाप्त हो गई")
      : t("Awaiting payment confirmation","भुगतान की पुष्टि का इंतज़ार है")}</h1>
    <p className="mt-4">{grains[order.crop][hi ? 1 : 0]} · {order.packs} × {weight(order.grams,hi)}</p>
    <div className="order-amounts my-6">
      <div><span>{t("Grain","अनाज")}</span><strong>{rupees(order.packs*order.price)}</strong></div>
      <div><span>{t("Delivery","डिलीवरी")}</span><strong>{rupees(order.freight)}</strong></div>
      <div className="grand"><span>{t("Total","कुल रकम")}</span><strong>{rupees(order.packs*order.price+order.freight)}</strong></div>
    </div>
    {paid ? <>
      <p>{t("Order reference","ऑर्डर नंबर")} <strong>{order.reference}</strong></p>
      <a className="btn btn-primary my-5" href={base+"/book?track=1"}>{t("Track order","ऑर्डर की स्थिति देखें")}</a>
    </> : <>
      <p>{t("If money left your account, please don’t pay again. Contact us at orders@rgagro.me with the reference below.",
        "अगर आपके खाते से पैसे कट गए हैं तो दोबारा भुगतान न करें। नीचे दिया नंबर orders@rgagro.me पर भेजें।")}</p>
      <p className="my-3 break-all">{id}</p>
      {!expired && <p className="my-3">{t("Allow up to a minute for the status to refresh. Resume only if you haven’t paid.",
        "स्थिति बदलने में एक मिनट लग सकता है। भुगतान बाकी हो तभी आगे बढ़ें।")}</p>}
      {expired ? <a className="text-link" href={base+"/book?crop="+order.crop+"&size="+order.grams}>{t("Return to shop","दुकान पर वापस जाएँ")}</a> :
        <form className="flex flex-wrap gap-4" action={refresh.bind(null,id,false)}>
          <button className="btn btn-primary">{t("Check payment","भुगतान की स्थिति देखें")}</button>
          <button className="text-link" formAction={refresh.bind(null,id,true)}>{t("Resume unpaid checkout","अधूरा भुगतान पूरा करें")}</button>
        </form>}
    </>}
  </main>;
}
