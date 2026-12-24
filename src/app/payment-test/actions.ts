"use server";

import { z } from "zod";
import { getRateLimiter } from "@/server/rate-limit";
import { getClientIp } from "@/server/actions/request-context";
import { rateLimitSubject } from "@/server/rate-limit-policy";
import { findTest, finishTest, startTest, resumeTest } from "@/server/payments/test-orders";
import { flushTestMail } from "@/server/payments/test-mail";

const action = z.enum(["begin", "resume", "check", "completed", "failed"]);

export async function paymentStep(id: string, attempt: number, intent: z.infer<typeof action>) {
  if (!z.uuid().safeParse(id).success || !Number.isInteger(attempt) || !action.safeParse(intent).success)
    return { error: true };
  try {
    const ip = rateLimitSubject(await getClientIp());
    if (!(await getRateLimiter().check("payment-test:" + ip, 40, 60))) return { error: true };
    const row = await findTest(id);
    if (!row || row.attempt !== attempt) return { error: true };
    let url: string | undefined;
    if (intent === "begin") url = await startTest(id, attempt);
    else if (intent === "resume") url = resumeTest(row);
    else await finishTest(row, intent === "check" ? undefined : intent);
    await flushTestMail(id).catch(() => false);
    return { url };
  } catch {
    return { error: true };
  }
}
