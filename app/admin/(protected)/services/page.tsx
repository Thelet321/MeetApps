import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatAgorot } from "@/lib/money";
import { createService, toggleServiceActive } from "./actions";

export const dynamic = "force-dynamic";

const categoryLabel = { CERAMICS: "קרמיקה", GEL_POLISH: "לק ג'ל", COCKTAILS: "קוקטיילים" } as const;

export default async function AdminServicesPage() {
  const services = await prisma.service.findMany({ orderBy: [{ category: "asc" }, { priceAgorot: "asc" }] });

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">שירותים קיימים</h2>
        <div className="flex flex-col gap-2">
          {services.map((service) => (
            <div key={service.id} className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
              <div>
                <p className="font-medium text-ink">
                  {service.name} <span className="text-xs text-ink-muted">({categoryLabel[service.category]})</span>
                </p>
                <p className="text-sm text-ink-muted">
                  {formatAgorot(service.priceAgorot)} · {service.durationMinutes} דקות
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/services/${service.id}`}
                  className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink shadow-sm"
                >
                  עריכה
                </Link>
                <form action={toggleServiceActive}>
                  <input type="hidden" name="id" value={service.id} />
                  <button
                    type="submit"
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      service.active ? "bg-green-100 text-green-700" : "bg-zinc-200 text-zinc-600"
                    }`}
                  >
                    {service.active ? "פעיל" : "מושבת"}
                  </button>
                </form>
              </div>
            </div>
          ))}
          {services.length === 0 && <p className="text-sm text-ink-muted">עדיין אין שירותים.</p>}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">הוספת שירות חדש</h2>
        <form action={createService} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select name="category" className="rounded-xl border border-zinc-200 p-2.5" required>
            <option value="CERAMICS">קרמיקה</option>
            <option value="GEL_POLISH">לק ג&apos;ל</option>
            <option value="COCKTAILS">קוקטיילים</option>
          </select>
          <input name="name" placeholder="שם השירות" required className="rounded-xl border border-zinc-200 p-2.5" />
          <input
            name="priceShekels"
            type="number"
            step="1"
            min="1"
            placeholder="מחיר (₪)"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input
            name="durationMinutes"
            type="number"
            step="5"
            min="15"
            placeholder="משך (דקות)"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input
            name="description"
            placeholder="תיאור (לא חובה)"
            className="rounded-xl border border-zinc-200 p-2.5 sm:col-span-2"
          />
          <button
            type="submit"
            className="rounded-full bg-ceramics-400 px-6 py-2.5 font-semibold text-ink sm:col-span-2"
          >
            הוספה
          </button>
        </form>
      </section>
    </div>
  );
}
