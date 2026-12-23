import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatHebrewDate, formatHebrewTime } from "@/lib/time";
import { formatAgorot } from "@/lib/money";
import { getLoggedInCustomerId } from "@/lib/auth/customerSession";
import { BookingForm } from "@/components/BookingForm";
import { hasActiveCoupons } from "@/lib/catalog";
import { activeBookingFilter } from "@/lib/bookings/availability";
import { categoryZone, withZoneParam } from "@/lib/zones";

export default async function BookSlotPage({ params }: { params: Promise<{ slotId: string }> }) {
  const { slotId } = await params;

  const customerId = await getLoggedInCustomerId();
  if (!customerId) {
    redirect(`/login?redirect=${encodeURIComponent(`/book/${slotId}`)}`);
  }

  const slot = await prisma.timeSlot.findUnique({ where: { id: slotId }, include: { service: true } });
  if (!slot || slot.status !== "OPEN") notFound();

  const existingBooking = await prisma.booking.findFirst({
    where: { timeSlotId: slot.id, customerId, ...activeBookingFilter() },
    select: { status: true },
  });
  if (existingBooking) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-6 text-center shadow-sm">
        <p className="font-semibold text-ink">{slot.service.name}</p>
        <p className="text-sm text-ink-muted">
          {formatHebrewDate(slot.startAt)} · {formatHebrewTime(slot.startAt)}
        </p>
        <p className="font-bold text-ink">
          {existingBooking.status === "CONFIRMED" ? "כבר נרשמת למועד הזה ✓" : "כבר נרשמת למועד הזה — ההרשמה ממתינה לתשלום"}
        </p>
        <Link
          href={withZoneParam("/my-bookings", categoryZone[slot.category])}
          className="btn-multicolor rounded-full px-6 py-3 font-semibold text-ink"
        >
          ההרשמות שלי
        </Link>
      </div>
    );
  }

  const punchCards = await prisma.punchCard.findMany({
    where: {
      customerId,
      status: "ACTIVE",
      punchCardType: { category: slot.category },
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    include: { punchCardType: true },
    orderBy: { issuedAt: "asc" },
  });

  return (
    <div className="flex flex-col gap-5 py-4">
      <div className="rounded-2xl bg-white/80 p-4 text-center">
        <p className="font-semibold text-ink">{slot.service.name}</p>
        <p className="text-sm text-ink-muted">{formatHebrewDate(slot.startAt)}</p>
        <p className="text-sm text-ink-muted">
          {formatHebrewTime(slot.startAt)}–{formatHebrewTime(slot.endAt)}
        </p>
        <p className="mt-1 font-bold text-ink">{formatAgorot(slot.service.priceAgorot)}</p>
      </div>
      <BookingForm
        showCoupon={await hasActiveCoupons()}
        slotId={slot.id}
        category={slot.category}
        serviceName={slot.service.name}
        priceAgorot={slot.service.priceAgorot}
        punchCards={punchCards.map((card) => ({
          id: card.id,
          typeName: card.punchCardType.name,
          remainingSessions: card.remainingSessions,
          totalSessions: card.totalSessions,
        }))}
      />
    </div>
  );
}
