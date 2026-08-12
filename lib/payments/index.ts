import type { PaymentProvider } from "@/lib/payments/types";
import { MockPaymentProvider } from "@/lib/payments/mock";
import { GrowPaymentProvider } from "@/lib/payments/grow";
import { ManualPaymentProvider } from "@/lib/payments/manual";

let cached: PaymentProvider | undefined;

export function getPaymentProvider(): PaymentProvider {
  if (!cached) {
    if (process.env.PAYMENT_PROVIDER === "grow") cached = new GrowPaymentProvider();
    else if (process.env.PAYMENT_PROVIDER === "manual") cached = new ManualPaymentProvider();
    else cached = new MockPaymentProvider();
  }
  return cached;
}

/** Used by the webhook route, where the provider is named in the URL rather than read from env. */
export function getProviderByName(name: string): PaymentProvider {
  if (name === "grow") return new GrowPaymentProvider();
  if (name === "mock") return new MockPaymentProvider();
  if (name === "manual") return new ManualPaymentProvider();
  throw new Error(`Unknown payment provider: ${name}`);
}
