"use server";

import { after } from "next/server";
import { queueHindi, finishHindi, type Job } from "@/server/hindi-workflow";
import { ReviewError } from "@/server/hindi-review";
import { auth, reverificationError } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { adminActor } from "@/server/admin-access";
import { getDb, type Database } from "@/server/db";
import { auditLog } from "@/server/db/schema";
import {
  parseSettings,
  postSchema,
  sectionKey,
  photoSlot,
} from "@/server/farm-fields";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
class InputError extends Error {}

function requireChange(rows: unknown[]) {
  if (!rows.length)
    throw new InputError(
      "This record changed or was removed. Reload before saving.",
    );
}

async function mutate(tx: Tx, form: FormData, action: string) {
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

  const uuid = z.uuid().parse(id);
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

export async function saveAdmin(form: FormData) {
  const actor = await adminActor();
  const session = await auth();
  if (session.userId !== actor || !session.has({ reverification: "strict" }))
    return reverificationError("strict");
  const action = String(form.get("operation"));
  let job: Job | undefined;
  try {
    job = await getDb().transaction(async (tx) => {
      const targetId = action === "hindi" ? String(form.get("id")) : await mutate(tx, form, action);
      const change = await queueHindi(tx, action, targetId, form);
      await tx.insert(auditLog).values({
        action: action === "hindi" ? "admin.hindi." + form.get("intent") : "admin." + action,
        actorClerkUserId: actor,
        targetType: action === "hindi" ? String(form.get("kind")) : action,
        targetId,
      });
      return change;
    });
  } catch (error) {
    if (error instanceof InputError || error instanceof ReviewError) return { error: error.message };
    return {
      error:
        action === "post"
          ? "Could not save. Check that the slug is unique and try again."
          : "Could not save. Check the fields and database setup, then try again.",
    };
  }
  if (job?.review.phase === "pending") {
    const task = job;
    after(async () => {
      await finishHindi(task, async text => {
        const { translateHindi } = await import("@/server/translate-hindi");
        return translateHindi(text);
      });
    });
  }
  revalidatePath("/", "layout");
  return { saved: true, hindi: job?.review.phase, target: job ? job.kind + "-" + job.id : undefined };
}
