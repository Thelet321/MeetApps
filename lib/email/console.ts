import type { EmailProvider, SendEmailParams } from "@/lib/email/types";

/**
 * Default local-dev provider — logs instead of sending, since sending real
 * email needs a real provider account/API key (see lib/email/resend.ts) that
 * can't be set up on the owner's behalf. Switch EMAIL_PROVIDER=resend in
 * .env once RESEND_API_KEY/EMAIL_FROM are real.
 */
export class ConsoleEmailProvider implements EmailProvider {
  name = "console" as const;

  async send(params: SendEmailParams): Promise<void> {
    console.log(
      `\n--- [EMAIL not sent — EMAIL_PROVIDER=console] ---\nTo: ${params.to}\nSubject: ${params.subject}\n${params.html}\n---\n`,
    );
  }
}
