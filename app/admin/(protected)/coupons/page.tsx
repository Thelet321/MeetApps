import { prisma } from "@/lib/db";
import { formatAgorot } from "@/lib/money";
import { createCoupon, toggleCouponActive } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">קופונים</h2>
        <div className="flex flex-col gap-2">
          {coupons.map((coupon) => (
            <div key={coupon.id} className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
              <div>
                <p className="font-mono font-semibold text-ink">{coupon.code}</p>
                <p className="text-sm text-ink-muted">
                  {coupon.discountType === "PERCENT" ? `${coupon.discountValue}% הנחה` : `${formatAgorot(coupon.discountValue)} הנחה`}
                  {" · "}
                  שומש {coupon.usesCount}
                  {coupon.maxUses ? `/${coupon.maxUses}` : ""} פעמים
                </p>
              </div>
              <form action={toggleCouponActive}>
                <input type="hidden" name="id" value={coupon.id} />
                <button
                  type="submit"
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    coupon.active ? "bg-green-100 text-green-700" : "bg-zinc-200 text-zinc-600"
                  }`}
                >
                  {coupon.active ? "פעיל" : "מושבת"}
                </button>
              </form>
            </div>
          ))}
          {coupons.length === 0 && <p className="text-sm text-ink-muted">עדיין אין קופונים.</p>}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">קופון חדש</h2>
        <form action={createCoupon} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            name="code"
            placeholder="קוד (למשל SUMMER10)"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <select name="discountType" className="rounded-xl border border-zinc-200 p-2.5" required>
            <option value="PERCENT">אחוז הנחה</option>
            <option value="FIXED_AGOROT">סכום קבוע (₪)</option>
          </select>
          <input
            name="discountValue"
            type="number"
            min="1"
            step="1"
            placeholder="גובה ההנחה"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <select name="categoryRestriction" className="rounded-xl border border-zinc-200 p-2.5">
            <option value="">כל הקטגוריות</option>
            <option value="CERAMICS">קרמיקה בלבד</option>
            <option value="GEL_POLISH">לק ג&apos;ל בלבד</option>
            <option value="COCKTAILS">קוקטיילים בלבד</option>
          </select>
          <input
            name="maxUses"
            type="number"
            min="1"
            placeholder="מגבלת שימושים (לא חובה)"
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input name="validUntil" type="date" className="ltr-field rounded-xl border border-zinc-200 p-2.5" />
          <button type="submit" className="rounded-full bg-ceramics-400 px-6 py-2.5 font-semibold text-ink sm:col-span-2">
            הוספה
          </button>
        </form>
      </section>
    </div>
  );
}
