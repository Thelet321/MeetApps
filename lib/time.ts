const TIME_ZONE = "Asia/Jerusalem";

const dateFormatter = new Intl.DateTimeFormat("he-IL", {
  timeZone: TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
});

const timeFormatter = new Intl.DateTimeFormat("he-IL", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const dateInputFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const weekdayShortFormatter = new Intl.DateTimeFormat("he-IL", {
  timeZone: TIME_ZONE,
  weekday: "short",
});

const dayMonthFormatter = new Intl.DateTimeFormat("he-IL", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "long",
});

export function formatHebrewDate(date: Date): string {
  return dateFormatter.format(date);
}

export function formatHebrewTime(date: Date): string {
  return timeFormatter.format(date);
}

/** yyyy-mm-dd for <input type="date"> in the business's local timezone. */
export function toDateInputValue(date: Date): string {
  return dateInputFormatter.format(date);
}

/**
 * Converts a wall-clock date/time as observed in Asia/Jerusalem into the
 * correct UTC instant, accounting for Israel's DST transitions. Node's
 * Temporal API isn't stable yet (behind --harmony-temporal as of Node 24),
 * so this resolves the UTC offset for the specific date via Intl instead of
 * naive millisecond arithmetic, which would drift by an hour across a
 * DST boundary (relevant for the admin's recurring weekly slot generator).
 */
export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute);
  const offsetMinutes = getOffsetMinutesAt(new Date(utcGuess));
  return new Date(utcGuess - offsetMinutes * 60_000);
}

function getOffsetMinutesAt(instant: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);

  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return Math.round((asUtc - instant.getTime()) / 60_000);
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export interface LocalDate {
  year: number;
  month: number;
  day: number;
}

/** Adds calendar days to a Y/M/D triple (via JS Date's own month/year rollover), not UTC-instant arithmetic. */
export function addCalendarDays(date: LocalDate, days: number): LocalDate {
  const d = new Date(date.year, date.month - 1, date.day + days);
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
}

export function toLocalDate(date: Date): LocalDate {
  const [year, month, day] = toDateInputValue(date).split("-").map(Number);
  return { year, month, day };
}

/** The Sunday (Israel calendar) of the week containing `reference`, as a Y/M/D triple. */
export function getWeekStartLocal(reference: Date = new Date()): LocalDate {
  const local = toLocalDate(reference);
  const weekday = new Date(local.year, local.month - 1, local.day).getDay(); // 0=Sunday
  return addCalendarDays(local, -weekday);
}

export function shiftWeeks(weekStart: LocalDate, weeks: number): LocalDate {
  return addCalendarDays(weekStart, weeks * 7);
}

export function localDateToUtcMidnight(date: LocalDate): Date {
  return zonedTimeToUtc(date.year, date.month, date.day, 0, 0);
}

/** The last UTC instant (23:59:59.999) of a Y/M/D triple as observed in Israel's local time. */
export function localDateToEndOfDayUtc(date: LocalDate): Date {
  return new Date(localDateToUtcMidnight(addCalendarDays(date, 1)).getTime() - 1);
}

/** Parses a plain `yyyy-mm-dd` string (e.g. from <input type="date">) into a Y/M/D triple, or null if malformed/empty. */
export function parseLocalDateParam(param: string | undefined | null): LocalDate | null {
  if (!param || !/^\d{4}-\d{2}-\d{2}$/.test(param)) return null;
  const [year, month, day] = param.split("-").map(Number);
  return { year, month, day };
}

export function localDateToParam(date: LocalDate): string {
  return `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}

/** Parses a `?week=yyyy-mm-dd` param and snaps it to that week's Sunday; falls back to the current week. */
export function parseWeekParam(param: string | undefined): LocalDate {
  if (param && /^\d{4}-\d{2}-\d{2}$/.test(param)) {
    const [year, month, day] = param.split("-").map(Number);
    const weekday = new Date(year, month - 1, day).getDay();
    return addCalendarDays({ year, month, day }, -weekday);
  }
  return getWeekStartLocal();
}

export interface CalendarDayInfo extends LocalDate {
  date: Date; // UTC instant for Israel midnight on this date
  weekdayLabel: string;
  isToday: boolean;
}

export function getWeekDays(weekStart: LocalDate): CalendarDayInfo[] {
  const todayLocal = toLocalDate(new Date());
  return Array.from({ length: 7 }, (_, i) => {
    const local = addCalendarDays(weekStart, i);
    const date = localDateToUtcMidnight(local);
    return {
      ...local,
      date,
      weekdayLabel: weekdayShortFormatter.format(date),
      isToday: local.year === todayLocal.year && local.month === todayLocal.month && local.day === todayLocal.day,
    };
  });
}

export function weeksBetween(from: LocalDate, to: LocalDate): number {
  const a = new Date(from.year, from.month - 1, from.day).getTime();
  const b = new Date(to.year, to.month - 1, to.day).getTime();
  return Math.round((b - a) / (7 * 24 * 60 * 60 * 1000));
}

export function formatWeekRangeLabel(weekStart: LocalDate): string {
  const start = localDateToUtcMidnight(weekStart);
  const end = localDateToUtcMidnight(addCalendarDays(weekStart, 6));
  return `${dayMonthFormatter.format(start)} - ${dayMonthFormatter.format(end)}`;
}
