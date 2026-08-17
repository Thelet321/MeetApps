import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getLoggedInCustomerId } from "@/lib/auth/customerSession";
import { formatHebrewDate, formatHebrewTime } from "@/lib/time";
import { formatAgorot } from "@/lib/money";
import { parseZone, zoneCategories } from "@/lib/zones";
import { PatternBackground } from "@/components/PatternBackground";
import type { Category } from "@/app/generated/prisma/client";

export const dynamic = "force-dynamic";

const categoryLabel = { CERAMICS: "קרמיקה", GEL_POLISH: "לק ג'ל", COCKTAILS: "קוקטיילים" } as const;
const zoneLabel = { "gel-polish": "לק ג'ל", workshops: "סדנאות" } as const;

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

export default async function MyBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ zone?: string }>;
}) {
  const bitPhone = process.env.MANUAL_PAYMENT_PHONE ?? "";
  const customerId = await getLoggedInCustomerId();
  if (!customerId) {
    redirect("/login?redirect=/my-bookings");
  }

  // Filters to only the current "world"'s categories when reached from a
  // zone (the nav link appends ?zone=...) — without this, someone browsing
  // gel-polish who also has ceramics/cocktails history would see everything
  // mixed together, breaking the zone separation the moment they open this
  // page. Falls back to showing everything when there's no zone context
  // (e.g. a bookmarked link).
  const { zone: zoneParam } = await searchParams;
  const zone = parseZone(zoneParam);
  // Matches CategoryPage's pattern: section titles stay as plain white pills
  // (like "מחירון"), only the content panel/cards get the zone's accent color.
  const panelBg = zone === "gel-polish" ? "bg-techelet-100" : "bg-white";
  const sectionBg = zone === "gel-polish" ? "bg-techelet-100" : "bg-white/90";
  const itemBg = zone === "gel-polish" ? "" : "bg-white";
  const categoryFilter: { category: { in: Category[] } } | Record<string, never> = zone
    ? { category: { in: zoneCategories[zone] } }
    : {};

  const now = new Date();
  await prisma.subscription.updateMany({
    where: { customerId, status: "ACTIVE", endDate: { lt: now } },
    data: { status: "EXPIRED" },
  });

  const [bookings, punchCards, subscriptions, pendingPurchases] = await Promise.all([
    prisma.booking.findMany({
      where: { customerId, timeSlot: zone ? { category: { in: zoneCategories[zone] } } : {} },
      include: { service: true, timeSlot: true },
      orderBy: { timeSlot: { startAt: "desc" } },
    }),
    prisma.punchCard.findMany({
      where: {
        customerId,
        status: "ACTIVE",
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        punchCardType: categoryFilter,
      },
      include: { punchCardType: true },
    }),
    prisma.subscription.findMany({
      where: { customerId, status: "ACTIVE", subscriptionType: categoryFilter },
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

  const pendingPurchaseDetails = (
    await Promise.all(
      pendingPurchases.map(async (payment) => {
        const type = payment.intentPunchCardTypeId
          ? await prisma.punchCardType.findUnique({ where: { id: payment.intentPunchCardTypeId } })
          : await prisma.subscriptionType.findUnique({ where: { id: payment.intentSubscriptionTypeId! } });
        return { paymentId: payment.id, name: type?.name ?? "רכישה", amountAgorot: payment.amountAgorot, category: type?.category };
      }),
    )
  ).filter((p) => !zone || !p.category || zoneCategories[zone].includes(p.category));

  return (
    <div className="flex flex-col gap-8 py-4">
      {/* Matches each zone's own visual language — plain/uniform for gel-polish, the decorative pattern for workshops. */}
      {zone !== "gel-polish" && <PatternBackground pattern="wavy" />}
      <h1 className="inline-block w-fit rounded-lg bg-white/90 px-3 py-1 text-lg font-bold text-ink">
        ההרשמות שלי{zone && <span className="font-normal text-ink-muted"> · {zoneLabel[zone]}</span>}
      </h1>

      <section>
        <h2 className="mb-3 inline-block w-fit rounded-lg bg-white/90 px-3 py-1 text-sm font-bold text-ink">חוגים שנרשמת אליהם</h2>
        <div className="flex flex-col gap-2">
          {bookings.map((booking) => (
            <div key={booking.id} className={`rounded-2xl ${panelBg} p-4 shadow-sm`}>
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
                {booking.status === "PENDING_PAYMENT" ? (
                  <details className="shrink-0">
                    <summary
                      className={`cursor-pointer list-none rounded-full px-3 py-1 text-xs font-semibold ${statusColor[booking.status]}`}
                    >
                      {statusLabel[booking.status]}
                    </summary>
                    <div className="mt-2 w-48 rounded-lg bg-white p-2 text-right text-xs leading-relaxed text-ink shadow-sm">
                      יש להעביר בביט למספר <span className="ltr-field font-bold">{bitPhone}</span> את הסכום (
                      {formatAgorot(booking.priceChargedAgorot)}) ולאחר מכן לחכות לאישור.
                    </div>
                  </details>
                ) : (
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusColor[booking.status]}`}>
                    {statusLabel[booking.status]}
                  </span>
                )}
              </div>
            </div>
          ))}
          {bookings.length === 0 && (
            <p className="rounded-2xl bg-white/90 p-4 text-center text-sm text-ink-muted">עדיין אין הרשמות לחוגים.</p>
          )}
        </div>
      </section>

      {subscriptions.length > 0 && (
        <section className={`rounded-2xl ${sectionBg} p-4`}>
          <h2 className="mb-2 text-sm font-bold text-ink">החוגים הקבועים שלי</h2>
          <div className="flex flex-col gap-2">
            {subscriptions.map((sub) => (
              <div key={sub.id} className={`flex items-center justify-between gap-3 rounded-xl ${itemBg} p-3`}>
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
        <section className={`rounded-2xl ${sectionBg} p-4`}>
          <h2 className="mb-2 text-sm font-bold text-ink">הכרטיסיות שלי</h2>
          <div className="flex flex-col gap-2">
            {punchCards.map((card) => (
              <div key={card.id} className={`flex items-center justify-between gap-3 rounded-xl ${itemBg} p-3`}>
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

      {pendingPurchaseDetails.length > 0 && (
        <section className={`rounded-2xl ${sectionBg} p-4`}>
          <h2 className="mb-2 text-sm font-bold text-ink">רכישות ממתינות לאישור</h2>
          <div className="flex flex-col gap-2">
            {pendingPurchaseDetails.map((p) => (
              <div key={p.paymentId} className={`flex items-center justify-between gap-3 rounded-xl ${itemBg} p-3`}>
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
    </div>
  );
}
