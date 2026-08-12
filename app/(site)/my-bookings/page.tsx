import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getLoggedInCustomerId } from "@/lib/auth/customerSession";
import { formatHebrewDate, formatHebrewTime } from "@/lib/time";
import { formatAgorot } from "@/lib/money";

export const dynamic = "force-dynamic";

const categoryLabel = { CERAMICS: "קרמיקה", GEL_POLISH: "לק ג'ל" } as const;

const statusLabel = {
  PENDING_PAYMENT: "ממתין לתשלום",
  CONFIRMED: "מאושר ✓",
  CANCELLED: "בוטל",
  EXPIRED: "פג תוקף",
  FAILED: "נכשל",
} as const;

const statusColor = {
  PENDING_PAYMENT: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-green-100 text-green-700",
  CANCELLED: "bg-zinc-200 text-zinc-600",
  EXPIRED: "bg-zinc-200 text-zinc-600",
  FAILED: "bg-red-100 text-red-700",
} as const;

export default async function MyBookingsPage() {
  const customerId = await getLoggedInCustomerId();
  if (!customerId) {
    redirect("/login?redirect=/my-bookings");
  }

  const [bookings, punchCards] = await Promise.all([
    prisma.booking.findMany({
      where: { customerId },
      include: { service: true, timeSlot: true },
      orderBy: { timeSlot: { startAt: "desc" } },
    }),
    prisma.punchCard.findMany({
      where: { customerId, status: "ACTIVE" },
      include: { punchCardType: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-8 py-4">
      <h1 className="text-lg font-bold text-ink">ההרשמות שלי</h1>

      {punchCards.length > 0 && (
        <section className="rounded-2xl bg-white/70 p-4">
          <h2 className="mb-2 text-sm font-bold text-ink">הכרטיסיות שלי</h2>
          <div className="flex flex-col gap-2">
            {punchCards.map((card) => (
              <div key={card.id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3">
                <div>
                  <p className="font-medium text-ink">{card.punchCardType.name}</p>
                  <p className="text-xs text-ink-muted">{categoryLabel[card.punchCardType.category]}</p>
                </div>
                <span className="text-sm font-semibold text-ink">
                  {card.remainingSessions}/{card.totalSessions} נותרו
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-bold text-ink">חוגים שנרשמת אליהם</h2>
        <div className="flex flex-col gap-2">
          {bookings.map((booking) => (
            <div key={booking.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink">
                    {booking.service.name}{" "}
                    <span className="text-xs font-normal text-ink-muted">({categoryLabel[booking.timeSlot.category]})</span>
                  </p>
                  <p className="text-sm text-ink-muted">{formatHebrewDate(booking.timeSlot.startAt)}</p>
                  <p className="text-sm text-ink-muted">
                    {formatHebrewTime(booking.timeSlot.startAt)}–{formatHebrewTime(booking.timeSlot.endAt)}
                  </p>
                  <p className="mt-1 text-sm text-ink-muted">
                    {booking.paymentMethod === "PUNCH_CARD" ? "שולם באמצעות כרטיסייה" : formatAgorot(booking.priceChargedAgorot)}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusColor[booking.status]}`}>
                  {statusLabel[booking.status]}
                </span>
              </div>
            </div>
          ))}
          {bookings.length === 0 && (
            <p className="rounded-2xl bg-white/70 p-4 text-center text-sm text-ink-muted">עדיין אין הרשמות לחוגים.</p>
          )}
        </div>
      </section>
    </div>
  );
}
