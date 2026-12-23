import Link from "next/link";
import {
  formatHebrewTime,
  formatWeekRangeLabel,
  localDateToParam,
  shiftWeeks,
  weeksBetween,
  getWeekStartLocal,
  toLocalDate,
  type LocalDate,
  type CalendarDayInfo,
} from "@/lib/time";
import type { CalendarSlot } from "@/lib/catalog";
import { categoryZone, withZoneParam } from "@/lib/zones";
import type { Category } from "@/app/generated/prisma/client";

const MAX_WEEKS_BACK = 1;
const MAX_WEEKS_FORWARD = 53;

// Gel-polish gets its own sky-blue ("תכלת") accent instead of the shared
// rust-red panel color the workshop categories use.
const dayHeaderTheme: Record<Category, string> = {
  CERAMICS: "bg-gel-100",
  GEL_POLISH: "bg-techelet-100",
  COCKTAILS: "bg-gel-100",
};

const bookButtonTheme: Record<Category, string> = {
  CERAMICS: "btn-multicolor text-ink",
  GEL_POLISH: "btn-multicolor text-ink",
  COCKTAILS: "btn-multicolor text-ink",
};

const emptyDayLabel: Record<Category, string> = {
  CERAMICS: "אין שיעורים",
  GEL_POLISH: "אין תורים",
  COCKTAILS: "אין סדנאות",
};

function dayKey(date: LocalDate): string {
  return `${date.year}-${date.month}-${date.day}`;
}

export function WeekCalendar({
  category,
  basePath,
  weekStart,
  weekDays,
  slots,
}: {
  category: Category;
  basePath: string;
  weekStart: LocalDate;
  weekDays: CalendarDayInfo[];
  slots: CalendarSlot[];
}) {
  const slotsByDay = new Map<string, CalendarSlot[]>();
  for (const day of weekDays) {
    slotsByDay.set(dayKey(day), []);
  }
  for (const slot of slots) {
    const key = dayKey(toLocalDate(slot.startAt));
    slotsByDay.get(key)?.push(slot);
  }

  const weekOffset = weeksBetween(getWeekStartLocal(), weekStart);
  const prevWeek = shiftWeeks(weekStart, -1);
  const nextWeek = shiftWeeks(weekStart, 1);
  const canGoBack = weekOffset > -MAX_WEEKS_BACK;
  const canGoForward = weekOffset < MAX_WEEKS_FORWARD;

  return (
    <div className="rounded-2xl bg-white/70 p-3 backdrop-blur-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        {canGoBack ? (
          <Link
            href={`${basePath}?week=${localDateToParam(prevWeek)}`}
            className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-ink shadow-sm"
          >
            › שבוע קודם
          </Link>
        ) : (
          <span />
        )}
        <p className="text-sm font-semibold text-ink">{formatWeekRangeLabel(weekStart)}</p>
        {canGoForward ? (
          <Link
            href={`${basePath}?week=${localDateToParam(nextWeek)}`}
            className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-ink shadow-sm"
          >
            שבוע הבא ‹
          </Link>
        ) : (
          <span />
        )}
      </div>

      <div
        className="flex snap-x gap-2 overflow-x-auto pb-2"
        role="region"
        aria-label="לוח זמנים שבועי"
        tabIndex={0}
      >
        {weekDays.map((day) => {
          const daySlots = slotsByDay.get(dayKey(day)) ?? [];
          return (
            <div key={dayKey(day)} className="flex w-28 flex-shrink-0 snap-start flex-col gap-2 sm:w-36">
              <div
                className={`rounded-xl p-2 text-center ${dayHeaderTheme[category]} ${day.isToday ? "ring-2 ring-inset ring-ink/30" : ""}`}
              >
                <p className="text-xs text-ink-muted">{day.weekdayLabel}</p>
                <p className="font-bold text-ink">{day.day}</p>
              </div>
              {daySlots.length === 0 ? (
                <p className="py-2 text-center text-xs text-ink-muted">{emptyDayLabel[category]}</p>
              ) : (
                daySlots.map((slot) => {
                  const isBookable = !slot.isPast && slot.availableSeats > 0;
                  return (
                    <div
                      key={slot.id}
                      className={`rounded-xl p-2 text-xs shadow-sm ${
                        slot.myBookingStatus === "CONFIRMED"
                          ? "bg-green-50 ring-1 ring-green-300"
                          : slot.myBookingStatus === "PENDING_PAYMENT"
                            ? "bg-amber-50 ring-1 ring-amber-300"
                            : "bg-white"
                      }`}
                    >
                      <p className="font-semibold text-ink">{formatHebrewTime(slot.startAt)}</p>
                      <p className="mt-0.5 text-ink-muted">{slot.service.name}</p>
                      <p className="mt-0.5 text-ink-muted">
                        {slot.capacity - slot.availableSeats}/{slot.capacity}
                      </p>
                      {slot.myBookingStatus === "CONFIRMED" ? (
                        <span className="mt-1.5 block rounded-full bg-green-100 px-2 py-1 text-center text-[11px] font-semibold text-green-700">
                          ✓ נרשמת
                        </span>
                      ) : slot.myBookingStatus === "PENDING_PAYMENT" ? (
                        <span className="mt-1.5 block rounded-full bg-amber-100 px-2 py-1 text-center text-[11px] font-semibold text-amber-800">
                          נרשמת · ממתין לתשלום
                        </span>
                      ) : isBookable ? (
                        <Link
                          href={withZoneParam(`/book/${slot.id}`, categoryZone[category])}
                          className={`mt-1.5 block rounded-full px-2 py-1 text-center text-[11px] font-semibold ${bookButtonTheme[category]}`}
                        >
                          הרשמה
                        </Link>
                      ) : (
                        <span className="mt-1.5 block rounded-full bg-zinc-100 px-2 py-1 text-center text-[11px] font-semibold text-ink-muted">
                          {slot.isPast ? "עבר" : "מלא"}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
