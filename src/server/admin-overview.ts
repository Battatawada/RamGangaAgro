import "server-only";
import { notFound } from "next/navigation";
import { sql } from "drizzle-orm";
import { requireAdmin } from "./auth/require-admin";
import { getDb } from "./db";
import { subscribers } from "./db/schema";
import { isEnabled } from "./flags";

export async function adminOverview() {
  if (!isEnabled("ADMIN_UI_ENABLED")) notFound();
  if (!(await requireAdmin()).ok) notFound();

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
