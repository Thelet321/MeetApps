"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { resolveZone, zoneHomeHref } from "@/lib/zones";

/**
 * Client component (needs usePathname) so the logo stays within the current
 * "world" — clicking it from /gel-polish should go back to /gel-polish, not
 * jump into the ceramics/cocktails side. Also honors ?zone=... on pages like
 * /my-bookings that don't carry a category in their path — see NavDrawer.
 */
export function HeaderLogo() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const zone = resolveZone(pathname ?? "", searchParams.get("zone"));
  const href = zone ? zoneHomeHref[zone] : "/ceramics";

  return (
    <Link href={href} className="justify-self-center text-xl font-bold text-ink">
      MeetApps
    </Link>
  );
}
