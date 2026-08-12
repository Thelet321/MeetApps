import { prisma } from "@/lib/db";
import { formatHebrewDate, formatHebrewTime } from "@/lib/time";
import { formatAgorot } from "@/lib/money";
import { cancelBooking, markBookingPaid } from "./actions";

export const dynamic = "force-dynamic";

const statusLabel = {
  PENDING_PAYMENT: "ממתין לתשלום",
  CONFIRMED: "מאושר",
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

export default async function AdminDashboardPage() {
  const bookings = await prisma.booking.findMany({
    where: { timeSlot: { startAt: { gt: new Date() } }, status: { in: ["CONFIRMED", "PENDING_PAYMENT"] } },
    include: { customer: true, service: true, timeSlot: true },
    orderBy: { timeSlot: { startAt: "asc" } },
  });

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="mb-3 font-bold text-ink">הזמנות קרובות</h2>
      <div className="flex flex-col gap-2">
        {bookings.map((booking) => (
          <div key={booking.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
            <div>
              <p className="font-medium text-ink">
                {booking.customer.name} <span className="ltr-field text-xs text-ink-muted">{booking.customer.phone}</span>
              </p>
              <p className="text-sm text-ink-muted">
                {booking.service.name} · {formatHebrewDate(booking.timeSlot.startAt)}{" "}
                {formatHebrewTime(booking.timeSlot.startAt)}
              </p>
              <p className="text-xs text-ink-muted">{formatAgorot(booking.priceChargedAgorot)}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColor[booking.status]}`}>
                {statusLabel[booking.status]}
              </span>
              {booking.status === "PENDING_PAYMENT" && (
                <>
                  <form action={markBookingPaid}>
                    <input type="hidden" name="id" value={booking.id} />
                    <input type="hidden" name="method" value="BIT" />
                    <button type="submit" className="rounded-full bg-ceramics-100 px-3 py-1 text-xs font-semibold text-ceramics-700">
                      אשר תשלום בביט
                    </button>
                  </form>
                  <form action={markBookingPaid}>
                    <input type="hidden" name="id" value={booking.id} />
                    <input type="hidden" name="method" value="CASH" />
                    <button type="submit" className="rounded-full bg-gel-100 px-3 py-1 text-xs font-semibold text-gel-700">
                      אשר תשלום במזומן
                    </button>
                  </form>
                </>
              )}
              <form action={cancelBooking}>
                <input type="hidden" name="id" value={booking.id} />
                <button type="submit" className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
                  ביטול
                </button>
              </form>
            </div>
          </div>
        ))}
        {bookings.length === 0 && <p className="text-sm text-ink-muted">אין כרגע הזמנות קרובות.</p>}
      </div>
    </section>
  );
}
