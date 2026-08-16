"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const GROUPS = [
  {
    label: "אישורים ומעקב",
    links: [
      { href: "/admin", label: "לוח בקרה — הזמנות ממתינות" },
      { href: "/admin/punch-cards", label: "כרטיסיות לקוחות" },
      { href: "/admin/subscriptions", label: "מנויי לקוחות" },
    ],
  },
  {
    label: "דוחות ולקוחות",
    links: [
      { href: "/admin/registrations", label: "כל ההרשמות" },
      { href: "/admin/payments", label: "תשלומים" },
      { href: "/admin/customers", label: "לקוחות" },
    ],
  },
  {
    label: "הזנת מידע חדש",
    links: [
      { href: "/admin/slots", label: "מועדים" },
      { href: "/admin/services", label: "שירותים ומחירים" },
      { href: "/admin/coupons", label: "קופונים" },
      { href: "/admin/punch-card-types", label: "סוגי כרטיסיות" },
      { href: "/admin/subscription-types", label: "סוגי מנויים" },
    ],
  },
  {
    label: "הגדרות",
    links: [
      { href: "/admin/settings", label: "הגדרות חשבון" },
      { href: "/admin/errors", label: "יומן שגיאות" },
    ],
  },
];

export function AdminNavDrawer() {
  const [open, setOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState(0);
  const pathname = usePathname();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="פתיחת תפריט ניהול"
        className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 rounded-full bg-white shadow-sm"
      >
        <span className="h-0.5 w-5 rounded-full bg-ink" />
        <span className="h-0.5 w-5 rounded-full bg-ink" />
        <span className="h-0.5 w-5 rounded-full bg-ink" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="סגירת תפריט"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/30"
          />
          <nav className="absolute inset-y-0 right-0 flex w-72 flex-col bg-white p-5 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-bold text-ink">ניהול</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="סגירה"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 text-ink"
              >
                ✕
              </button>
            </div>

            <div className="mb-4 flex gap-1 overflow-x-auto border-b border-zinc-100 pb-2">
              {GROUPS.map((group, i) => (
                <button
                  key={group.label}
                  type="button"
                  onClick={() => setActiveGroup(i)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeGroup === i ? "bg-ceramics-400 text-ink" : "bg-zinc-100 text-ink-muted"
                  }`}
                >
                  {group.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              {GROUPS[activeGroup].links.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={`rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                      isActive ? "bg-ceramics-100 text-ink" : "text-ink-muted hover:bg-zinc-50"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
