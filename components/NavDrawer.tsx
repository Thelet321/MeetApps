"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { resolveZone, withZoneParam } from "@/lib/zones";

const GEL_POLISH_LINK = { href: "/gel-polish", label: "רישום", emoji: "💅" };
const WORKSHOP_LINKS = [
  { href: "/ceramics", label: "חוג קרמיקה", emoji: "🏺" },
  { href: "/cocktails", label: "סדנאות קוקטיילים", emoji: "🍹" },
];
// Everywhere the current page's zone can't be determined at all (login,
// payment flows) — show everything, same as before this site presented as
// two separate "worlds".
const ALL_CATEGORY_LINKS = [...WORKSHOP_LINKS, GEL_POLISH_LINK];

export function NavDrawer({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const zone = resolveZone(pathname ?? "", searchParams.get("zone"));
  const categoryLinks = zone === "gel-polish" ? [GEL_POLISH_LINK] : zone === "workshops" ? WORKSHOP_LINKS : ALL_CATEGORY_LINKS;
  // Carries the current zone forward as ?zone=... so /my-bookings (and its
  // own nav/logo) stays inside the zone the customer arrived from, instead
  // of falling back to showing everything.
  const myBookingsLink = { href: withZoneParam("/my-bookings", zone), label: "ההרשמות שלי", emoji: "📋" };
  const links = isLoggedIn ? [...categoryLinks, myBookingsLink] : categoryLinks;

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
              const linkPath = link.href.split("?")[0];
              const isActive = pathname?.startsWith(linkPath);
              const activeColor = zone === "gel-polish" ? "bg-techelet-100" : "bg-ceramics-100";
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold transition-colors ${
                    isActive ? `${activeColor} text-ink` : "text-ink-muted hover:bg-zinc-50"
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
