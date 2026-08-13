"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const CATEGORY_LINKS = [
  { href: "/ceramics", label: "עולם הקרמיקה", emoji: "🏺" },
  { href: "/gel-polish", label: "עולם הלק ג'ל", emoji: "💅" },
  { href: "/cocktails", label: "עולם הקוקטיילים", emoji: "🍹" },
];

const MY_BOOKINGS_LINK = { href: "/my-bookings", label: "ההרשמות שלי", emoji: "📋" };

export function NavDrawer({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const links = isLoggedIn ? [...CATEGORY_LINKS, MY_BOOKINGS_LINK] : CATEGORY_LINKS;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="פתיחת תפריט"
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
          <nav className="absolute inset-y-0 right-0 flex w-64 flex-col gap-2 bg-white p-5 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-bold text-ink">תפריט</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="סגירה"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 text-ink"
              >
                ✕
              </button>
            </div>
            {links.map((link) => {
              const isActive = pathname?.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold transition-colors ${
                    isActive ? "bg-ceramics-100 text-ink" : "text-ink-muted hover:bg-zinc-50"
                  }`}
                >
                  <span className="text-xl">{link.emoji}</span>
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </>
  );
}
