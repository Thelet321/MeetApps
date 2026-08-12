export interface CreatePaymentParams {
  /** Our internal Payment.id — passed through so the provider's callback can reference it. */
  paymentId: string;
  amountAgorot: number;
  description: string;
  successUrl: string;
  failUrl: string;
}

export interface CreatePaymentResult {
  redirectUrl: string;
  providerTransactionId: string;
}

export type PaymentOutcome = "COMPLETED" | "FAILED" | "PENDING";

export interface PaymentProvider {
  name: "MOCK" | "GROW" | "MANUAL";
  createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult>;
  /**
   * Called after a webhook notification to get the authoritative status.
   * Never trust a webhook body's claimed status by itself — always confirm
   * against the provider (this call is where that confirmation happens).
   * `hint` is only meaningful for MockPaymentProvider, which has no real
   * external system to re-check against; real providers must ignore it and
   * do their own authenticated lookup.
   */
  verifyStatus(providerTransactionId: string, hint?: PaymentOutcome): Promise<PaymentOutcome>;
}
