"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Client component (needs usePathname) so the generic header "התחברות"
 * button sends the customer back to whatever page they were actually on —
 * e.g. clicking it from /gel-polish should return there after login, not
 * always to /ceramics.
 */
export function LoginLink() {
  const pathname = usePathname();
  const target = pathname && pathname !== "/login" ? pathname : "/ceramics";

  return (
    <Link
      href={`/login?redirect=${encodeURIComponent(target)}`}
      className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-sm"
    >
      התחברות
    </Link>
  );
}
