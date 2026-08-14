import { prisma } from "@/lib/db";
import { formatAgorot } from "@/lib/money";
import { formatHebrewDate, formatHebrewTime, parseLocalDateParam, localDateToUtcMidnight, localDateToEndOfDayUtc } from "@/lib/time";
import type { Prisma } from "@/app/generated/prisma/client";

export const dynamic = "force-dynamic";

const categoryLabel = { CERAMICS: "קרמיקה", GEL_POLISH: "לק ג'ל", COCKTAILS: "קוקטיילים" } as const;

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

export default async function AdminRegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; from?: string; to?: string }>;
}) {
  const { q, category, from, to } = await searchParams;
  const query = (q ?? "").trim();

  // Interpreted as Israel-local day boundaries, not the server process's own
  // timezone (which may be UTC in production) — otherwise "from"/"to" could
  // silently exclude or include registrations from the wrong side of
  // midnight relative to what the admin picked.
  const startAt: Prisma.DateTimeFilter = {};
  const fromLocal = parseLocalDateParam(from);
  const toLocal = parseLocalDateParam(to);
  if (fromLocal) startAt.gte = localDateToUtcMidnight(fromLocal);
  if (toLocal) startAt.lte = localDateToEndOfDayUtc(toLocal);

  const where: Prisma.BookingWhereInput = {
    timeSlot: {
      ...(category === "CERAMICS" || category === "GEL_POLISH" || category === "COCKTAILS" ? { category } : {}),
      ...(from || to ? { startAt } : {}),
    },
    ...(query
      ? { customer: { OR: [{ name: { contains: query } }, { phone: { contains: query } }, { email: { contains: query } }] } }
      : {}),
  };

  const bookings = await prisma.booking.findMany({
    where,
    include: { customer: true, service: true, timeSlot: true },
    orderBy: { timeSlot: { startAt: "desc" } },
    take: 300,
  });

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="mb-3 font-bold text-ink">כל ההרשמות ({bookings.length})</h2>
      <form method="GET" className="mb-4 flex flex-wrap items-end gap-2">
        <div>
          <label className="mb-1 block text-xs text-ink-muted" htmlFor="q">
            חיפוש לפי שם / טלפון / אימייל
          </label>
          <input id="q" name="q" defaultValue={q ?? ""} className="rounded-xl border border-zinc-200 p-2.5" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-ink-muted" htmlFor="category">
            סוג חוג
          </label>
          <select id="category" name="category" defaultValue={category ?? ""} className="rounded-xl border border-zinc-200 p-2.5">
            <option value="">הכל</option>
            <option value="CERAMICS">קרמיקה</option>
            <option value="GEL_POLISH">לק ג&apos;ל</option>
            <option value="COCKTAILS">קוקטיילים</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-ink-muted" htmlFor="from">
            מתאריך
          </label>
          <input id="from" name="from" type="date" defaultValue={from ?? ""} className="ltr-field rounded-xl border border-zinc-200 p-2.5" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-ink-muted" htmlFor="to">
            עד תאריך
          </label>
          <input id="to" name="to" type="date" defaultValue={to ?? ""} className="ltr-field rounded-xl border border-zinc-200 p-2.5" />
        </div>
        <button type="submit" className="rounded-full bg-ceramics-400 px-5 py-2.5 text-sm font-semibold text-ink">
          סינון
        </button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-right text-xs text-ink-muted">
              <th className="p-2">לקוח</th>
              <th className="p-2">טלפון</th>
              <th className="p-2">אימייל</th>
              <th className="p-2">חוג</th>
              <th className="p-2">סוג</th>
              <th className="p-2">תאריך</th>
              <th className="p-2">שעה</th>
              <th className="p-2">מחיר</th>
              <th className="p-2">סטטוס</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id} className="border-b border-zinc-100">
                <td className="p-2 font-medium text-ink">{booking.customer.name}</td>
                <td className="ltr-field p-2 text-ink-muted">{booking.customer.phone}</td>
                <td className="ltr-field p-2 text-ink-muted">{booking.customer.email ?? "—"}</td>
                <td className="p-2 text-ink-muted">{booking.service.name}</td>
                <td className="p-2 text-ink-muted">{categoryLabel[booking.timeSlot.category]}</td>
                <td className="p-2 text-ink-muted">{formatHebrewDate(booking.timeSlot.startAt)}</td>
                <td className="p-2 text-ink-muted">{formatHebrewTime(booking.timeSlot.startAt)}</td>
                <td className="p-2 text-ink-muted">
                  {booking.paymentMethod === "PUNCH_CARD" ? "כרטיסייה" : formatAgorot(booking.priceChargedAgorot)}
                </td>
                <td className="p-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColor[booking.status]}`}>
                    {statusLabel[booking.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {bookings.length === 0 && <p className="p-4 text-center text-sm text-ink-muted">לא נמצאו הרשמות.</p>}
      </div>
    </section>
  );
}
