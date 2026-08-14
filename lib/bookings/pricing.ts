import type { Category, Coupon, Prisma } from "@/app/generated/prisma/client";

export class CouponError extends Error {}

/**
 * Applies a coupon's discount to a base price. The coupon's own validity
 * (active/expired/exhausted/category) is checked by the caller — this
 * function only does the arithmetic, so it can be reused for both booking
 * price and punch-card price without re-deriving the discount math.
 */
export function applyDiscount(baseAgorot: number, coupon: Coupon): number {
  const discounted =
    coupon.discountType === "PERCENT"
      ? baseAgorot - Math.round((baseAgorot * coupon.discountValue) / 100)
      : baseAgorot - coupon.discountValue;
  return Math.max(0, discounted);
}

export function isCouponCurrentlyValid(
  coupon: Coupon,
  category: Category,
  now: Date = new Date(),
): { valid: true } | { valid: false; reason: string } {
  if (!coupon.active) return { valid: false, reason: "קוד הקופון אינו פעיל" };
  if (coupon.categoryRestriction && coupon.categoryRestriction !== category) {
    return { valid: false, reason: "קוד הקופון אינו תקף לקטגוריה זו" };
  }
  if (coupon.validFrom && now < coupon.validFrom) {
    return { valid: false, reason: "קוד הקופון עדיין לא בתוקף" };
  }
  if (coupon.validUntil && now > coupon.validUntil) {
    return { valid: false, reason: "פג תוקף קוד הקופון" };
  }
  if (coupon.maxUses !== null && coupon.usesCount >= coupon.maxUses) {
    return { valid: false, reason: "קוד הקופון מוצה" };
  }
  return { valid: true };
}

/**
 * Increments a coupon's usesCount when a payment confirms — but only if it
 * hasn't already hit maxUses. Coupon validity is checked once, at hold/intent
 * creation (see isCouponCurrentlyValid above), and deliberately not reserved
 * then — two customers can create holds with the same limited-use code
 * before either pays, since reserving it would waste a use on whoever
 * abandons their hold (holds can sit for up to 7 days under manual/Bit
 * payment). Without this re-check at the point of actually incrementing,
 * every one of those racing holds would count the coupon as used when its
 * payment confirms, letting a maxUses=1 code serve unlimited customers as
 * long as they all grabbed a hold before the first one paid. This re-check
 * can't undo a discount already charged to an in-flight payment, but it does
 * stop the count from ever exceeding maxUses and stops anyone whose hold was
 * created *after* the cap was reached from being granted the discount too.
 */
export async function incrementCouponUseIfAllowed(tx: Prisma.TransactionClient, couponId: string): Promise<void> {
  const coupon = await tx.coupon.findUnique({ where: { id: couponId } });
  if (!coupon) return;
  if (coupon.maxUses !== null && coupon.usesCount >= coupon.maxUses) return;
  await tx.coupon.update({ where: { id: couponId }, data: { usesCount: { increment: 1 } } });
}
