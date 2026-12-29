import { grains } from "@/content/bookings";
import { publicFarm } from "@/server/farm-content";
import { z } from "zod";
import { insertContactMessage } from "@/server/db/repositories";
import { contactAutoReplyCopy, sendTransactionalEmail } from "@/server/mail";
import { getRateLimiter } from "@/server/rate-limit";
import { bucketsFor } from "@/server/rate-limit-policy";
import { wholesaleRules, type wholesaleSchema } from "@/server/validation";
import { fieldErrorsFrom, messages, type ActionResult } from "../result";

export function wholesaleRecipients(value = process.env.WHOLESALE_ALERT_EMAILS ?? "") {
  return [
    ...new Set(
      value
        .split(",")
        .map((v) => v.trim().toLowerCase())
        .filter((v) => z.email().safeParse(v).success),
    ),
  ];
}

function formatWholesaleMessage(data: z.infer<typeof wholesaleSchema>): string {
  return [
    "[Wholesale enquiry]",
    `Product: ${data.product}`,
    `Quantity (kg): ${data.quantityKg}`,
    `Destination: ${data.destination}`,
    `Company: ${data.company}`,
    `Phone: ${data.phone}`,
    `GSTIN: ${data.gstin}`,
    `Sample requested: ${data.sample === "on" ? "yes" : "no"}`,
    ...(data.requirements ? ["Buyer requirements: " + data.requirements] : []),
  ].join("\n");
}

export async function submitWholesale(
  input: unknown,
  context: { ip: string },
): Promise<ActionResult> {
  const { policy } = await publicFarm();
  const parsed = wholesaleRules(Number(policy.minimum), policy.gst === "required").safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: messages.contactFailed,
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const data = parsed.data;

  try {
    const limiter = getRateLimiter();
    for (const bucket of bucketsFor("contact", context.ip)) {
      if (!(await limiter.check(bucket.key, bucket.limit, bucket.windowSeconds))) {
        return { ok: false, message: messages.contactTooMany };
      }
    }

    await insertContactMessage({
      name: data.name,
      email: data.email,
      message: formatWholesaleMessage(data),
    });

    const confirmation = contactAutoReplyCopy();
    const alerts = wholesaleRecipients().map((to) =>
      sendTransactionalEmail({
        to,
        subject:
          "Wholesale enquiry · " +
          grains[data.product][0] +
          " · " +
          data.quantityKg +
          " kg",
        text: [
          "A business has asked for a quote through rgagro.me.",
          "",
          "Name: " + data.name,
          "Email: " + data.email,
          formatWholesaleMessage(data),
          "",
          "Review and record follow-up at https://rgagro.me/admin/enquiries",
        ].join("\n"),
      }),
    );
    // The enquiry is already saved. A mail outage must not prompt a duplicate submission.
    await Promise.allSettled([
      ...alerts,
      sendTransactionalEmail({
        to: data.email,
        subject: confirmation.subject,
        text: [
          confirmation.text,
          "",
          "Your wholesale enquiry was stored for the farm to review.",
        ].join("\n"),
      }),
    ]);
  } catch {
    return { ok: false, message: messages.contactFailed };
  }

  return { ok: true };
}
