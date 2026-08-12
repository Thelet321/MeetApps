import type { CreatePaymentParams, CreatePaymentResult, PaymentOutcome, PaymentProvider } from "@/lib/payments/types";

/**
 * Simulates a hosted checkout for local development/demos — no real money
 * moves. The customer is sent to /pay/mock/[paymentId], which is a page in
 * this app (not an external provider) that lets them simulate success or
 * failure. There's no external system of record, so verifyStatus can't add
 * anything beyond what the webhook already told us; it exists to satisfy
 * the PaymentProvider contract so GrowPaymentProvider is a drop-in swap.
 */
export class MockPaymentProvider implements PaymentProvider {
  name = "MOCK" as const;

  async createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult> {
    const baseUrl = process.env.APP_BASE_URL ?? "http://localhost:3000";
    const url = new URL(`/pay/mock/${params.paymentId}`, baseUrl);
    url.searchParams.set("amount", String(params.amountAgorot));
    url.searchParams.set("description", params.description);
    url.searchParams.set("successUrl", params.successUrl);
    url.searchParams.set("failUrl", params.failUrl);
    return {
      redirectUrl: url.toString(),
      providerTransactionId: `mock_${params.paymentId}`,
    };
  }

  async verifyStatus(_providerTransactionId: string, hint?: PaymentOutcome): Promise<PaymentOutcome> {
    return hint ?? "COMPLETED";
  }
}
