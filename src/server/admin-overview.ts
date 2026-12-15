import "server-only";
import { adminActor } from "./admin-access";
import { sql } from "drizzle-orm";
import { getDb } from "./db";
import { subscribers } from "./db/schema";

export async function adminOverview() {
  await adminActor();

  // A missing optional view must not hide waitlist activity or look like zero.
  const [waitlist, enquiries] = await Promise.allSettled([
    (async () => {
      const [row] = await getDb()
        .select({
          total: sql<number>`count(*)::int`,
          recent: sql<number>`(count(*) filter (where ${subscribers.consentAt} >= now() - interval '7 days'))::int`,
        })
        .from(subscribers)
        .where(sql`${subscribers.unsubscribedAt} is null`);
      return row;
    })(),
    (async () => {
      const [row] = await getDb().execute<{ total: number; recent: number }>(
        sql`select total, recent from public.enquiry_totals`,
      );
      return row;
    })(),
  ]);

  return {
    waitlist: waitlist.status === "fulfilled" ? waitlist.value : null,
    enquiries: enquiries.status === "fulfilled" ? enquiries.value : null,
  };
}
