import { prisma } from "@/lib/db";
import { applyDiscount, isCouponCurrentlyValid } from "@/lib/bookings/pricing";
import { getPaymentProvider } from "@/lib/payments";
import type { Category } from "@/app/generated/prisma/client";
import { BookingError } from "@/lib/bookings/holds";

export interface CreateSubscriptionIntentInput {
  subscriptionTypeId: string;
  /** Always the logged-in customer's id from the session — never a client-submitted value. */
  customerId: string;
  couponCode?: string;
}

export interface CreateSubscriptionIntentResult {
  paymentId: string;
  amountAgorot: number;
  description: string;
  category: Category;
}

/**
 * A subscription is a fixed-schedule pass (e.g. "twice a week for a month")
 * rather than a booking against specific TimeSlot rows — the owner runs the
 * recurring class in person and just needs to know who currently holds a
 * valid pass. Like punch cards, there's nothing to hold at intent time; the
 * Subscription row itself (with its start/end dates) is materialized once
 * payment is confirmed — see the webhook handler and
 * confirmPendingSubscriptionPayment.
 */
export async function createSubscriptionPurchaseIntent(
  input: CreateSubscriptionIntentInput,
): Promise<CreateSubscriptionIntentResult> {
  const now = new Date();

  const subscriptionType = await prisma.subscriptionType.findUnique({ where: { id: input.subscriptionTypeId } });
  if (!subscriptionType || !subscriptionType.active) {
    throw new BookingError("סוג המנוי אינו זמין");
  }

  const customer = await prisma.customer.findUniqueOrThrow({ where: { id: input.customerId } });

  let priceAgorot = subscriptionType.priceAgorot;
  let couponId: string | undefined;

  if (input.couponCode) {
    const coupon = await prisma.coupon.findUnique({ where: { code: input.couponCode.trim().toUpperCase() } });
    if (!coupon) throw new BookingError("קוד קופון לא נמצא");
    const validity = isCouponCurrentlyValid(coupon, subscriptionType.category, now);
    if (!validity.valid) throw new BookingError(validity.reason);
    priceAgorot = applyDiscount(priceAgorot, coupon);
    couponId = coupon.id;
  }

  const payment = await prisma.payment.create({
    data: {
      provider: getPaymentProvider().name,
      amountAgorot: priceAgorot,
      method: "CREDIT_CARD",
      status: "PENDING",
      intentCustomerId: customer.id,
      intentSubscriptionTypeId: subscriptionType.id,
      intentCouponId: couponId,
      // Locked in now so a later admin edit to this type's durationDays (a
      // Bit-transfer confirmation can happen days later) can't shorten/
      // lengthen what was actually paid for.
      intentDurationDays: subscriptionType.durationDays,
    },
  });

  return {
    paymentId: payment.id,
    amountAgorot: priceAgorot,
    description: subscriptionType.name,
    category: subscriptionType.category,
  };
}

/** Shared by every subscription issuance point (webhook, manual issue, manual-payment confirm). */
export function computeSubscriptionEndDate(startDate: Date, durationDays: number): Date {
  return new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);
}
