import type { EmailProvider, SendEmailParams } from "@/lib/email/types";

/**
 * TODO before enabling EMAIL_PROVIDER=resend in production:
 * 1. Open a free account at https://resend.com (3,000 emails/month free as
 *    of when this was written — reconfirm current limits on their pricing
 *    page, since free-tier terms change).
 * 2. Get an API key from the Resend dashboard, put it in .env as
 *    RESEND_API_KEY.
 * 3. Set EMAIL_FROM in .env, e.g. `MeetApps <hello@yourdomain.com>`. Resend
 *    requires the sending domain to be verified (DNS records) before you can
 *    send to arbitrary recipients — their shared test address only reliably
 *    delivers to your own account email until a domain is verified. Verify
 *    a real domain before relying on this for real customers.
 * No npm package needed — this calls Resend's REST API directly with fetch.
 */
export class ResendEmailProvider implements EmailProvider {
  name = "resend" as const;

  async send(params: SendEmailParams): Promise<void> {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;
    if (!apiKey || !from) {
      throw new Error("RESEND_API_KEY and EMAIL_FROM must be set in .env to send real email via Resend.");
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: params.to, subject: params.subject, html: params.html }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Resend API error (${res.status}): ${body}`);
    }
  }
}
