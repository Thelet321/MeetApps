import { prisma } from "@/lib/db";
import { formatHebrewDate, formatHebrewTime } from "@/lib/time";
import { formatAgorot } from "@/lib/money";
import { activeBookingFilter } from "@/lib/bookings/availability";
import { createSlots, cancelSlot } from "./actions";

export const dynamic = "force-dynamic";

const categoryLabel = { CERAMICS: "קרמיקה", GEL_POLISH: "לק ג'ל", COCKTAILS: "קוקטיילים" } as const;

export default async function AdminSlotsPage() {
  const [slots, services] = await Promise.all([
    prisma.timeSlot.findMany({
      where: { status: "OPEN", startAt: { gt: new Date() } },
      include: { bookings: { where: activeBookingFilter() }, service: true },
      orderBy: { startAt: "asc" },
    }),
    prisma.service.findMany({ where: { active: true }, orderBy: [{ category: "asc" }, { priceAgorot: "asc" }] }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">מועדים פתוחים</h2>
        <div className="flex flex-col gap-2">
          {slots.map((slot) => (
            <div key={slot.id} className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
              <div>
                <p className="font-medium text-ink">
                  {formatHebrewDate(slot.startAt)} · {formatHebrewTime(slot.startAt)}–{formatHebrewTime(slot.endAt)}
                </p>
                <p className="text-sm text-ink-muted">
                  {slot.service.name} ({categoryLabel[slot.category]}) · {slot.bookings.length}/{slot.capacity} תפוסים
                </p>
              </div>
              <form action={cancelSlot}>
                <input type="hidden" name="id" value={slot.id} />
                <button type="submit" className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
                  ביטול מועד
                </button>
              </form>
            </div>
          ))}
          {slots.length === 0 && <p className="text-sm text-ink-muted">אין כרגע מועדים פתוחים.</p>}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">הוספת מועד</h2>
        <p className="mb-3 text-xs text-ink-muted">
          בחרי שירות מהמחירון — התאריך, השעה והמחיר ייקבעו לפיו. ניתן לחזור על אותו מועד במספר שבועות רצופים (לדוגמה: כל יום שלישי ב-18:00).
        </p>
        <form action={createSlots} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select name="serviceId" required className="rounded-xl border border-zinc-200 p-2.5 sm:col-span-2">
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} ({categoryLabel[service.category]}) — {formatAgorot(service.priceAgorot)}
              </option>
            ))}
          </select>
          <div>
            <label className="mb-1 block text-xs text-ink-muted" htmlFor="capacity">
              מספר משתתפים מקסימלי
            </label>
            <input
              id="capacity"
              name="capacity"
              type="number"
              min="1"
              defaultValue={4}
              required
              className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-muted" htmlFor="repeatWeeks">
              חזרה על פני כמה שבועות
            </label>
            <input
              id="repeatWeeks"
              name="repeatWeeks"
              type="number"
              min="1"
              max="26"
              defaultValue={1}
              className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-muted" htmlFor="date">
              תאריך
            </label>
            <input id="date" name="date" type="date" required className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-muted" htmlFor="startTime">
              שעת התחלה
            </label>
            <input id="startTime" name="startTime" type="time" required className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5" />
          </div>
          <button type="submit" className="rounded-full bg-ceramics-400 px-6 py-2.5 font-semibold text-ink sm:col-span-2">
            הוספה
          </button>
        </form>
        {services.length === 0 && (
          <p className="mt-2 text-sm text-red-600">קודם יש להוסיף שירות אחד לפחות ב&quot;שירותים ומחירים&quot;.</p>
        )}
      </section>
    </div>
  );
}
