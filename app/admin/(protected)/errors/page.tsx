import { prisma } from "@/lib/db";
import { formatHebrewDate, formatHebrewTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function AdminErrorsPage() {
  const logs = await prisma.errorLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="mb-1 font-bold text-ink">יומן שגיאות ({logs.length})</h2>
      <p className="mb-4 text-xs text-ink-muted">
        שגיאות לא-צפויות שקרו באתר (למשל בזמן הרשמה, רכישה או הוספת שירות) — נשמרות כאן כדי שאפשר יהיה לאבחן מה השתבש.
        שגיאות ישנות מ-7 ימים נמחקות אוטומטית פעם בשבוע.
      </p>
      <div className="flex flex-col gap-3">
        {logs.map((log) => (
          <details key={log.id} className="rounded-xl bg-red-50 p-3">
            <summary className="cursor-pointer text-sm">
              <span className="font-semibold text-red-700">{log.route}</span>{" "}
              <span className="text-ink-muted">
                — {formatHebrewDate(log.createdAt)} {formatHebrewTime(log.createdAt)}
              </span>
              <span className="mr-2 text-ink">{log.message}</span>
            </summary>
            <div className="mt-2 flex flex-col gap-2 text-xs">
              {log.context && (
                <div>
                  <p className="font-semibold text-ink-muted">הקשר:</p>
                  <pre className="ltr-field overflow-x-auto rounded-lg bg-white p-2 text-[11px]">{log.context}</pre>
                </div>
              )}
              {log.stack && (
                <div>
                  <p className="font-semibold text-ink-muted">Stack trace:</p>
                  <pre className="ltr-field overflow-x-auto rounded-lg bg-white p-2 text-[11px]">{log.stack}</pre>
                </div>
              )}
            </div>
          </details>
        ))}
        {logs.length === 0 && <p className="text-sm text-ink-muted">אין שגיאות רשומות — הכל תקין.</p>}
      </div>
    </section>
  );
}
