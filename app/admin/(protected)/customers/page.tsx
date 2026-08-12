import { prisma } from "@/lib/db";
import { updateCustomerName } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const customers = await prisma.customer.findMany({
    include: {
      _count: { select: { bookings: true, punchCards: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="mb-3 font-bold text-ink">לקוחות ({customers.length})</h2>
      <div className="flex flex-col gap-2">
        {customers.map((customer) => (
          <div key={customer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
            <form action={updateCustomerName} className="flex items-center gap-2">
              <input type="hidden" name="id" value={customer.id} />
              <input
                name="name"
                defaultValue={customer.name}
                className="rounded-lg border border-zinc-200 p-1.5 text-sm font-medium text-ink"
              />
              <button type="submit" className="rounded-full bg-ceramics-100 px-3 py-1 text-xs font-semibold text-ceramics-700">
                שמירה
              </button>
              <span className="ltr-field text-sm text-ink-muted">{customer.phone}</span>
            </form>
            <div className="text-left text-xs text-ink-muted">
              <p>{customer._count.bookings} הזמנות</p>
              <p>{customer._count.punchCards} כרטיסיות</p>
            </div>
          </div>
        ))}
        {customers.length === 0 && <p className="text-sm text-ink-muted">עדיין אין לקוחות.</p>}
      </div>
    </section>
  );
}
