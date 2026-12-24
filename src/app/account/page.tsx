import Link from "next/link";
import { CustomerAccount } from "@/components/CustomerAccount";
import { customerHistory } from "@/server/customer";
import { flags } from "@/server/flags";
import { formatPaise } from "@/lib/money";
import { metadataFor } from "@/content/seo";
import { getOrdersForUser } from "@/server/orders";
import { requireFlag } from "@/server/require-commerce";

export const metadata = metadataFor("/account");

export default async function AccountPage() {
  requireFlag("ACCOUNTS_ENABLED");
  const data = await customerHistory();
  const orders = data.customer && flags.CHECKOUT_ENABLED ? await getOrdersForUser(data.customer.id) : [];

  return (
    <div className="container-page section">
      <CustomerAccount data={data} />
      {orders.length > 0 && (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {orders.map((order) => (
            <li key={order.id} className="py-4">
              <Link href={`/account/orders/${order.id}`} className="text-link">
                {order.id}
              </Link>
              <p className="type-caption mt-1">
                {order.status} · {formatPaise(order.totalPaise)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
