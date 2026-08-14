import { prisma } from "@/lib/db";
import { formatAgorot } from "@/lib/money";
import { formatHebrewDate } from "@/lib/time";
import { issuePunchCard, confirmPendingPunchCardPayment } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminPunchCardsPage() {
  const [pendingPayments, punchCards, types] = await Promise.all([
    prisma.payment.findMany({
      where: { status: "PENDING", intentPunchCardTypeId: { not: null } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.punchCard.findMany({
      include: { customer: true, punchCardType: true },
      orderBy: { issuedAt: "desc" },
      take: 50,
    }),
    prisma.punchCardType.findMany({ where: { active: true } }),
  ]);

  const pendingDetails = await Promise.all(
    pendingPayments.map(async (payment) => {
      const [customer, punchCardType] = await Promise.all([
        payment.intentCustomerId ? prisma.customer.findUnique({ where: { id: payment.intentCustomerId } }) : null,
        payment.intentPunchCardTypeId
          ? prisma.punchCardType.findUnique({ where: { id: payment.intentPunchCardTypeId } })
          : null,
      ]);
      return { payment, customer, punchCardType };
    }),
  );

  return (
    <div className="flex flex-col gap-6">
      {pendingDetails.length > 0 && (
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-bold text-ink">רכישות כרטיסיות ממתינות לתשלום ({pendingDetails.length})</h2>
          <div className="flex flex-col gap-2">
            {pendingDetails.map(({ payment, customer, punchCardType }) => (
              <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
                <div>
                  <p className="font-medium text-ink">
                    {customer?.name ?? "לקוח/ה"}{" "}
                    <span className="ltr-field text-xs text-ink-muted">{customer?.phone}</span>
                  </p>
                  <p className="text-sm text-ink-muted">
                    {punchCardType?.name} · {formatAgorot(payment.amountAgorot)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <form action={confirmPendingPunchCardPayment}>
                    <input type="hidden" name="paymentId" value={payment.id} />
                    <input type="hidden" name="method" value="BIT" />
                    <button type="submit" className="rounded-full bg-ceramics-100 px-3 py-1 text-xs font-semibold text-ceramics-700">
                      אשר תשלום בביט
                    </button>
                  </form>
                  <form action={confirmPendingPunchCardPayment}>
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
        <h2 className="mb-3 font-bold text-ink">כרטיסיות לקוחות (50 אחרונות)</h2>
        <div className="flex flex-col gap-2">
          {punchCards.map((card) => (
            <div key={card.id} className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
              <div>
                <p className="font-medium text-ink">
                  {card.customer.name} <span className="ltr-field text-xs text-ink-muted">{card.customer.phone}</span>
                </p>
                <p className="text-sm text-ink-muted">
                  {card.punchCardType.name}
                  {card.status === "ACTIVE" && card.expiresAt && ` · בתוקף עד ${formatHebrewDate(card.expiresAt)}`}
                </p>
              </div>
              <span className="text-sm font-semibold text-ink">
                {card.remainingSessions}/{card.totalSessions}
              </span>
            </div>
          ))}
          {punchCards.length === 0 && <p className="text-sm text-ink-muted">עדיין לא הונפקו כרטיסיות.</p>}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">הנפקת כרטיסייה ידנית</h2>
        <p className="mb-3 text-xs text-ink-muted">לשימוש כשהתשלום התקבל מחוץ לאתר (מזומן/העברה).</p>
        <form action={issuePunchCard} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select name="punchCardTypeId" required className="rounded-xl border border-zinc-200 p-2.5 sm:col-span-2">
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
