import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatAgorot } from "@/lib/money";
import { createPunchCardType, togglePunchCardTypeActive } from "./actions";

export const dynamic = "force-dynamic";

const categoryLabel = { CERAMICS: "קרמיקה", GEL_POLISH: "לק ג'ל", COCKTAILS: "קוקטיילים" } as const;

export default async function AdminPunchCardTypesPage() {
  const types = await prisma.punchCardType.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">סוגי כרטיסיות</h2>
        <div className="flex flex-col gap-2">
          {types.map((type) => (
            <div key={type.id} className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
              <div>
                <p className="font-medium text-ink">
                  {type.name} <span className="text-xs text-ink-muted">({categoryLabel[type.category]})</span>
                </p>
                <p className="text-sm text-ink-muted">
                  {type.sessionCount} מפגשים · {formatAgorot(type.priceAgorot)}
                  {type.validityDays != null && ` · בתוקף ${type.validityDays} ימים מההנפקה`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/punch-card-types/${type.id}`}
                  className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink shadow-sm"
                >
                  עריכה
                </Link>
                <form action={togglePunchCardTypeActive}>
                  <input type="hidden" name="id" value={type.id} />
                  <button
                    type="submit"
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      type.active ? "bg-green-100 text-green-700" : "bg-zinc-200 text-zinc-600"
                    }`}
                  >
                    {type.active ? "פעיל" : "מושבת"}
                  </button>
                </form>
              </div>
            </div>
          ))}
          {types.length === 0 && <p className="text-sm text-ink-muted">עדיין אין סוגי כרטיסיות.</p>}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">סוג כרטיסייה חדש</h2>
        <form action={createPunchCardType} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select name="category" className="rounded-xl border border-zinc-200 p-2.5" required>
            <option value="CERAMICS">קרמיקה</option>
            <option value="GEL_POLISH">לק ג&apos;ל</option>
            <option value="COCKTAILS">קוקטיילים</option>
          </select>
          <input name="name" placeholder="שם (למשל: כרטיסיית 5 מפגשים)" required className="rounded-xl border border-zinc-200 p-2.5" />
          <input
            name="sessionCount"
            type="number"
            min="1"
            placeholder="מספר מפגשים"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input
            name="priceShekels"
            type="number"
            min="1"
            placeholder="מחיר (₪)"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input
            name="validityDays"
            type="number"
            min="1"
            placeholder="תוקף בימים מההנפקה (לא חובה)"
            className="ltr-field rounded-xl border border-zinc-200 p-2.5 sm:col-span-2"
          />
          <button type="submit" className="rounded-full bg-ceramics-400 px-6 py-2.5 font-semibold text-ink sm:col-span-2">
            הוספה
          </button>
        </form>
      </section>
    </div>
  );
}
