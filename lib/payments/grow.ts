import type { CreatePaymentParams, CreatePaymentResult, PaymentOutcome, PaymentProvider } from "@/lib/payments/types";

/**
 * TODO before enabling PAYMENT_PROVIDER=grow in production:
 *
 * 1. Open a free business account at https://grow.business and confirm the
 *    live fee plan (their site advertises both a no-monthly-fee
 *    pay-per-transaction tier and subscription tiers — pick the one that
 *    fits actual transaction volume once it's known).
 * 2. Get the real API key / terminal identifier from the Grow dashboard and
 *    put them in .env as GROW_API_KEY / GROW_TERMINAL_ID.
 * 3. Email Grow support to enable webhooks for the account — this is a
 *    manual step on their side, not self-service (confirmed via their
 *    developer docs as of the research behind this build).
 * 4. Confirm the exact request/response field names for creating a hosted
 *    payment page and the webhook payload shape against their real API
 *    docs/dashboard (not guessed here), and adjust the fetch calls below.
 * 5. Because Grow's webhook payload has no documented signature/HMAC
 *    scheme, verifyStatus() below must make its own authenticated call
 *    back to Grow with the API key to confirm the real status — never
 *    trust the webhook body's claimed status directly. The webhook route
 *    (app/api/payments/webhook/[provider]/route.ts) already calls
 *    verifyStatus() rather than reading the webhook body's status field,
 *    so this file just needs a real implementation of that call.
 */
export class GrowPaymentProvider implements PaymentProvider {
  name = "GROW" as const;

  async createPayment(_params: CreatePaymentParams): Promise<CreatePaymentResult> {
    throw new Error(
      "GrowPaymentProvider is not wired up to a real account yet. " +
        "See the TODO comment at the top of lib/payments/grow.ts, then set " +
        "PAYMENT_PROVIDER=grow in .env once GROW_API_KEY/GROW_TERMINAL_ID are real.",
    );
  }

  async verifyStatus(_providerTransactionId: string, _hint?: PaymentOutcome): Promise<PaymentOutcome> {
    throw new Error("GrowPaymentProvider.verifyStatus is not implemented yet — see lib/payments/grow.ts.");
  }
}
