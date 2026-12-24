import "server-only";
import { parseTransactionalSender } from "@/lib/email-sender";

type SendInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

export type SendResult =
  | { sent: true }
  | { sent: false; reason: "not_configured" | "provider_error" };

const BREVO_SEND_URL = "https://api.brevo.com/v3/smtp/email";

/**
 * Transactional mail via Brevo when BREVO_API_KEY and TRANSACTIONAL_FROM_EMAIL
 * are set. Otherwise the send is skipped so forms still work in development.
 */
export async function sendTransactionalEmail(
  input: SendInput,
  config?: { key: string; from: string },
): Promise<SendResult> {
  const apiKey = (config ? config.key : process.env.BREVO_API_KEY)?.trim();
  const fromRaw = (config?.from ?? process.env.TRANSACTIONAL_FROM_EMAIL)?.trim();
  const sender = fromRaw ? parseTransactionalSender(fromRaw) : null;

  if (!apiKey || !sender) {
    return { sent: false, reason: "not_configured" };
  }

  const replyRaw = (config?.from ?? process.env.TRANSACTIONAL_REPLY_TO)?.trim();
  const replyTo = replyRaw ? parseTransactionalSender(replyRaw) : null;

  const body: Record<string, unknown> = {
    sender,
    to: [{ email: input.to.trim() }],
    subject: input.subject,
    textContent: input.text,
    htmlContent: input.html,
  };

  if (replyTo) {
    body.replyTo = replyTo;
  }

  try {
    const response = await fetch(BREVO_SEND_URL, {
      method: "POST",
      signal: AbortSignal.timeout(5000),
      headers: {
        accept: "application/json",
        "api-key": apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      // Never log a raw provider response. It can contain recipient information.
      const message = response.status === 401 ? await response.text() : "";
      const reason = /\bip\b/i.test(message) ? "network restriction"
        : response.status === 401 ? "credentials" : "provider";
      console.error("Transactional email refused.", { status: response.status, reason });
      return { sent: false, reason: "provider_error" };
    }

    return { sent: true };
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : "Transactional email failed.",
    );
    return { sent: false, reason: "provider_error" };
  }
}

export function contactAutoReplyCopy(): { subject: string; text: string } {
  return {
    subject: "We received your note — Ram Ganga Naturals",
    text: [
      "Thank you for writing to Ram Ganga Naturals.",
      "",
      "Your message is stored for the farm to read. This is an automatic confirmation, not a personal reply.",
      "",
      "Ram Ganga Naturals",
      "https://rgagro.me",
    ].join("\n"),
  };
}
