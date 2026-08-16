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

/** The inverse of categoryZone — which categories a given zone's view should include. */
export const zoneCategories: Record<Zone, Category[]> = {
  "gel-polish": ["GEL_POLISH"],
  workshops: ["CERAMICS", "COCKTAILS"],
};

export const zoneHomeHref: Record<Zone, string> = {
  "gel-polish": "/gel-polish",
  workshops: "/ceramics",
};

/**
 * Derives the zone from the URL path itself (a segment match, so it also
 * catches /punch-cards/gel-polish, /subscriptions/ceramics, etc.). Returns
 * null for zone-neutral pages (login, payment flows) — those intentionally
 * keep showing every category, since there's no cheap way to know which zone
 * the visitor arrived from once the category drops out of the URL.
 */
export function zoneFromPathname(pathname: string): Zone | null {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.includes("gel-polish")) return "gel-polish";
  if (segments.includes("ceramics") || segments.includes("cocktails")) return "workshops";
  return null;
}

/** Validates an arbitrary string (e.g. a ?zone= query param) as a real Zone. */
export function parseZone(value: string | undefined | null): Zone | null {
  return value === "gel-polish" || value === "workshops" ? value : null;
}

/**
 * Full zone resolution for a page: prefers the URL path (zoneFromPathname),
 * and falls back to an explicit ?zone= query param for pages like
 * /my-bookings that don't carry a category in their path — the "ההרשמות
 * שלי" nav link appends the current zone as ?zone=... precisely so this page
 * (and its own nav/logo) can stay inside the zone the customer arrived from,
 * instead of falling back to showing everything.
 */
export function resolveZone(pathname: string, zoneParam: string | null | undefined): Zone | null {
  return zoneFromPathname(pathname) ?? parseZone(zoneParam);
}

/**
 * Appends the current zone (if any) as a zone=... param — used by links that
 * navigate to a zone-neutral page like /my-bookings or /book/[slotId]. Safe
 * to call on a URL that already has query params (e.g. a payment redirect
 * URL with its own successUrl/failUrl/amount) — uses "&" instead of "?" then.
 */
export function withZoneParam(href: string, zone: Zone | null): string {
  if (!zone) return href;
  return `${href}${href.includes("?") ? "&" : "?"}zone=${zone}`;
}
