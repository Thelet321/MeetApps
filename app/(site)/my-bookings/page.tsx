import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getLoggedInCustomerId } from "@/lib/auth/customerSession";
import { formatHebrewDate, formatHebrewTime } from "@/lib/time";
import { formatAgorot } from "@/lib/money";
import { PatternBackground } from "@/components/PatternBackground";

export const dynamic = "force-dynamic";

const categoryLabel = { CERAMICS: "קרמיקה", GEL_POLISH: "לק ג'ל", COCKTAILS: "קוקטיילים" } as const;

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

  const now = new Date();
  await prisma.subscription.updateMany({
    where: { customerId, status: "ACTIVE", endDate: { lt: now } },
    data: { status: "EXPIRED" },
  });

  const [bookings, punchCards, subscriptions, pendingPurchases] = await Promise.all([
    prisma.booking.findMany({
      where: { customerId },
      include: { service: true, timeSlot: true },
      orderBy: { timeSlot: { startAt: "desc" } },
    }),
    prisma.punchCard.findMany({
      where: { customerId, status: "ACTIVE", OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      include: { punchCardType: true },
    }),
    prisma.subscription.findMany({
      where: { customerId, status: "ACTIVE" },
      include: { subscriptionType: true },
      orderBy: { endDate: "asc" },
    }),
    // Punch-card/subscription purchases don't create a Booking row until
    // confirmed, so without this they'd simply be invisible here while
    // awaiting the owner's manual Bit/cash confirmation.
    prisma.payment.findMany({
      where: {
        status: "PENDING",
        intentCustomerId: customerId,
        OR: [{ intentPunchCardTypeId: { not: null } }, { intentSubscriptionTypeId: { not: null } }],
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const pendingPurchaseDetails = await Promise.all(
    pendingPurchases.map(async (payment) => {
      const name = payment.intentPunchCardTypeId
        ? (await prisma.punchCardType.findUnique({ where: { id: payment.intentPunchCardTypeId } }))?.name
        : (await prisma.subscriptionType.findUnique({ where: { id: payment.intentSubscriptionTypeId! } }))?.name;
      return { paymentId: payment.id, name: name ?? "רכישה", amountAgorot: payment.amountAgorot };
    }),
  );

  return (
    <div className="flex flex-col gap-8 py-4">
      <PatternBackground pattern="wavy" />
      <h1 className="inline-block w-fit rounded-lg bg-white/90 px-3 py-1 text-lg font-bold text-ink">ההרשמות שלי</h1>

      {pendingPurchaseDetails.length > 0 && (
        <section className="rounded-2xl bg-white/90 p-4">
          <h2 className="mb-2 text-sm font-bold text-ink">רכישות ממתינות לאישור</h2>
          <div className="flex flex-col gap-2">
            {pendingPurchaseDetails.map((p) => (
              <div key={p.paymentId} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3">
                <div>
                  <p className="font-medium text-ink">{p.name}</p>
                  <p className="text-xs text-ink-muted">{formatAgorot(p.amountAgorot)}</p>
                </div>
                <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                  ממתין לאישור
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {subscriptions.length > 0 && (
        <section className="rounded-2xl bg-white/90 p-4">
          <h2 className="mb-2 text-sm font-bold text-ink">החוגים הקבועים שלי</h2>
          <div className="flex flex-col gap-2">
            {subscriptions.map((sub) => (
              <div key={sub.id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3">
                <div>
                  <p className="font-medium text-ink">{sub.subscriptionType.name}</p>
                  <p className="text-xs text-ink-muted">
                    {categoryLabel[sub.subscriptionType.category]} · {sub.subscriptionType.sessionsPerWeek}× בשבוע
                  </p>
                </div>
                <span className="text-sm font-semibold text-ink">בתוקף עד {formatHebrewDate(sub.endDate)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {punchCards.length > 0 && (
        <section className="rounded-2xl bg-white/90 p-4">
          <h2 className="mb-2 text-sm font-bold text-ink">הכרטיסיות שלי</h2>
          <div className="flex flex-col gap-2">
            {punchCards.map((card) => (
              <div key={card.id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3">
                <div>
                  <p className="font-medium text-ink">{card.punchCardType.name}</p>
                  <p className="text-xs text-ink-muted">{categoryLabel[card.punchCardType.category]}</p>
                  {card.expiresAt && (
                    <p className="text-xs text-ink-muted">בתוקף עד {formatHebrewDate(card.expiresAt)}</p>
                  )}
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
        <h2 className="mb-3 inline-block w-fit rounded-lg bg-white/90 px-3 py-1 text-sm font-bold text-ink">חוגים שנרשמת אליהם</h2>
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
            <p className="rounded-2xl bg-white/90 p-4 text-center text-sm text-ink-muted">עדיין אין הרשמות לחוגים.</p>
          )}
        </div>
      </section>
    </div>
  );
}
