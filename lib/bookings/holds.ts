import { prisma } from "@/lib/db";
import { activeBookingFilter } from "@/lib/bookings/availability";
import { applyDiscount, isCouponCurrentlyValid } from "@/lib/bookings/pricing";
import { getPaymentProvider } from "@/lib/payments";
import type { Category } from "@/app/generated/prisma/client";

export class BookingError extends Error {}

const HOLD_MINUTES = 15;
// Manual (Bit-transfer) confirmations are done by hand by the owner and can
// reasonably take days, not seconds — a 15-minute hold would release the
// seat before she gets a chance to confirm it.
const MANUAL_PAYMENT_HOLD_MINUTES = 60 * 24 * 7; // 7 days

export interface CreateBookingInput {
  timeSlotId: string;
  /** Always the logged-in customer's id from the session — never a client-submitted value. */
  customerId: string;
  couponCode?: string;
  punchCardId?: string;
}

export type CreateBookingResult =
  | { kind: "confirmed"; bookingId: string }
  | {
      kind: "needs_payment";
      bookingId: string;
      paymentId: string;
      amountAgorot: number;
      description: string;
      category: Category;
    };

/**
 * The single place that decides whether a booking can be made. Runs as one
 * interactive transaction so the "is there a seat" check and the "take the
 * seat" write can't be split apart by a concurrent request for the same
 * slot — see lib/bookings/availability.ts for what counts as an occupied
 * seat, which this reuses so the browse page and this transaction always
 * agree.
 */
export async function createBookingHold(input: CreateBookingInput): Promise<CreateBookingResult> {
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    await tx.booking.updateMany({
      where: { timeSlotId: input.timeSlotId, status: "PENDING_PAYMENT", holdExpiresAt: { lt: now } },
      data: { status: "EXPIRED" },
    });

    const slot = await tx.timeSlot.findUnique({
      where: { id: input.timeSlotId },
      include: { bookings: { where: activeBookingFilter(now) }, service: true },
    });
    if (!slot || slot.status !== "OPEN") throw new BookingError("המועד אינו זמין יותר");
    if (slot.startAt < now) throw new BookingError("המועד הזה כבר עבר");
    if (slot.bookings.length >= slot.capacity) throw new BookingError("אין מקומות פנויים במועד זה");
    if (!slot.service.active) throw new BookingError("השירות עבור מועד זה אינו זמין");

    // One booking per customer per slot. activeBookingFilter is the same
    // definition of "occupied" used for seat counting, so an expired unpaid
    // hold doesn't block a fresh attempt.
    const existing = await tx.booking.findFirst({
      where: { timeSlotId: slot.id, customerId: input.customerId, ...activeBookingFilter(now) },
      select: { status: true },
    });
    if (existing) {
      throw new BookingError(
        existing.status === "CONFIRMED"
          ? "כבר נרשמת למועד הזה"
          : 'כבר נרשמת למועד הזה וההרשמה ממתינה לתשלום — אפשר לראות אותה ב"ההרשמות שלי"',
      );
    }

    const service = slot.service;

    const customer = await tx.customer.findUniqueOrThrow({ where: { id: input.customerId } });

    let priceAgorot = service.priceAgorot;
    let couponId: string | undefined;

    if (input.couponCode && !input.punchCardId) {
      const coupon = await tx.coupon.findUnique({ where: { code: input.couponCode.trim().toUpperCase() } });
      if (!coupon) throw new BookingError("קוד קופון לא נמצא");
      const validity = isCouponCurrentlyValid(coupon, slot.category, now);
      if (!validity.valid) throw new BookingError(validity.reason);
      priceAgorot = applyDiscount(priceAgorot, coupon);
      couponId = coupon.id;
      // usesCount is only incremented once payment actually completes (see the
      // webhook handler) — incrementing here would exhaust a limited-use code
      // on abandoned payment holds that never convert.
    }

    if (input.punchCardId) {
      const punchCard = await tx.punchCard.findUnique({
        where: { id: input.punchCardId },
        include: { punchCardType: true },
      });
      if (
        !punchCard ||
        // Ownership check — a customer can only ever use their own punch
        // card, never one client-submitted for someone else, since
        // customer.id here is always derived from the authenticated
        // session (see CreateBookingInput.customerId), not request input.
        punchCard.customerId !== customer.id ||
        punchCard.status !== "ACTIVE" ||
        punchCard.punchCardType.category !== slot.category
      ) {
        throw new BookingError("הכרטיסייה אינה תקפה עבור הזמנה זו");
      }
      if (punchCard.expiresAt && punchCard.expiresAt < now) {
        await tx.punchCard.update({ where: { id: punchCard.id }, data: { status: "EXPIRED" } });
        throw new BookingError("פג תוקף הכרטיסייה");
      }

      const decremented = await tx.punchCard.updateMany({
        where: { id: punchCard.id, remainingSessions: { gt: 0 }, status: "ACTIVE" },
        data: { remainingSessions: { decrement: 1 } },
      });
      if (decremented.count !== 1) throw new BookingError("לכרטיסייה לא נותרו מפגשים");

      const updated = await tx.punchCard.findUniqueOrThrow({ where: { id: punchCard.id } });
      if (updated.remainingSessions <= 0) {
        await tx.punchCard.update({ where: { id: punchCard.id }, data: { status: "DEPLETED" } });
      }

      const booking = await tx.booking.create({
        data: {
          customerId: customer.id,
          timeSlotId: slot.id,
          serviceId: service.id,
          status: "CONFIRMED",
          priceChargedAgorot: 0,
          paymentMethod: "PUNCH_CARD",
          punchCardId: punchCard.id,
          couponId,
        },
      });

      await tx.payment.create({
        data: {
          provider: getPaymentProvider().name,
          amountAgorot: 0,
          method: "PUNCH_CARD",
          status: "COMPLETED",
          bookingId: booking.id,
        },
      });

      return { kind: "confirmed" as const, bookingId: booking.id };
    }

    const provider = getPaymentProvider();
    const isManual = provider.name === "MANUAL";
    const holdMinutes = isManual ? MANUAL_PAYMENT_HOLD_MINUTES : HOLD_MINUTES;

    const booking = await tx.booking.create({
      data: {
        customerId: customer.id,
        timeSlotId: slot.id,
        serviceId: service.id,
        status: "PENDING_PAYMENT",
        priceChargedAgorot: priceAgorot,
        holdExpiresAt: new Date(now.getTime() + holdMinutes * 60_000),
        couponId,
      },
    });

    const payment = await tx.payment.create({
      data: {
        provider: provider.name,
        amountAgorot: priceAgorot,
        method: isManual ? "BIT" : "CREDIT_CARD",
        status: "PENDING",
        bookingId: booking.id,
      },
    });

    return {
      kind: "needs_payment" as const,
      bookingId: booking.id,
      paymentId: payment.id,
      amountAgorot: priceAgorot,
      description: service.name,
      category: slot.category,
    };
  });

  return result;
}

/** Flips an expired hold to EXPIRED on read, so polling clients see it promptly. */
export async function expireStaleBookingIfNeeded(bookingId: string) {
  const now = new Date();
  await prisma.booking.updateMany({
    where: { id: bookingId, status: "PENDING_PAYMENT", holdExpiresAt: { lt: now } },
    data: { status: "EXPIRED" },
  });
}
