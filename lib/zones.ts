import type { Category } from "@/app/generated/prisma/client";

/**
 * The site presents as two separate "worlds" to visitors even though it's
 * one shared app/database: gel-polish stands alone, while ceramics and
 * cocktails are grouped together as "workshops" — see NavDrawer/HeaderLogo.
 * This is navigation-only (nothing blocks a direct URL visit across zones),
 * so it's just a display grouping, not an access-control boundary.
 *
 * Deliberately kept in its own file with zero imports from lib/db.ts or any
 * other server-only module — NavDrawer/HeaderLogo/LogoutButton are client
 * components that import this directly, and importing lib/catalog.ts (which
 * pulls in Prisma) from a client component breaks the browser build.
 */
export type Zone = "gel-polish" | "workshops";

export const categoryZone: Record<Category, Zone> = {
  GEL_POLISH: "gel-polish",
  CERAMICS: "workshops",
  COCKTAILS: "workshops",
};

export const zoneHomeHref: Record<Zone, string> = {
  "gel-polish": "/gel-polish",
  workshops: "/ceramics",
};

/**
 * Derives the zone from the URL path itself (a segment match, so it also
 * catches /punch-cards/gel-polish, /subscriptions/ceramics, etc.). Returns
 * null for zone-neutral pages (login, my-bookings, payment flows) — those
 * intentionally keep showing every category, since there's no cheap way to
 * know which zone the visitor arrived from once the category drops out of
 * the URL.
 */
export function zoneFromPathname(pathname: string): Zone | null {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.includes("gel-polish")) return "gel-polish";
  if (segments.includes("ceramics") || segments.includes("cocktails")) return "workshops";
  return null;
}
