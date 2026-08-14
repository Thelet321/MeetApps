import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatAgorot } from "@/lib/money";
import { createSubscriptionType, toggleSubscriptionTypeActive } from "./actions";

export const dynamic = "force-dynamic";

const categoryLabel = { CERAMICS: "קרמיקה", GEL_POLISH: "לק ג'ל", COCKTAILS: "קוקטיילים" } as const;

export default async function AdminSubscriptionTypesPage() {
  const types = await prisma.subscriptionType.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">סוגי מנויים (חוגים קבועים)</h2>
        <div className="flex flex-col gap-2">
          {types.map((type) => (
            <div key={type.id} className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
              <div>
                <p className="font-medium text-ink">
                  {type.name} <span className="text-xs text-ink-muted">({categoryLabel[type.category]})</span>
                </p>
                <p className="text-sm text-ink-muted">
                  {type.sessionsPerWeek}× בשבוע · {type.durationDays} ימים · {formatAgorot(type.priceAgorot)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/subscription-types/${type.id}`}
                  className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink shadow-sm"
                >
                  עריכה
                </Link>
                <form action={toggleSubscriptionTypeActive}>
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
          {types.length === 0 && <p className="text-sm text-ink-muted">עדיין אין סוגי מנויים.</p>}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">סוג מנוי חדש</h2>
        <p className="mb-3 text-xs text-ink-muted">
          לדוגמה: חוג קרמיקה חודשי פעמיים בשבוע (durationDays 30), או חוג לחצי שנה פעם בשבוע (durationDays 180).
        </p>
        <form action={createSubscriptionType} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select name="category" className="rounded-xl border border-zinc-200 p-2.5" required>
            <option value="CERAMICS">קרמיקה</option>
            <option value="GEL_POLISH">לק ג&apos;ל</option>
            <option value="COCKTAILS">קוקטיילים</option>
          </select>
          <input name="name" placeholder="שם (למשל: חוג חודשי פעמיים בשבוע)" required className="rounded-xl border border-zinc-200 p-2.5" />
          <input
            name="sessionsPerWeek"
            type="number"
            min="1"
            placeholder="מפגשים בשבוע"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input
            name="durationDays"
            type="number"
            min="1"
            placeholder="משך בימים (חודש=30, חצי שנה=180)"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input
            name="priceShekels"
            type="number"
            min="1"
            placeholder="מחיר (₪)"
            required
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
