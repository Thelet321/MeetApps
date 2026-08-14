"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { issueSubscriptionFormSchema } from "@/lib/validation/admin";
import { getPaymentProvider } from "@/lib/payments";
import { computeSubscriptionEndDate } from "@/lib/bookings/subscriptions";
import { incrementCouponUseIfAllowed } from "@/lib/bookings/pricing";
import { getEmailProvider } from "@/lib/email";
import { paymentConfirmedEmail } from "@/lib/email/templates";

/**
 * Manually issues a subscription outside the online payment flow — e.g. the
 * owner sold it in person for cash. Records a CASH Payment row for the
 * audit trail, matching how punch cards/bookings always leave a Payment
 * record behind.
 */
export async function issueSubscription(formData: FormData) {
  await requireAdminSession();
  const parsed = issueSubscriptionFormSchema.parse({
    subscriptionTypeId: formData.get("subscriptionTypeId"),
    customerName: formData.get("customerName"),
    customerPhone: formData.get("customerPhone"),
  });
  const method = formData.get("method") === "BIT" ? "BIT" : "CASH";

  await prisma.$transaction(async (tx) => {
    const subscriptionType = await tx.subscriptionType.findUniqueOrThrow({
      where: { id: parsed.subscriptionTypeId },
    });

    const existing = await tx.customer.findUnique({ where: { phone: parsed.customerPhone } });
    // Don't silently overwrite the name on an account that's already
    // self-registered online (has a passwordHash) — see issuePunchCard for
    // the same guard and its reasoning.
    const customer = existing
      ? existing.passwordHash
        ? existing
        : await tx.customer.update({ where: { id: existing.id }, data: { name: parsed.customerName } })
      : await tx.customer.create({ data: { name: parsed.customerName, phone: parsed.customerPhone } });

    const startDate = new Date();
    const subscription = await tx.subscription.create({
      data: {
        customerId: customer.id,
        subscriptionTypeId: subscriptionType.id,
        startDate,
        endDate: computeSubscriptionEndDate(startDate, subscriptionType.durationDays),
        priceChargedAgorot: subscriptionType.priceAgorot,
      },
    });

    await tx.payment.create({
      data: {
        provider: getPaymentProvider().name,
        amountAgorot: subscriptionType.priceAgorot,
        method,
        status: "COMPLETED",
        subscriptionId: subscription.id,
      },
    });
  });

  revalidatePath("/admin/subscriptions");
}

/**
 * For a subscription purchase made with PAYMENT_PROVIDER=manual: the customer
 * saw Bit-transfer instructions instead of an automatic gateway, so nothing
 * ever calls the payments webhook for it. This does the same
 * payment-confirmed cascade the webhook normally would (see
 * app/api/payments/webhook/[provider]/route.ts) — materializes the
 * Subscription row and marks the Payment complete — triggered by the owner
 * confirming she actually received the transfer.
 */
export async function confirmPendingSubscriptionPayment(formData: FormData) {
  await requireAdminSession();
  const paymentId = String(formData.get("paymentId"));
  const method = formData.get("method") === "CASH" ? "CASH" : "BIT";

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    if (payment.status !== "PENDING" || !payment.intentSubscriptionTypeId || !payment.intentCustomerId) return null;

    const subscriptionType = await tx.subscriptionType.findUniqueOrThrow({
      where: { id: payment.intentSubscriptionTypeId },
    });
    const customer = await tx.customer.findUniqueOrThrow({ where: { id: payment.intentCustomerId } });
    // Prefer the snapshot taken at purchase time — see Payment.intentDurationDays
    // in the schema for why (the type may have been edited since).
    const durationDays = payment.intentDurationDays ?? subscriptionType.durationDays;
    const startDate = new Date();
    const subscription = await tx.subscription.create({
      data: {
        customerId: payment.intentCustomerId,
        subscriptionTypeId: subscriptionType.id,
        startDate,
        endDate: computeSubscriptionEndDate(startDate, durationDays),
        priceChargedAgorot: payment.amountAgorot,
        couponId: payment.intentCouponId ?? undefined,
      },
    });

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "COMPLETED", method, subscriptionId: subscription.id },
    });

    if (payment.intentCouponId) {
      await incrementCouponUseIfAllowed(tx, payment.intentCouponId);
    }

    return { customer, subscriptionType };
  });

  if (result?.customer.email) {
    try {
      const { subject, html } = paymentConfirmedEmail(result.customer.name, result.subscriptionType.name);
      await getEmailProvider().send({ to: result.customer.email, subject, html });
    } catch (error) {
      console.error("Failed to send payment-confirmed email:", error);
    }
  }

  revalidatePath("/admin/subscriptions");
}
