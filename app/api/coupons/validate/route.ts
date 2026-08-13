import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { isCouponCurrentlyValid, applyDiscount } from "@/lib/bookings/pricing";

const schema = z.object({
  code: z.string().trim().min(1),
  category: z.enum(["CERAMICS", "GEL_POLISH", "COCKTAILS"]),
  baseAgorot: z.number().int().positive(),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ valid: false, reason: "קלט לא תקין" }, { status: 400 });
  }

  const coupon = await prisma.coupon.findUnique({ where: { code: parsed.data.code.trim().toUpperCase() } });
  if (!coupon) {
    return NextResponse.json({ valid: false, reason: "קוד קופון לא נמצא" });
  }

  const validity = isCouponCurrentlyValid(coupon, parsed.data.category);
  if (!validity.valid) {
    return NextResponse.json({ valid: false, reason: validity.reason });
  }

  return NextResponse.json({
    valid: true,
    finalAgorot: applyDiscount(parsed.data.baseAgorot, coupon),
  });
}
