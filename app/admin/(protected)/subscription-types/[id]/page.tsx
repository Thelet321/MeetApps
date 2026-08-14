import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { agorotToShekels } from "@/lib/money";
import { updateSubscriptionType } from "../actions";

export const dynamic = "force-dynamic";

const categoryLabel = { CERAMICS: "קרמיקה", GEL_POLISH: "לק ג'ל", COCKTAILS: "קוקטיילים" } as const;

export default async function EditSubscriptionTypePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const type = await prisma.subscriptionType.findUnique({ where: { id } });
  if (!type) notFound();

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/subscription-types" className="text-sm font-semibold text-ink-muted underline">
        ← חזרה לרשימת סוגי המנויים
      </Link>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">
          עריכת סוג מנוי <span className="text-sm font-normal text-ink-muted">({categoryLabel[type.category]})</span>
        </h2>
        <form action={updateSubscriptionType} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={type.id} />
          <input
            name="name"
            defaultValue={type.name}
            placeholder="שם (למשל: חוג חודשי פעמיים בשבוע)"
            required
            className="rounded-xl border border-zinc-200 p-2.5 sm:col-span-2"
          />
          <input
            name="sessionsPerWeek"
            type="number"
            min="1"
            defaultValue={type.sessionsPerWeek}
            placeholder="מפגשים בשבוע"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input
            name="durationDays"
            type="number"
            min="1"
            defaultValue={type.durationDays}
            placeholder="משך בימים (חודש=30, חצי שנה=180)"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input
            name="priceShekels"
            type="number"
            min="1"
            defaultValue={agorotToShekels(type.priceAgorot)}
            placeholder="מחיר (₪)"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5 sm:col-span-2"
          />
          <button type="submit" className="rounded-full bg-ceramics-400 px-6 py-2.5 font-semibold text-ink sm:col-span-2">
            שמירת שינויים
          </button>
        </form>
      </section>
    </div>
  );
}
