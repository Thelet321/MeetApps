"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { slotFormSchema } from "@/lib/validation/admin";
import { zonedTimeToUtc, addCalendarDays } from "@/lib/time";
import { activeBookingFilter } from "@/lib/bookings/availability";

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
}

export async function cancelSlot(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));

  await prisma.$transaction(async (tx) => {
    await tx.timeSlot.update({ where: { id }, data: { status: "CANCELLED" } });
    // Release anyone holding/confirmed on this slot — the admin is responsible
    // for contacting affected customers; this only frees the seat/DB state.
    await tx.booking.updateMany({
      where: { timeSlotId: id, ...activeBookingFilter() },
      data: { status: "CANCELLED", cancelledReason: "המועד בוטל על ידי בעלת העסק" },
    });
  });

  revalidatePath("/admin/slots");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
}
