"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { zoneFromPathname, zoneHomeHref } from "@/lib/zones";

/**
 * Client component (needs usePathname) so the logo stays within the current
 * "world" — clicking it from /gel-polish should go back to /gel-polish, not
 * jump into the ceramics/cocktails side.
 */
export function HeaderLogo() {
  const pathname = usePathname();
  const zone = zoneFromPathname(pathname ?? "");
  const href = zone ? zoneHomeHref[zone] : "/ceramics";

  return (
    <Link href={href} className="justify-self-center text-xl font-bold text-ink">
      MeetApps
    </Link>
  );
}
