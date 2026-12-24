import { notFound } from "next/navigation";
import { PaymentTestPage } from "../PaymentTestPage";
import { findTest } from "@/server/payments/test-orders";

export const metadata = {
  title: "Test payment",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const row = await findTest((await params).id);
  if (!row) notFound();
  return <PaymentTestPage row={row} hi={false} />;
}
