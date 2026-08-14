import { prisma } from "@/lib/db";
import { applyDiscount, isCouponCurrentlyValid } from "@/lib/bookings/pricing";
import { getPaymentProvider } from "@/lib/payments";
import type { Category, Prisma } from "@/app/generated/prisma/client";
import { BookingError } from "@/lib/bookings/holds";

/**
 * Gives back a session consumed by a booking that's being cancelled — shared
 * by cancelling a single booking and bulk-cancelling every booking on a slot,
 * so both paths agree on the refund (previously only the single-booking path
 * did this, silently losing a paid-for session whenever the owner cancelled
 * an entire slot instead of one booking at a time).
 */
export async function refundPunchCardSession(tx: Prisma.TransactionClient, punchCardId: string): Promise<void> {
  const card = await tx.punchCard.update({
    where: { id: punchCardId },
    data: { remainingSessions: { increment: 1 } },
  });
  if (card.status === "DEPLETED" && card.remainingSessions > 0) {
    await tx.punchCard.update({ where: { id: card.id }, data: { status: "ACTIVE" } });
  }
}

export interface CreatePunchCardIntentInput {
  punchCardTypeId: string;
  /** Always the logged-in customer's id from the session — never a client-submitted value. */
  customerId: string;
  couponCode?: string;
}

export interface CreatePunchCardIntentResult {
  paymentId: string;
  amountAgorot: number;
  description: string;
  category: Category;
}

/** Shared by every punch-card issuance point (webhook, manual cash sale, manual-payment confirm). */
export function computePunchCardExpiry(issuedAt: Date, validityDays: number | null): Date | null {
  if (validityDays == null) return null;
  return new Date(issuedAt.getTime() + validityDays * 24 * 60 * 60 * 1000);
}

/**
 * Punch-card purchases don't reserve any scarce resource (unlike a time
 * slot), so unlike createBookingHold there's nothing to hold — we only need
 * a Payment row recording what to create once payment is confirmed. The
 * PunchCard row itself is materialized in the webhook handler, not here.
 */
export async function createPunchCardPurchaseIntent(
  input: CreatePunchCardIntentInput,
): Promise<CreatePunchCardIntentResult> {
  const now = new Date();

  const punchCardType = await prisma.punchCardType.findUnique({ where: { id: input.punchCardTypeId } });
  if (!punchCardType || !punchCardType.active) {
    throw new BookingError("סוג הכרטיסייה אינו זמין");
  }

  const customer = await prisma.customer.findUniqueOrThrow({ where: { id: input.customerId } });

  let priceAgorot = punchCardType.priceAgorot;
  let couponId: string | undefined;

  if (input.couponCode) {
    const coupon = await prisma.coupon.findUnique({ where: { code: input.couponCode.trim().toUpperCase() } });
    if (!coupon) throw new BookingError("קוד קופון לא נמצא");
    const validity = isCouponCurrentlyValid(coupon, punchCardType.category, now);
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
      intentPunchCardTypeId: punchCardType.id,
      intentCouponId: couponId,
      // Locked in now so a later admin edit to this type's sessionCount/
      // validityDays (a Bit-transfer confirmation can happen days later)
      // can't under/over-deliver relative to what was actually paid for.
      intentSessionCount: punchCardType.sessionCount,
      intentValidityDays: punchCardType.validityDays,
    },
  });

  return {
    paymentId: payment.id,
    amountAgorot: priceAgorot,
    description: punchCardType.name,
    category: punchCardType.category,
  };
}
