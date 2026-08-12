import type { Coupon } from "@/app/generated/prisma/client";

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
  category: "CERAMICS" | "GEL_POLISH",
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
