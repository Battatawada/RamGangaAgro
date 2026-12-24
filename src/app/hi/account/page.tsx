import { CustomerAccount } from "@/components/CustomerAccount";
import { customerHistory } from "@/server/customer";
import { requireFlag } from "@/server/require-commerce";

export const metadata = { title: "मेरा खाता", robots: { index: false, follow: false } };

export default async function AccountPage() {
  requireFlag("ACCOUNTS_ENABLED");
  return <div className="container-page section">
    <CustomerAccount hi data={await customerHistory()} />
  </div>;
}
