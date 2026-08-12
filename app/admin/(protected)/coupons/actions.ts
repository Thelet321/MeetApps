"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { couponFormSchema } from "@/lib/validation/admin";
import { shekelsToAgorot } from "@/lib/money";

export async function createCoupon(formData: FormData) {
  await requireAdminSession();
  const parsed = couponFormSchema.parse({
    code: formData.get("code"),
    discountType: formData.get("discountType"),
    discountValue: formData.get("discountValue"),
    categoryRestriction: formData.get("categoryRestriction") || "",
    maxUses: formData.get("maxUses") || "",
    validUntil: formData.get("validUntil") || undefined,
  });

  const discountValue =
    parsed.discountType === "FIXED_AGOROT" ? shekelsToAgorot(parsed.discountValue) : parsed.discountValue;

  await prisma.coupon.create({
    data: {
      code: parsed.code,
      discountType: parsed.discountType,
      discountValue,
      categoryRestriction: parsed.categoryRestriction || undefined,
      maxUses: parsed.maxUses,
      validUntil: parsed.validUntil ? new Date(parsed.validUntil) : undefined,
    },
  });

  revalidatePath("/admin/coupons");
}

export async function toggleCouponActive(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));
  const coupon = await prisma.coupon.findUniqueOrThrow({ where: { id } });
  await prisma.coupon.update({ where: { id }, data: { active: !coupon.active } });
  revalidatePath("/admin/coupons");
}
