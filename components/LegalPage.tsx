import type { ReactNode } from "react";
import { LEGAL_LAST_UPDATED } from "@/lib/legal";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5 py-4">
      <h1 className="inline-block w-fit rounded-lg bg-white/90 px-3 py-1 text-lg font-bold text-ink">{title}</h1>
      <article className="flex flex-col gap-5 rounded-2xl bg-white p-5 text-sm leading-relaxed text-ink shadow-sm">
        {children}
        <p className="border-t border-zinc-100 pt-3 text-xs text-ink-muted">עודכן לאחרונה: {LEGAL_LAST_UPDATED}</p>
      </article>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function LegalList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1 pr-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
