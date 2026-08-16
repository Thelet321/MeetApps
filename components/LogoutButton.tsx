"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { logoutCustomer } from "@/app/(site)/login/actions";
import { resolveZone } from "@/lib/zones";

/**
 * Client component (needs usePathname) so logging out returns the customer
 * to their current "world" — e.g. logging out from /gel-polish should land
 * back on /gel-polish, not jump into the ceramics/cocktails side. Also
 * honors ?zone=... on pages like /my-bookings — see NavDrawer.
 */
export function LogoutButton() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const zone = resolveZone(pathname ?? "", searchParams.get("zone"));

  return (
    <form action={logoutCustomer}>
      <input type="hidden" name="from" value={zone ?? ""} />
      <button type="submit" className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-sm">
        התנתקות
      </button>
    </form>
  );
}
