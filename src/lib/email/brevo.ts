/**
 * Email delivery via Brevo (formerly Sendinblue) HTTP API for Next.js
 * server code (API routes and route handlers).
 *
 * Counterpart of supabase/functions/_shared/brevoEmail.ts, which serves the
 * Deno edge functions; this variant reads Node's process.env.
 *
 * Env vars:
 *   BREVO_API_KEY         Brevo API key (required to send)
 *   BREVO_FROM_EMAIL      sender email (falls back to INVOICE_FROM_EMAIL)
 *   BREVO_FROM_NAME       sender name (falls back to INVOICE_SELLER_NAME, then "Stamp.AI")
 */

import { captureError } from "@/lib/observability/errorCapture";

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

/**
 * A failed send is reported to Sentry, not only the server log: a
 * confirmation email that never leaves leaves no other trace. The report
 * carries the cause (missing configuration, Brevo's HTTP status and error
 * code) but never the recipient, subject or body.
 */
function reportSendFailure(reason: string, metadata?: Record<string, unknown>) {
  captureError(new Error(`Brevo email not sent: ${reason}`), {
    service: "BrevoEmail",
    action: "send",
    metadata,
  });
}

export interface SendBrevoEmailParamsI {
  to: string;
  subject: string;
  htmlContent: string;
}

/**
 * Send a transactional email via Brevo.
 * Returns true when the email was sent, false when skipped or failed.
 */
export async function sendBrevoEmail(
  params: SendBrevoEmailParamsI,
): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;

  if (!apiKey) {
    reportSendFailure("BREVO_API_KEY is not configured");
    return false;
  }

  const fromEmail = process.env.BREVO_FROM_EMAIL ||
    process.env.INVOICE_FROM_EMAIL;
  const fromName = process.env.BREVO_FROM_NAME ||
    process.env.INVOICE_SELLER_NAME || "Stamp.AI";

  if (!fromEmail) {
    reportSendFailure("BREVO_FROM_EMAIL or INVOICE_FROM_EMAIL is not configured");
    return false;
  }

  const payload = {
    sender: {
      email: fromEmail,
      name: fromName,
    },
    to: [{ email: params.to }],
    subject: params.subject,
    htmlContent: params.htmlContent,
  };

  try {
    const response = await fetch(BREVO_API_URL, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      // Provider bodies can echo recipient or message data; keep only
      // Brevo's error code (e.g. "unauthorized" for a key used from an
      // IP address the account has not authorized).
      const body: unknown = await response.json().catch(() => null);
      const brevoCode = typeof body === "object" && body !== null &&
          "code" in body && typeof body.code === "string"
        ? body.code
        : undefined;
      reportSendFailure(`Brevo responded ${response.status}`, {
        status: response.status,
        brevoCode,
      });
      return false;
    }

    const result = await response.json();
    console.log("Email sent via Brevo", { messageId: result.messageId });
    return true;
  } catch (error) {
    reportSendFailure(
      `request failed: ${error instanceof Error ? error.message : "unknown error"}`,
    );
    return false;
  }
}
