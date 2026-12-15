import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import { contentEnabled } from "@/server/farm-content";
import { photoSlot } from "@/server/farm-fields";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slot: string }> },
) {
  const slot = photoSlot.safeParse((await params).slot);
  if (!contentEnabled() || !slot.success)
    return new Response(null, { status: 404 });
  const [row] = await getDb().execute<{ image: Buffer }>(
    sql`select image from farm_photos where slot=${slot.data}`,
  );
  if (!row) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.image), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
