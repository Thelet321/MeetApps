"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { getEmailProvider } from "@/lib/email";
import { paymentConfirmedEmail } from "@/lib/email/templates";

export async function cancelBooking(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));

  await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUniqueOrThrow({ where: { id } });
    // Idempotency guard: without this, clicking "ביטול" twice on the same
    // booking (e.g. a double-click, or two tabs) would refund a punch-card
    // session twice for a booking that only ever consumed one.
    if (booking.status === "CANCELLED") return;

    await tx.booking.update({
      where: { id },
      data: { status: "CANCELLED", holdExpiresAt: null, cancelledReason: "בוטל על ידי בעלת העסק" },
    });

    if (booking.punchCardId) {
      const card = await tx.punchCard.update({
        where: { id: booking.punchCardId },
        data: { remainingSessions: { increment: 1 } },
      });
      if (card.status === "DEPLETED" && card.remainingSessions > 0) {
        await tx.punchCard.update({ where: { id: card.id }, data: { status: "ACTIVE" } });
      }
    }
  });

  revalidatePath("/admin");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
}

/** For a customer who paid outside the online gateway — cash in person, or a manual Bit transfer. */
export async function markBookingPaid(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));
  const method = formData.get("method") === "BIT" ? "BIT" : "CASH";

  const booking = await prisma.$transaction(async (tx) => {
    const existing = await tx.booking.findUniqueOrThrow({ where: { id }, include: { customer: true, service: true } });
    // Idempotency guard: without this, confirming an already-confirmed
    // booking twice (double-click, or clicking both the Bit and cash
    // buttons) would increment the coupon's usesCount an extra time.
    if (existing.status === "CONFIRMED") return existing;

    const booking = await tx.booking.update({
      where: { id },
      data: { status: "CONFIRMED", paymentMethod: method, holdExpiresAt: null },
      include: { customer: true, service: true },
    });
    await tx.payment.updateMany({
      where: { bookingId: booking.id },
      data: { status: "COMPLETED", method },
    });
    if (booking.couponId) {
      await tx.coupon.update({ where: { id: booking.couponId }, data: { usesCount: { increment: 1 } } });
    }
    return booking;
  });

  if (booking.customer.email) {
    try {
      const { subject, html } = paymentConfirmedEmail(booking.customer.name, booking.service.name);
      await getEmailProvider().send({ to: booking.customer.email, subject, html });
    } catch (error) {
      console.error("Failed to send payment-confirmed email:", error);
    }
  }

  revalidatePath("/admin");
}
