import { prisma } from "@/lib/db";
import { formatAgorot } from "@/lib/money";
import { formatHebrewDate, formatHebrewTime } from "@/lib/time";

export const dynamic = "force-dynamic";

const methodLabel = {
  BIT: "ביט",
  CREDIT_CARD: "אשראי",
  PUNCH_CARD: "כרטיסייה",
  CASH: "מזומן",
} as const;

interface Row {
  paymentId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  description: string;
  method: string;
  amountAgorot: number;
  confirmedAt: Date;
}

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();

  // Without a search term, cap at the 300 most recent for a snappy default
  // view. With a search term, the filter must run at the database level
  // across ALL completed payments (not just those 300) — searching by an
  // older customer's name/phone/email previously returned nothing once the
  // business passed 300 completed payments, even though the payment was
  // real, because the old code fetched 300 first and only then filtered.
  const customerMatch = query
    ? { customer: { OR: [{ name: { contains: query } }, { phone: { contains: query } }, { email: { contains: query } }] } }
    : undefined;

  const payments = await prisma.payment.findMany({
    where: {
      status: "COMPLETED",
      ...(customerMatch
        ? { OR: [{ booking: customerMatch }, { punchCard: customerMatch }, { subscription: customerMatch }] }
        : {}),
    },
    include: {
      booking: { include: { customer: true, service: true } },
      punchCard: { include: { customer: true, punchCardType: true } },
      subscription: { include: { customer: true, subscriptionType: true } },
    },
    orderBy: { updatedAt: "desc" },
    ...(query ? {} : { take: 300 }),
  });

  const rows: Row[] = payments.flatMap((payment) => {
    const customer = payment.booking?.customer ?? payment.punchCard?.customer ?? payment.subscription?.customer;
    if (!customer) return [];
    const description = payment.booking
      ? payment.booking.service.name
      : payment.punchCard
        ? payment.punchCard.punchCardType.name
        : payment.subscription
          ? payment.subscription.subscriptionType.name
          : "—";
    return [
      {
        paymentId: payment.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerEmail: customer.email,
        description,
        method: methodLabel[payment.method],
        amountAgorot: payment.amountAgorot,
        confirmedAt: payment.updatedAt,
      },
    ];
  });

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="mb-3 font-bold text-ink">תשלומים שהתקבלו ({rows.length})</h2>
      <form method="GET" className="mb-4 flex gap-2">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="חיפוש לפי שם, טלפון או אימייל"
          className="w-full max-w-sm rounded-xl border border-zinc-200 p-2.5"
        />
        <button type="submit" className="rounded-full bg-ceramics-400 px-5 py-2 text-sm font-semibold text-ink">
          חיפוש
        </button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-right text-xs text-ink-muted">
              <th className="p-2">לקוח</th>
              <th className="p-2">טלפון</th>
              <th className="p-2">אימייל</th>
              <th className="p-2">עבור</th>
              <th className="p-2">אמצעי תשלום</th>
              <th className="p-2">סכום</th>
              <th className="p-2">תאריך אישור</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.paymentId} className="border-b border-zinc-100">
                <td className="p-2 font-medium text-ink">{row.customerName}</td>
                <td className="ltr-field p-2 text-ink-muted">{row.customerPhone}</td>
                <td className="ltr-field p-2 text-ink-muted">{row.customerEmail ?? "—"}</td>
                <td className="p-2 text-ink-muted">{row.description}</td>
                <td className="p-2 text-ink-muted">{row.method}</td>
                <td className="p-2 text-ink-muted">{formatAgorot(row.amountAgorot)}</td>
                <td className="p-2 text-ink-muted">
                  {formatHebrewDate(row.confirmedAt)} {formatHebrewTime(row.confirmedAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-4 text-center text-sm text-ink-muted">לא נמצאו תשלומים.</p>}
      </div>
    </section>
  );
}
