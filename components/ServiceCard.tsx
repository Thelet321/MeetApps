import { PriceTag } from "@/components/PriceTag";
import type { Category } from "@/app/generated/prisma/client";

const themeClasses: Record<Category, string> = {
  CERAMICS: "border-gel-200 bg-gel-50",
  GEL_POLISH: "border-gel-200 bg-gel-50",
  COCKTAILS: "border-gel-200 bg-gel-50",
};

export function ServiceCard({
  name,
  description,
  priceAgorot,
  durationMinutes,
  category,
}: {
  name: string;
  description: string | null;
  priceAgorot: number;
  durationMinutes: number;
  category: Category;
}) {
  return (
    <div className={`rounded-2xl border p-4 ${themeClasses[category]}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-ink">{name}</h3>
          {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
          <p className="mt-1 text-xs text-ink-muted">{durationMinutes} דקות</p>
        </div>
        <PriceTag agorot={priceAgorot} className="whitespace-nowrap text-ink" />
      </div>
    </div>
  );
}
