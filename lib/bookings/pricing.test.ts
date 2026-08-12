import { describe, expect, it } from "vitest";
import { applyDiscount, isCouponCurrentlyValid } from "@/lib/bookings/pricing";
import type { Coupon } from "@/app/generated/prisma/client";

function makeCoupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    id: "coupon_1",
    code: "TEST10",
    discountType: "PERCENT",
    discountValue: 10,
    categoryRestriction: null,
    maxUses: null,
    usesCount: 0,
    validFrom: null,
    validUntil: null,
    active: true,
    createdAt: new Date(),
    ...overrides,
  };
}

describe("applyDiscount", () => {
  it("applies a percentage discount and rounds to the nearest agora", () => {
    expect(applyDiscount(12000, makeCoupon({ discountType: "PERCENT", discountValue: 10 }))).toBe(10800);
    expect(applyDiscount(999, makeCoupon({ discountType: "PERCENT", discountValue: 33 }))).toBe(669); // 999 - round(329.67)=330
  });

  it("applies a fixed-agorot discount", () => {
    expect(applyDiscount(12000, makeCoupon({ discountType: "FIXED_AGOROT", discountValue: 2000 }))).toBe(10000);
  });

  it("never goes below zero even if the discount exceeds the price", () => {
    expect(applyDiscount(500, makeCoupon({ discountType: "FIXED_AGOROT", discountValue: 5000 }))).toBe(0);
    expect(applyDiscount(500, makeCoupon({ discountType: "PERCENT", discountValue: 100 }))).toBe(0);
  });
});

describe("isCouponCurrentlyValid", () => {
  it("rejects an inactive coupon", () => {
    const result = isCouponCurrentlyValid(makeCoupon({ active: false }), "CERAMICS");
    expect(result.valid).toBe(false);
  });

  it("rejects a coupon restricted to a different category", () => {
    const result = isCouponCurrentlyValid(makeCoupon({ categoryRestriction: "GEL_POLISH" }), "CERAMICS");
    expect(result.valid).toBe(false);
  });

  it("accepts a coupon restricted to the matching category", () => {
    const result = isCouponCurrentlyValid(makeCoupon({ categoryRestriction: "CERAMICS" }), "CERAMICS");
    expect(result.valid).toBe(true);
  });

  it("rejects a coupon before its validFrom date", () => {
    const future = new Date(Date.now() + 1000 * 60 * 60 * 24);
    const result = isCouponCurrentlyValid(makeCoupon({ validFrom: future }), "CERAMICS");
    expect(result.valid).toBe(false);
  });

  it("rejects an expired coupon", () => {
    const past = new Date(Date.now() - 1000 * 60 * 60 * 24);
    const result = isCouponCurrentlyValid(makeCoupon({ validUntil: past }), "CERAMICS");
    expect(result.valid).toBe(false);
  });

  it("rejects a coupon that has hit its max uses", () => {
    const result = isCouponCurrentlyValid(makeCoupon({ maxUses: 5, usesCount: 5 }), "CERAMICS");
    expect(result.valid).toBe(false);
  });

  it("accepts a coupon under its max uses", () => {
    const result = isCouponCurrentlyValid(makeCoupon({ maxUses: 5, usesCount: 4 }), "CERAMICS");
    expect(result.valid).toBe(true);
  });
});
