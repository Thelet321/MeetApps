import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatHebrewDate, formatHebrewTime } from "@/lib/time";
import { formatAgorot } from "@/lib/money";
import { categoryHref } from "@/lib/catalog";

export default async function BookingConfirmedPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { timeSlot: true, service: true },
  });

  if (!booking || booking.status !== "CONFIRMED") notFound();

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center shadow-sm">
      <span className="text-4xl">🎉</span>
      <h1 className="text-xl font-bold text-ink">ההרשמה אושרה!</h1>
      <div className="text-ink-muted">
        <p className="font-semibold text-ink">{booking.service.name}</p>
        <p>{formatHebrewDate(booking.timeSlot.startAt)}</p>
        <p>
          {formatHebrewTime(booking.timeSlot.startAt)}–{formatHebrewTime(booking.timeSlot.endAt)}
        </p>
        <p className="mt-2">
          {booking.paymentMethod === "PUNCH_CARD" ? "שולם באמצעות כרטיסייה" : `שולם: ${formatAgorot(booking.priceChargedAgorot)}`}
        </p>
      </div>
      <Link href={categoryHref[booking.timeSlot.category]} className="mt-2 text-sm font-semibold text-ceramics-700 underline">
        חזרה לדף הבית
      </Link>
    </div>
  );
}
