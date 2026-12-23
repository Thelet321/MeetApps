import type { EmailProvider } from "@/lib/email/types";
import { ConsoleEmailProvider } from "@/lib/email/console";
import { ResendEmailProvider } from "@/lib/email/resend";

let cached: EmailProvider | undefined;

/**
 * False while EMAIL_PROVIDER is the console mock — emails are only logged,
 * never delivered, so flows that depend on the customer receiving one (like
 * password reset links) must not be offered.
 */
export function isEmailDeliveryEnabled(): boolean {
  return process.env.EMAIL_PROVIDER === "resend";
}

export function getEmailProvider(): EmailProvider {
  if (!cached) {
    cached = isEmailDeliveryEnabled() ? new ResendEmailProvider() : new ConsoleEmailProvider();
  }
  return cached;
}
