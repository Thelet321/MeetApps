"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { slotFormSchema } from "@/lib/validation/admin";
import { zonedTimeToUtc, addCalendarDays } from "@/lib/time";
import { activeBookingFilter } from "@/lib/bookings/availability";
import { refundPunchCardSession } from "@/lib/bookings/punch-cards";

export async function createSlots(formData: FormData) {
  await requireAdminSession();
  const parsed = slotFormSchema.parse({
    serviceId: formData.get("serviceId"),
    date: formData.get("date"),
    startTime: formData.get("startTime"),
    capacity: formData.get("capacity"),
    repeatWeeks: formData.get("repeatWeeks") || 1,
  });

  const service = await prisma.service.findUniqueOrThrow({ where: { id: parsed.serviceId } });

  const [year, month, day] = parsed.date.split("-").map(Number);
  const [hour, minute] = parsed.startTime.split(":").map(Number);

  const slotsData = Array.from({ length: parsed.repeatWeeks }, (_, i) => {
    // Recompute the Israel UTC offset fresh for each occurrence's own
    // calendar date (via zonedTimeToUtc) rather than adding i*7 raw UTC
    // days to the first occurrence — the latter would drift the displayed
    // wall-clock hour by 1 if a DST transition falls between occurrences.
    const occurrenceDate = addCalendarDays({ year, month, day }, i * 7);
    const startAt = zonedTimeToUtc(occurrenceDate.year, occurrenceDate.month, occurrenceDate.day, hour, minute);
    const endAt = new Date(startAt.getTime() + service.durationMinutes * 60_000);
    return {
      category: service.category,
      serviceId: service.id,
      startAt,
      endAt,
      capacity: parsed.capacity,
    };
  });

  await prisma.timeSlot.createMany({ data: slotsData });

  revalidatePath("/admin/slots");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
  revalidatePath("/cocktails");
}

export async function cancelSlot(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));

  await prisma.$transaction(async (tx) => {
    await tx.timeSlot.update({ where: { id }, data: { status: "CANCELLED" } });
    // Release anyone holding/confirmed on this slot — the admin is responsible
    // for contacting affected customers; this only frees the seat/DB state.
    const affectedBookings = await tx.booking.findMany({
      where: { timeSlotId: id, ...activeBookingFilter() },
      select: { id: true, punchCardId: true },
    });
    for (const booking of affectedBookings) {
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: "CANCELLED", cancelledReason: "המועד בוטל על ידי בעלת העסק" },
      });
      // Without this, a customer who paid with a punch card for a slot the
      // owner then cancels loses that session permanently — cancelBooking
      // (the single-booking path) already refunds it; bulk-cancelling a
      // whole slot must do the same for every affected booking.
      if (booking.punchCardId) {
        await refundPunchCardSession(tx, booking.punchCardId);
      }
    }
  });

  revalidatePath("/admin/slots");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
  revalidatePath("/cocktails");
}
