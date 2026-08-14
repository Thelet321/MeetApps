"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { issuePunchCardFormSchema } from "@/lib/validation/admin";
import { getPaymentProvider } from "@/lib/payments";
import { computePunchCardExpiry } from "@/lib/bookings/punch-cards";
import { incrementCouponUseIfAllowed } from "@/lib/bookings/pricing";
import { getEmailProvider } from "@/lib/email";
import { paymentConfirmedEmail } from "@/lib/email/templates";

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
  const method = formData.get("method") === "BIT" ? "BIT" : "CASH";

  await prisma.$transaction(async (tx) => {
    const punchCardType = await tx.punchCardType.findUniqueOrThrow({ where: { id: parsed.punchCardTypeId } });

    const existing = await tx.customer.findUnique({ where: { phone: parsed.customerPhone } });
    // Don't silently overwrite the name on an account that's already
    // self-registered online (has a passwordHash) — the owner typing a
    // nickname or misremembered spelling here shouldn't clobber a name the
    // customer set for herself. A phone-only walk-in record (no
    // passwordHash yet) is still safe to keep in sync with what the owner
    // types, since she's the only one who's ever set it.
    const customer = existing
      ? existing.passwordHash
        ? existing
        : await tx.customer.update({ where: { id: existing.id }, data: { name: parsed.customerName } })
      : await tx.customer.create({ data: { name: parsed.customerName, phone: parsed.customerPhone } });

    const issuedAt = new Date();
    const punchCard = await tx.punchCard.create({
      data: {
        customerId: customer.id,
        punchCardTypeId: punchCardType.id,
        totalSessions: punchCardType.sessionCount,
        remainingSessions: punchCardType.sessionCount,
        issuedAt,
        expiresAt: computePunchCardExpiry(issuedAt, punchCardType.validityDays),
      },
    });

    await tx.payment.create({
      data: {
        provider: getPaymentProvider().name,
        amountAgorot: punchCardType.priceAgorot,
        method,
        status: "COMPLETED",
        punchCardId: punchCard.id,
      },
    });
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

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    if (payment.status !== "PENDING" || !payment.intentPunchCardTypeId || !payment.intentCustomerId) return null;

    const punchCardType = await tx.punchCardType.findUniqueOrThrow({ where: { id: payment.intentPunchCardTypeId } });
    const customer = await tx.customer.findUniqueOrThrow({ where: { id: payment.intentCustomerId } });
    // Prefer the snapshot taken at purchase time — see Payment.intentSessionCount
    // in the schema for why (the type may have been edited since).
    const sessionCount = payment.intentSessionCount ?? punchCardType.sessionCount;
    const validityDays = payment.intentValidityDays ?? punchCardType.validityDays;
    const issuedAt = new Date();
    const punchCard = await tx.punchCard.create({
      data: {
        customerId: payment.intentCustomerId,
        punchCardTypeId: punchCardType.id,
        totalSessions: sessionCount,
        remainingSessions: sessionCount,
        couponId: payment.intentCouponId ?? undefined,
        issuedAt,
        expiresAt: computePunchCardExpiry(issuedAt, validityDays),
      },
    });

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "COMPLETED", method, punchCardId: punchCard.id },
    });

    if (payment.intentCouponId) {
      await incrementCouponUseIfAllowed(tx, payment.intentCouponId);
    }

    return { customer, punchCardType };
  });

  if (result?.customer.email) {
    try {
      const { subject, html } = paymentConfirmedEmail(result.customer.name, result.punchCardType.name);
      await getEmailProvider().send({ to: result.customer.email, subject, html });
    } catch (error) {
      console.error("Failed to send payment-confirmed email:", error);
    }
  }

  revalidatePath("/admin/punch-cards");
}
