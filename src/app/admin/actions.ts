"use server";

import { after } from "next/server";
import { queueHindi, finishHindi, type Job } from "@/server/hindi-workflow";
import { ReviewError } from "@/server/hindi-review";
import { auth, reverificationError } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { adminActor } from "@/server/admin-access";
import { getDb } from "@/server/db";
import { auditLog } from "@/server/db/schema";
import { InputError, mutate } from "@/server/admin-mutations";
import { flushBookingMail } from "@/server/booking-mail";
import { administerTest, TestError } from "@/server/payments/test-orders";
import { flushTestMail } from "@/server/payments/test-mail";

export async function saveAdmin(form: FormData) {
  const actor = await adminActor();
  const session = await auth();
  if (session.userId !== actor || !session.has({ reverification: "strict" }))
    return reverificationError("strict");
  const action = String(form.get("operation"));
  let job: Job | undefined;
  let mailTarget: { id: string; revision: number } | undefined;
  let paymentMail: string | undefined;
  try {
    job = await getDb().transaction(async (tx) => {
      if (["payment-test","delete-payment-test","retry-test-mail"].includes(action)) {
        const targetId = await administerTest(tx,form,action);
        await tx.insert(auditLog).values({action:"admin."+action,actorClerkUserId:actor,
          targetType:"payment-test",targetId});
        if (action==="retry-test-mail" || (action==="payment-test" && form.get("recipient"))) paymentMail=targetId;
        return;
      }
      const targetId = action === "hindi" ? String(form.get("id")) : await mutate(tx, form, action, target => { mailTarget = target; });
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
    if (error instanceof InputError || error instanceof ReviewError || error instanceof TestError) return { error: error.message };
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
  const mail = paymentMail ? { complete:await flushTestMail(paymentMail).catch(()=>false) }
    : mailTarget ? await flushBookingMail(mailTarget) : undefined;
  revalidatePath("/", "layout");
  return { saved: true, mail: mail?.complete, hindi: job?.review.phase, target: job ? job.kind + "-" + job.id : undefined };
}
