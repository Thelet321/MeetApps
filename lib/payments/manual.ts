import type { CreatePaymentParams, CreatePaymentResult, PaymentOutcome, PaymentProvider } from "@/lib/payments/types";

/**
 * No real payment gateway at all — for a business not ready to take online
 * payments yet. Customers register, then see instructions to transfer via
 * Bit directly to the owner's personal number and message their name; the
 * owner confirms receipt herself from /admin (see the
 * markBookingPaidManually action). Because confirmation is manual and can
 * take hours/days rather than seconds, lib/bookings/holds.ts gives bookings
 * a much longer hold when this provider is active — see MANUAL_HOLD_MINUTES.
 */
export class ManualPaymentProvider implements PaymentProvider {
  name = "MANUAL" as const;

  async createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult> {
    const baseUrl = process.env.APP_BASE_URL ?? "http://localhost:3000";
    const url = new URL(`/pay/manual/${params.paymentId}`, baseUrl);
    return {
      redirectUrl: url.toString(),
      providerTransactionId: `manual_${params.paymentId}`,
    };
  }

  async verifyStatus(): Promise<PaymentOutcome> {
    // Never resolved automatically — only the admin's manual confirmation
    // (lib/bookings/manual-confirm.ts) moves this out of PENDING.
    return "PENDING";
  }
}
