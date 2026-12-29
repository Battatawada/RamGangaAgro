import "server-only";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { bookingUpdate, packUpdate, stockGrams, updateProblem } from "./booking-rules";
import type { Receipt } from "@/content/bookings";
import type { Database } from "@/server/db";
import {
  parseSettings,
  postSchema,
  sectionKey,
  photoSlot,
} from "@/server/farm-fields";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export class InputError extends Error {}

function requireChange(rows: unknown[]) {
  if (!rows.length)
    throw new InputError(
      "This record changed or was removed. Reload before saving.",
    );
}

export async function mutate(tx: Tx, form: FormData, action: string,
  onBookingMail?: (target: { id: string; revision: number }) => void) {
  const id = form.get("id");
  const revision = z.coerce
    .number()
    .int()
    .nonnegative()
    .parse(form.get("revision"));
  if (action === "settings") {
    const key = sectionKey.parse(id);
    const result = parseSettings(key, form);
    if (!result.fields)
      throw new InputError("Check the value for " + result.error + ".");
    const fields = JSON.stringify(result.fields);
    const rows =
      revision === 0
        ? await tx.execute(sql`insert into farm_settings(section, fields) values(${key}, ${fields}::jsonb)
          on conflict do nothing returning section`)
        : await tx.execute(sql`update farm_settings set fields=${fields}::jsonb, revision=revision+1,
          updated_at=now() where section=${key} and revision=${revision} returning section`);
    requireChange(rows);
    return key;
  }

  if (action === "post") {
    const parsed = postSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success)
      throw new InputError(
        "Check " +
          String(parsed.error.issues[0].path[0]) +
          ". Use lowercase words separated by hyphens for the slug.",
      );
    const p = parsed.data;
    const published = p.state === "published";
    const rows =
      id === "new"
        ? await tx.execute<{
            id: string;
          }>(sql`insert into farm_posts(slug,title,excerpt,body,byline,crop,published_on,published)
          values(${p.slug},${p.title},${p.excerpt},${p.body},${p.byline},${p.crop},${p.published_on},${published}) returning id`)
        : await tx.execute<{
            id: string;
          }>(sql`update farm_posts set slug=${p.slug}, title=${p.title},
          excerpt=${p.excerpt}, body=${p.body}, byline=${p.byline}, crop=${p.crop},
          published_on=${p.published_on}, published=${published}, updated_at=now(), revision=revision+1
          where id=${z.uuid().parse(id)} and revision=${revision} returning id`);
    requireChange(rows);
    return rows[0].id;
  }

  if (action === "photo") {
    const key = photoSlot.parse(id);
    const description = z
      .string()
      .trim()
      .min(1)
      .max(250)
      .parse(form.get("description"));
    const file = form.get("image");
    if (!(file instanceof File) || !file.size || file.size > 900000)
      throw new InputError("Choose a photo under 900 KB.");
    const sharp = (await import("sharp")).default;
    const image = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 24000000,
    });
    const info = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(info.format))
      throw new InputError("Choose a JPEG, PNG or WebP photo.");
    const bytes = await image
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp()
      .toBuffer();
    await tx.execute(sql`insert into farm_photos(slot,description,image) values(${key},${description},decode(${bytes.toString("base64")},'base64'))
      on conflict(slot) do update set description=excluded.description, image=excluded.image, updated_at=now()`);
    return key;
  }

  if (
    (action.startsWith("delete-") || action === "unsubscribe") &&
    form.get("confirm") !== "on"
  )
    throw new InputError("Confirm removal first.");
  if (action === "delete-photo") {
    const key = photoSlot.parse(id);
    requireChange(
      await tx.execute(
        sql`delete from farm_photos where slot=${key} returning slot`,
      ),
    );
    return key;
  }

  if (action === "retail-pack") {
    const crop = z.enum(["raktshali-rice","bajra","wheat"]).parse(id);
    const parsed = packUpdate.safeParse(Object.fromEntries(form));
    if (!parsed.success) throw new InputError("Check the pack price. Leave flat delivery blank for India Post estimates.");
    const v = parsed.data;
    requireChange(await tx.execute(sql`update retail_packs set price_paise=${v.price},freight_paise=${v.freight},
      review_postage=${v.reviewPostage === "on"},revision=revision+1 where crop=${crop} and grams=${v.grams} and revision=${revision} returning grams`));
    return crop+"-"+v.grams;
  }
  if (action === "booking-availability") {
    const crop = z.enum(["raktshali-rice","bajra","wheat"]).parse(id);
    const accepting = z.enum(["yes","no"]).parse(form.get("accepting")) === "yes";
    const stock = stockGrams.safeParse(form.get("stockKg"));
    if (!stock.success) throw new InputError("Enter the available weight in multiples of 0.5 kg.");
    requireChange(await tx.execute(sql`update booking_availability set accepting=${accepting},stock_grams=${stock.data},revision=revision+1
      where crop=${crop} and revision=${revision} returning crop`));
    return crop;
  }
  const uuid = z.uuid().parse(id);
  if (action === "retry-booking-mail") {
    requireChange(await tx.execute(sql`select id from harvest_bookings where id=${uuid}
      and revision=${revision} and mail_pending and (mail_until is null or mail_until < now())`));
    onBookingMail?.({ id: uuid, revision });
    return uuid;
  }
  if (action === "booking") {
    const parsed = bookingUpdate.safeParse(Object.fromEntries(form));
    if (!parsed.success) throw new InputError("Check the price, freight, status and notes.");
    const v = parsed.data;
    const [before] = await tx.execute<Pick<Receipt,"status"|"crop"|"grams"|"packs"|"freight_paise"|"payu_invoice">>(sql`
      select status,crop,grams,packs,payu_invoice,freight_paise from harvest_bookings
      where id=${uuid} and revision=${revision} for update`);
    if (!before) throw new InputError("This booking changed. Reload before saving.");
    if (before.payu_invoice && v.status === "cancelled")
      throw new InputError("Paid order. Review and resolve the refund in PayU before reconciling inventory.");
    const problem = updateProblem(before.status,v);
    if (problem) throw new InputError(problem);
    const confirming = before.status === "requested" && v.status === "confirmed";
    const freight = before.freight_paise ?? (confirming ? v.postage ?? null : null);
    if (confirming && freight === null)
      throw new InputError("Enter the agreed delivery fee, including tax. Enter 0 only for free delivery.");
    const delta = before.status==="requested" && v.status==="confirmed" ? -before.packs
      : ["confirmed","packed"].includes(before.status) && v.status==="cancelled" ? before.packs : 0;
    if (delta) {
      const grams = delta * before.grams;
      const changed = await tx.execute(sql`update booking_availability set stock_grams=stock_grams+${grams},revision=revision+1
        where crop=${before.crop} and stock_grams+${grams}>=0 returning crop`);
      if(!changed.length) throw new InputError("Insufficient grain. Check shared stock before confirming.");
    }
    const changedStage = before.status !== v.status;
    requireChange(await tx.execute(sql`update harvest_bookings set status=${v.status},
      ${changedStage ? sql`mail_pending=true,mail_queue=mail_queue || ${JSON.stringify([{status:v.status, freight, tracking:v.tracking}])}::jsonb,` : sql``}
      tracking=${v.tracking},note=${v.note},freight_paise=${freight},
      revision=revision+1,updated_at=now() where id=${uuid} and revision=${revision} returning id`));
    if (changedStage) onBookingMail?.({ id: uuid, revision: revision + 1 });
    return uuid;
  }
  if (action === "delete-booking") {
    if (form.get("confirm") !== "on") throw new InputError("Confirm permanent removal.");
    requireChange(await tx.execute(sql`delete from harvest_bookings where id=${uuid}
      and payu_invoice is null and status in ('cancelled','delivered') and revision=${revision} returning id`));
    return uuid;
  }
  if (action === "delete-post") {
    requireChange(
      await tx.execute(
        sql`delete from farm_posts where id=${uuid} and revision=${revision} returning id`,
      ),
    );
  } else if (action === "unsubscribe") {
    requireChange(
      await tx.execute(sql`update subscribers set unsubscribed_at=now()
      where id=${uuid} and unsubscribed_at is null returning id`),
    );
  } else if (action === "delete-subscriber") {
    requireChange(
      await tx.execute(
        sql`delete from subscribers where id=${uuid} and unsubscribed_at is not null returning id`,
      ),
    );
  } else if (action === "enquiry") {
    const status = z
      .enum(["new", "in_progress", "replied", "archived"])
      .parse(form.get("status"));
    const note = z.string().trim().max(2000).parse(form.get("note"));
    const rows = await tx.execute(sql`update enquiry_progress set status=${status},note=${note},updated_at=now(),revision=revision+1
          where message_id=${uuid} and revision=${revision} returning message_id`);
    requireChange(rows);
  } else {
    throw new InputError("Unknown operation.");
  }
  return uuid;
}
