import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { agorotToShekels } from "@/lib/money";
import { updatePunchCardType } from "../actions";

export const dynamic = "force-dynamic";

const categoryLabel = { CERAMICS: "קרמיקה", GEL_POLISH: "לק ג'ל", COCKTAILS: "קוקטיילים" } as const;

export default async function EditPunchCardTypePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const type = await prisma.punchCardType.findUnique({ where: { id } });
  if (!type) notFound();

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/punch-card-types" className="text-sm font-semibold text-ink-muted underline">
        ← חזרה לרשימת סוגי הכרטיסיות
      </Link>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">
          עריכת סוג כרטיסייה <span className="text-sm font-normal text-ink-muted">({categoryLabel[type.category]})</span>
        </h2>
        <form action={updatePunchCardType} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={type.id} />
          <input
            name="name"
            defaultValue={type.name}
            placeholder="שם (למשל: כרטיסיית 5 מפגשים)"
            required
            className="rounded-xl border border-zinc-200 p-2.5 sm:col-span-2"
          />
          <input
            name="sessionCount"
            type="number"
            min="1"
            defaultValue={type.sessionCount}
            placeholder="מספר מפגשים"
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
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input
            name="validityDays"
            type="number"
            min="1"
            defaultValue={type.validityDays ?? ""}
            placeholder="תוקף בימים מההנפקה (לא חובה)"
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
