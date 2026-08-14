import { prisma } from "@/lib/db";
import { formatAgorot } from "@/lib/money";
import { formatHebrewDate } from "@/lib/time";
import { issueSubscription, confirmPendingSubscriptionPayment } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminSubscriptionsPage() {
  // Without this, a subscription past its endDate keeps showing "פעיל"
  // (Active) here indefinitely — this page is the owner's authoritative view
  // of who currently holds a valid pass, so it needs its own lazy-expiry
  // sweep rather than relying on the customer happening to load /my-bookings.
  await prisma.subscription.updateMany({
    where: { status: "ACTIVE", endDate: { lt: new Date() } },
    data: { status: "EXPIRED" },
  });

  const [pendingPayments, subscriptions, types] = await Promise.all([
    prisma.payment.findMany({
      where: { status: "PENDING", intentSubscriptionTypeId: { not: null } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.subscription.findMany({
      include: { customer: true, subscriptionType: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.subscriptionType.findMany({ where: { active: true } }),
  ]);

  const pendingDetails = await Promise.all(
    pendingPayments.map(async (payment) => {
      const [customer, subscriptionType] = await Promise.all([
        payment.intentCustomerId ? prisma.customer.findUnique({ where: { id: payment.intentCustomerId } }) : null,
        payment.intentSubscriptionTypeId
          ? prisma.subscriptionType.findUnique({ where: { id: payment.intentSubscriptionTypeId } })
          : null,
      ]);
      return { payment, customer, subscriptionType };
    }),
  );

  const statusLabel = { ACTIVE: "פעיל", EXPIRED: "פג תוקף", CANCELLED: "בוטל" } as const;

  return (
    <div className="flex flex-col gap-6">
      {pendingDetails.length > 0 && (
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-bold text-ink">רכישות מנוי ממתינות לתשלום ({pendingDetails.length})</h2>
          <div className="flex flex-col gap-2">
            {pendingDetails.map(({ payment, customer, subscriptionType }) => (
              <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
                <div>
                  <p className="font-medium text-ink">
                    {customer?.name ?? "לקוח/ה"}{" "}
                    <span className="ltr-field text-xs text-ink-muted">{customer?.phone}</span>
                  </p>
                  <p className="text-sm text-ink-muted">
                    {subscriptionType?.name} · {formatAgorot(payment.amountAgorot)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <form action={confirmPendingSubscriptionPayment}>
                    <input type="hidden" name="paymentId" value={payment.id} />
                    <input type="hidden" name="method" value="BIT" />
                    <button type="submit" className="rounded-full bg-ceramics-100 px-3 py-1 text-xs font-semibold text-ceramics-700">
                      אשר תשלום בביט
                    </button>
                  </form>
                  <form action={confirmPendingSubscriptionPayment}>
                    <input type="hidden" name="paymentId" value={payment.id} />
                    <input type="hidden" name="method" value="CASH" />
                    <button type="submit" className="rounded-full bg-gel-100 px-3 py-1 text-xs font-semibold text-gel-700">
                      אשר תשלום במזומן
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">מנויי לקוחות (50 אחרונים)</h2>
        <div className="flex flex-col gap-2">
          {subscriptions.map((sub) => (
            <div key={sub.id} className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
              <div>
                <p className="font-medium text-ink">
                  {sub.customer.name} <span className="ltr-field text-xs text-ink-muted">{sub.customer.phone}</span>
                </p>
                <p className="text-sm text-ink-muted">
                  {sub.subscriptionType.name} · בתוקף עד {formatHebrewDate(sub.endDate)}
                </p>
              </div>
              <span className="text-sm font-semibold text-ink">{statusLabel[sub.status]}</span>
            </div>
          ))}
          {subscriptions.length === 0 && <p className="text-sm text-ink-muted">עדיין לא הונפקו מנויים.</p>}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">הנפקת מנוי ידנית</h2>
        <p className="mb-3 text-xs text-ink-muted">לשימוש כשהתשלום התקבל מחוץ לאתר (מזומן/העברה).</p>
        <form action={issueSubscription} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select name="subscriptionTypeId" required className="rounded-xl border border-zinc-200 p-2.5 sm:col-span-2">
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <input name="customerName" placeholder="שם הלקוחה/הלקוח" required className="rounded-xl border border-zinc-200 p-2.5" />
          <input
            name="customerPhone"
            placeholder="0501234567"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <select name="method" required className="rounded-xl border border-zinc-200 p-2.5 sm:col-span-2">
            <option value="CASH">התקבל במזומן</option>
            <option value="BIT">התקבל בביט</option>
          </select>
          <button type="submit" className="rounded-full bg-ceramics-400 px-6 py-2.5 font-semibold text-ink sm:col-span-2">
            הנפקה
          </button>
        </form>
      </section>
    </div>
  );
}
