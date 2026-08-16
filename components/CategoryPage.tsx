import Link from "next/link";
import { getServices, getSlotsInRange, getPunchCardTypes, getSubscriptionTypes, categorySlug, categoryHref } from "@/lib/catalog";
import { PatternBackground } from "@/components/PatternBackground";
import { ServiceCard } from "@/components/ServiceCard";
import { WeekCalendar } from "@/components/WeekCalendar";
import { PriceTag } from "@/components/PriceTag";
import { parseWeekParam, getWeekDays, localDateToUtcMidnight, shiftWeeks } from "@/lib/time";
import { getLoggedInCustomerId } from "@/lib/auth/customerSession";
import type { Category } from "@/app/generated/prisma/client";

const punchCardButtonTheme: Record<Category, string> = {
  CERAMICS: "btn-multicolor text-ink",
  GEL_POLISH: "btn-multicolor text-ink",
  COCKTAILS: "btn-multicolor text-ink",
};

const basePath = categoryHref;
const patternKey: Record<Category, "ceramics" | "gel" | "cocktails"> = {
  CERAMICS: "ceramics",
  GEL_POLISH: "gel",
  COCKTAILS: "cocktails",
};

// Gel-polish gets its own sky-blue ("תכלת") accent instead of the shared
// rust-red panel color the workshop categories use.
const panelTheme: Record<Category, string> = {
  CERAMICS: "bg-gel-100",
  GEL_POLISH: "bg-techelet-100",
  COCKTAILS: "bg-gel-100",
};

export async function CategoryPage({ category, weekParam }: { category: Category; weekParam?: string }) {
  const weekStart = parseWeekParam(weekParam);
  const weekDays = getWeekDays(weekStart);
  const rangeStart = localDateToUtcMidnight(weekStart);
  const rangeEnd = localDateToUtcMidnight(shiftWeeks(weekStart, 1));

  const [services, viewerCustomerId, punchCardTypes, subscriptionTypes] = await Promise.all([
    getServices(category),
    getLoggedInCustomerId(),
    getPunchCardTypes(category),
    getSubscriptionTypes(category),
  ]);
  const slots = await getSlotsInRange(category, rangeStart, rangeEnd, viewerCustomerId ?? undefined);

  return (
    <div className="flex flex-col gap-8 py-4">
      {/* Gel-polish deliberately has no tiled pattern — plain beige background, same as the login/registration pages. */}
      {category !== "GEL_POLISH" && <PatternBackground pattern={patternKey[category]} />}
      <section>
        <h2 className="mb-3 inline-block rounded-lg bg-white/90 px-3 py-1 text-lg font-bold text-ink">מחירון</h2>
        <div className="flex flex-col gap-3 rounded-2xl bg-white/70 p-3 backdrop-blur-sm">
          {services.map((service) => (
            <ServiceCard
              key={service.id}
              name={service.name}
              description={service.description}
              priceAgorot={service.priceAgorot}
              durationMinutes={service.durationMinutes}
              category={category}
            />
          ))}
          {services.length === 0 && (
            <p className="text-sm text-ink-muted">אין כרגע שירותים פעילים בקטגוריה זו.</p>
          )}
        </div>
      </section>

      {punchCardTypes.length > 0 && (
        <section className={`rounded-2xl p-4 ${panelTheme[category]}`}>
          <h2 className="mb-2 text-lg font-bold text-ink">כרטיסיות</h2>
          <ul className="flex flex-col gap-2">
            {punchCardTypes.map((card) => (
              <li key={card.id} className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-ink">{card.name}</p>
                  <p className="text-xs text-ink-muted">{card.sessionCount} מפגשים</p>
                </div>
                <div className="flex items-center gap-3">
                  <PriceTag agorot={card.priceAgorot} className="text-ink" />
                  <Link
                    href={`/punch-cards/${categorySlug[category]}?type=${card.id}`}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${punchCardButtonTheme[category]}`}
                  >
                    רכישה
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {subscriptionTypes.length > 0 && (
        <section className={`rounded-2xl p-4 ${panelTheme[category]}`}>
          <h2 className="mb-2 text-lg font-bold text-ink">חוגים קבועים</h2>
          <ul className="flex flex-col gap-2">
            {subscriptionTypes.map((sub) => (
              <li key={sub.id} className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-ink">{sub.name}</p>
                  <p className="text-xs text-ink-muted">
                    {sub.sessionsPerWeek}× בשבוע · {sub.durationDays} ימים
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <PriceTag agorot={sub.priceAgorot} className="text-ink" />
                  <Link
                    href={`/subscriptions/${categorySlug[category]}?type=${sub.id}`}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${punchCardButtonTheme[category]}`}
                  >
                    רכישה
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-3 inline-block rounded-lg bg-white/90 px-3 py-1 text-lg font-bold text-ink">לוח זמנים להרשמה</h2>
        <WeekCalendar
          category={category}
          basePath={basePath[category]}
          weekStart={weekStart}
          weekDays={weekDays}
          slots={slots}
        />
      </section>
    </div>
  );
}
