import type { PaymentProvider } from "@/lib/payments/types";
import { MockPaymentProvider } from "@/lib/payments/mock";
import { GrowPaymentProvider } from "@/lib/payments/grow";
import { ManualPaymentProvider } from "@/lib/payments/manual";

let cached: PaymentProvider | undefined;

export function getPaymentProvider(): PaymentProvider {
  if (!cached) {
    const configured = process.env.PAYMENT_PROVIDER;
    if (configured === "grow") cached = new GrowPaymentProvider();
    else if (configured === "manual") cached = new ManualPaymentProvider();
    else if (configured === "mock") cached = new MockPaymentProvider();
    else {
      // Fail closed rather than silently falling back to Mock — an unset or
      // mistyped PAYMENT_PROVIDER in production would otherwise make every
      // booking/purchase completable for free via the mock webhook, with no
      // real payment ever collected.
      throw new Error(
        `PAYMENT_PROVIDER must be set to "mock", "manual", or "grow" (got: ${JSON.stringify(configured)})`,
      );
    }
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
