import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { expireStaleBookingIfNeeded } from "@/lib/bookings/holds";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await expireStaleBookingIfNeeded(id);

  const booking = await prisma.booking.findUnique({
    where: { id },
    select: { id: true, status: true, priceChargedAgorot: true },
  });

  if (!booking) {
    return NextResponse.json({ error: "ההזמנה לא נמצאה" }, { status: 404 });
  }

  const resolved = booking.status !== "PENDING_PAYMENT";
  return NextResponse.json({ ...booking, resolved, success: booking.status === "CONFIRMED" });
}
