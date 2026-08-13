import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { agorotToShekels } from "@/lib/money";
import { updateService, deleteService } from "../actions";

export const dynamic = "force-dynamic";

const categoryLabel = { CERAMICS: "קרמיקה", GEL_POLISH: "לק ג'ל", COCKTAILS: "קוקטיילים" } as const;

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const service = await prisma.service.findUnique({ where: { id } });
  if (!service) notFound();

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/services" className="text-sm font-semibold text-ink-muted underline">
        ← חזרה לרשימת השירותים
      </Link>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-ink">
          עריכת שירות <span className="text-sm font-normal text-ink-muted">({categoryLabel[service.category]})</span>
        </h2>
        <form action={updateService} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={service.id} />
          <input
            name="name"
            defaultValue={service.name}
            placeholder="שם השירות"
            required
            className="rounded-xl border border-zinc-200 p-2.5 sm:col-span-2"
          />
          <input
            name="priceShekels"
            type="number"
            step="1"
            min="1"
            defaultValue={agorotToShekels(service.priceAgorot)}
            placeholder="מחיר (₪)"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input
            name="durationMinutes"
            type="number"
            step="5"
            min="15"
            defaultValue={service.durationMinutes}
            placeholder="משך (דקות)"
            required
            className="ltr-field rounded-xl border border-zinc-200 p-2.5"
          />
          <input
            name="description"
            defaultValue={service.description ?? ""}
            placeholder="תיאור (לא חובה)"
            className="rounded-xl border border-zinc-200 p-2.5 sm:col-span-2"
          />
          <button type="submit" className="rounded-full bg-ceramics-400 px-6 py-2.5 font-semibold text-ink sm:col-span-2">
            שמירת שינויים
          </button>
        </form>
      </section>

      <section className="rounded-2xl bg-red-50 p-4">
        <h2 className="mb-2 font-bold text-red-700">מחיקת שירות</h2>
        <p className="mb-3 text-sm text-red-600">
          ניתן למחוק רק שירות שאין לו הרשמות או מועדים קיימים. אם יש, אפשר להשבית אותו במקום מרשימת השירותים.
        </p>
        <form action={deleteService}>
          <input type="hidden" name="id" value={service.id} />
          <button type="submit" className="rounded-full bg-red-600 px-6 py-2.5 font-semibold text-white">
            מחיקת השירות לצמיתות
          </button>
        </form>
      </section>
    </div>
  );
}
