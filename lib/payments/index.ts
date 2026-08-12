import type { PaymentProvider } from "@/lib/payments/types";
import { MockPaymentProvider } from "@/lib/payments/mock";
import { GrowPaymentProvider } from "@/lib/payments/grow";

let cached: PaymentProvider | undefined;

export function getPaymentProvider(): PaymentProvider {
  if (!cached) {
    cached = process.env.PAYMENT_PROVIDER === "grow" ? new GrowPaymentProvider() : new MockPaymentProvider();
  }
  return cached;
}

/** Used by the webhook route, where the provider is named in the URL rather than read from env. */
export function getProviderByName(name: string): PaymentProvider {
  if (name === "grow") return new GrowPaymentProvider();
  if (name === "mock") return new MockPaymentProvider();
  throw new Error(`Unknown payment provider: ${name}`);
}
