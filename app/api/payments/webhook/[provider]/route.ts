import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getPaymentProvider, getProviderByName } from "@/lib/payments";
import { computePunchCardExpiry } from "@/lib/bookings/punch-cards";
import { computeSubscriptionEndDate } from "@/lib/bookings/subscriptions";
import { incrementCouponUseIfAllowed } from "@/lib/bookings/pricing";
import type { PaymentMethod } from "@/app/generated/prisma/client";

/**
 * Handles both /api/payments/webhook/mock (driven by our own fake checkout
 * page — see app/(site)/pay/mock/[paymentId]/page.tsx) and, once wired up,
 * /api/payments/webhook/grow. The exact body shape Grow sends is not yet
 * known (see the TODO in lib/payments/grow.ts) — this handler only reads
 * `paymentId` and an optional `method`, and never trusts a claimed status
 * from the body directly; it always asks the provider to verify.
 */
export async function POST(request: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider: providerName } = await params;

  // The URL segment must match whichever provider is actually configured —
  // without this check, MockPaymentProvider.verifyStatus() (which just
  // trusts the request body's claimed outcome, since it has no real
  // external system to check against) would let anyone complete any
  // pending payment for free by POSTing straight to
  // /api/payments/webhook/mock, regardless of the real PAYMENT_PROVIDER.
  if (getPaymentProvider().name.toLowerCase() !== providerName) {
    return NextResponse.json({ error: "Provider not active" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);

  if (!body?.paymentId || typeof body.paymentId !== "string") {
    return NextResponse.json({ error: "paymentId is required" }, { status: 400 });
  }

  const payment = await prisma.payment.findUnique({ where: { id: body.paymentId } });
  if (!payment) {
    return NextResponse.json({ error: "payment not found" }, { status: 404 });
  }
  if (payment.status !== "PENDING") {
    // Already resolved — webhooks can be retried/duplicated by the provider.
    return NextResponse.json({ status: payment.status });
  }

  const provider = getProviderByName(providerName);
  const hint = body.outcome === "success" ? "COMPLETED" : body.outcome === "fail" ? "FAILED" : undefined;
  const outcome = await provider.verifyStatus(payment.providerTransactionId ?? payment.id, hint);
  const method: PaymentMethod = body.method === "BIT" ? "BIT" : "CREDIT_CARD";

  await prisma.$transaction(async (tx) => {
    const current = await tx.payment.findUnique({ where: { id: payment.id } });
    if (!current || current.status !== "PENDING") return;

    await tx.payment.update({
      where: { id: current.id },
      data: { status: outcome, rawWebhookPayload: JSON.stringify(body) },
    });

    if (outcome === "COMPLETED") {
      if (current.bookingId) {
        const existingBooking = await tx.booking.findUniqueOrThrow({ where: { id: current.bookingId } });
        // Only confirm a booking that's still actually waiting on this
        // payment. A payment can complete "late" — after its 15-minute
        // (or, in manual/Bit mode, 7-day) hold already lapsed and the seat
        // was lazily expired or given away, or after the owner explicitly
        // cancelled the slot/booking herself — and blindly forcing it back
        // to CONFIRMED here would double-book the seat or silently reverse
        // her cancellation. The payment is still recorded COMPLETED above so
        // the money is accounted for and visible on the payments ledger for
        // manual reconciliation (e.g. refunding or rebooking the customer).
        if (existingBooking.status === "PENDING_PAYMENT") {
          const booking = await tx.booking.update({
            where: { id: current.bookingId },
            data: { status: "CONFIRMED", paymentMethod: method, holdExpiresAt: null },
          });
          if (booking.couponId) {
            await incrementCouponUseIfAllowed(tx, booking.couponId);
          }
        }
      } else if (current.intentPunchCardTypeId && current.intentCustomerId) {
        const punchCardType = await tx.punchCardType.findUniqueOrThrow({
          where: { id: current.intentPunchCardTypeId },
        });
        // Prefer the snapshot taken at purchase time over the type's current
        // (possibly since-edited) values — falls back to live values only
        // for Payments created before this snapshot existed.
        const sessionCount = current.intentSessionCount ?? punchCardType.sessionCount;
        const validityDays = current.intentValidityDays ?? punchCardType.validityDays;
        const issuedAt = new Date();
        const punchCard = await tx.punchCard.create({
          data: {
            customerId: current.intentCustomerId,
            punchCardTypeId: punchCardType.id,
            totalSessions: sessionCount,
            remainingSessions: sessionCount,
            couponId: current.intentCouponId ?? undefined,
            issuedAt,
            expiresAt: computePunchCardExpiry(issuedAt, validityDays),
          },
        });
        await tx.payment.update({
          where: { id: current.id },
          data: { punchCardId: punchCard.id, method },
        });
        if (current.intentCouponId) {
          await incrementCouponUseIfAllowed(tx, current.intentCouponId);
        }
      } else if (current.intentSubscriptionTypeId && current.intentCustomerId) {
        const subscriptionType = await tx.subscriptionType.findUniqueOrThrow({
          where: { id: current.intentSubscriptionTypeId },
        });
        const durationDays = current.intentDurationDays ?? subscriptionType.durationDays;
        const startDate = new Date();
        const subscription = await tx.subscription.create({
          data: {
            customerId: current.intentCustomerId,
            subscriptionTypeId: subscriptionType.id,
            startDate,
            endDate: computeSubscriptionEndDate(startDate, durationDays),
            priceChargedAgorot: current.amountAgorot,
            couponId: current.intentCouponId ?? undefined,
          },
        });
        await tx.payment.update({
          where: { id: current.id },
          data: { subscriptionId: subscription.id, method },
        });
        if (current.intentCouponId) {
          await incrementCouponUseIfAllowed(tx, current.intentCouponId);
        }
      }
    } else if (outcome === "FAILED" && current.bookingId) {
      // Reopen the seat immediately rather than waiting out the 15-minute hold.
      await tx.booking.update({
        where: { id: current.bookingId },
        data: { status: "FAILED", holdExpiresAt: null },
      });
    }
  });

  return NextResponse.json({ status: outcome });
}
