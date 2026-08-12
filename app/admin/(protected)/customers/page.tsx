import { prisma } from "@/lib/db";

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
          <div key={customer.id} className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
            <div>
              <p className="font-medium text-ink">{customer.name}</p>
              <p className="ltr-field text-sm text-ink-muted">{customer.phone}</p>
            </div>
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
