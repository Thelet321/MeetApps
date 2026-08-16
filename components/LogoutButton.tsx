"use client";

import { usePathname } from "next/navigation";
import { logoutCustomer } from "@/app/(site)/login/actions";

/**
 * Client component (needs usePathname) so logging out returns the customer
 * to their current "world" — e.g. logging out from /gel-polish should land
 * back on /gel-polish, not jump into the ceramics/cocktails side.
 */
export function LogoutButton() {
  const pathname = usePathname();

  return (
    <form action={logoutCustomer}>
      <input type="hidden" name="from" value={pathname ?? ""} />
      <button type="submit" className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-sm">
        התנתקות
      </button>
    </form>
  );
}
