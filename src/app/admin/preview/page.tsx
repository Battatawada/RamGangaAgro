import Link from "next/link";
import { sql } from "drizzle-orm";
import { adminActor } from "@/server/admin-access";
import { getDb } from "@/server/db";
import { publicFarm, type SettingsRow } from "@/server/farm-content";
import { RiceGallery } from "@/components/RiceGallery";

export default async function ShopPreview() {
  await adminActor();
  const [prices] = await getDb().execute<SettingsRow>(
    sql`select fields from farm_settings where section='pricing'`,
  );
  const { photos } = await publicFarm();
  const rice = photos.find(p => p.slot === "rice");
  return (
    <div className="container-page section">
      <p className="type-eyebrow text-green">Private reference rates · Public pack prices are managed under Bookings</p>
      <div className="mt-8 grid items-start gap-10 lg:grid-cols-2">
        {rice && <RiceGallery description={rice.description} secondary={photos.some(p => p.slot === "grain")} />}
        <div>
          <h1 className="type-h1">Raktshali rice</h1>
          <p className="type-deck mt-4">Mamoni, Baran district, Rajasthan</p>
          <dl className="my-8 border-b border-line">
            {Object.entries({ loose: "Loose grain · reference", packed: "Packed grain · estimate" }).map(([key, label]) => (
              <div className="flex flex-wrap justify-between gap-3 border-t border-line py-5" key={key}>
                <dt>{label}</dt>
                <dd className="font-semibold">{prices?.fields[key] ? "₹" + prices.fields[key] + " / kg" : "Pending"}</dd>
              </div>
            ))}
          </dl>
          <p>Wholesale quotes depend on quantity, packing, destination and freight. Confirm pack sizes, stock, taxes and dispatch terms before taking orders.</p>
          <div className="mt-8 flex flex-wrap gap-5">
            <Link className="text-link" href="/admin/settings">Edit private shop prices</Link>
            <Link className="text-link" href="/admin/bookings">Manage bookings</Link>
            <Link className="text-link" href="/admin/enquiries">Review buyer enquiries</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
