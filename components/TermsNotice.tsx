import type { Category } from "@/app/generated/prisma/client";
import { categoryZone, withZoneParam } from "@/lib/zones";

/** One-line consent notice shown under purchase/booking submit buttons. */
export function TermsNotice({ category }: { category: Category }) {
  const zone = categoryZone[category];
  return (
    <p className="text-center text-xs text-ink-muted">
      בלחיצה על &quot;המשך&quot; את/ה מאשר/ת את{" "}
      <a href={withZoneParam("/terms", zone)} target="_blank" rel="noopener noreferrer" className="underline">
        התקנון ומדיניות הביטולים
      </a>
      .
    </p>
  );
}
