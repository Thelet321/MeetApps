"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { issuePunchCardFormSchema } from "@/lib/validation/admin";
import { getPaymentProvider } from "@/lib/payments";

/**
 * Manually issues a punch card outside the online payment flow — e.g. the
 * owner sold it in person for cash. Records a CASH Payment row for the
 * audit trail, matching how bookings/webhooks always leave a Payment
 * record behind.
 */
export async function issuePunchCard(formData: FormData) {
  await requireAdminSession();
  const parsed = issuePunchCardFormSchema.parse({
    punchCardTypeId: formData.get("punchCardTypeId"),
    customerName: formData.get("customerName"),
    customerPhone: formData.get("customerPhone"),
  });

  const punchCardType = await prisma.punchCardType.findUniqueOrThrow({ where: { id: parsed.punchCardTypeId } });

  const customer = await prisma.customer.upsert({
    where: { phone: parsed.customerPhone },
    update: { name: parsed.customerName },
    create: { name: parsed.customerName, phone: parsed.customerPhone },
  });

  const punchCard = await prisma.punchCard.create({
    data: {
      customerId: customer.id,
      punchCardTypeId: punchCardType.id,
      totalSessions: punchCardType.sessionCount,
      remainingSessions: punchCardType.sessionCount,
    },
  });

  await prisma.payment.create({
    data: {
      provider: getPaymentProvider().name,
      amountAgorot: punchCardType.priceAgorot,
      method: "CASH",
      status: "COMPLETED",
      punchCardId: punchCard.id,
    },
  });

  revalidatePath("/admin/punch-cards");
}

/**
 * For a punch-card purchase made with PAYMENT_PROVIDER=manual: the customer
 * saw Bit-transfer instructions instead of an automatic gateway, so nothing
 * ever calls the payments webhook for it. This does the same
 * payment-confirmed cascade the webhook normally would (see
 * app/api/payments/webhook/[provider]/route.ts) — materializes the
 * PunchCard row and marks the Payment complete — triggered by the owner
 * confirming she actually received the transfer.
 */
export async function confirmPendingPunchCardPayment(formData: FormData) {
  await requireAdminSession();
  const paymentId = String(formData.get("paymentId"));
  const method = formData.get("method") === "CASH" ? "CASH" : "BIT";

  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    if (payment.status !== "PENDING" || !payment.intentPunchCardTypeId || !payment.intentCustomerId) return;

    const punchCardType = await tx.punchCardType.findUniqueOrThrow({ where: { id: payment.intentPunchCardTypeId } });
    const punchCard = await tx.punchCard.create({
      data: {
        customerId: payment.intentCustomerId,
        punchCardTypeId: punchCardType.id,
        totalSessions: punchCardType.sessionCount,
        remainingSessions: punchCardType.sessionCount,
        couponId: payment.intentCouponId ?? undefined,
      },
    });

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "COMPLETED", method, punchCardId: punchCard.id },
    });

    if (payment.intentCouponId) {
      await tx.coupon.update({ where: { id: payment.intentCouponId }, data: { usesCount: { increment: 1 } } });
    }
  });

  revalidatePath("/admin/punch-cards");
}
