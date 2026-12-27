import sharp from "sharp";
import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import { contentEnabled } from "@/server/farm-content";
import { photoSlot } from "@/server/farm-fields";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slot: string }> },
) {
  const slot = photoSlot.safeParse((await params).slot);
  if (!contentEnabled() || !slot.success)
    return new Response(null, { status: 404 });
  const [row] = await getDb().execute<{ image: Buffer }>(
    sql`select image from farm_photos where slot=${slot.data}`,
  );
  if (!row) return new Response(null, { status: 404 });
  // Only cache public derivatives. Keep the original available for full-size viewing.
  const width = new URL(request.url).searchParams.get("w");
  const sized = width === "320" || width === "800" || width === "1200";
  const bytes = sized ? await sharp(row.image)
    .resize({ width: Number(width), withoutEnlargement: true })
    .webp({ quality: 81 }).toBuffer() : row.image;
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": sized ? "public, max-age=300, s-maxage=3600, stale-while-revalidate=60" : "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
