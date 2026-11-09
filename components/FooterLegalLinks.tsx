"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { resolveZone, withZoneParam } from "@/lib/zones";

const LINKS = [
  { href: "/terms", label: "תקנון ותנאי שימוש" },
  { href: "/privacy", label: "מדיניות פרטיות" },
  { href: "/accessibility", label: "הצהרת נגישות" },
];

/**
 * Client component so the links keep the visitor inside their current
 * "world" (gel-polish vs workshops) — the legal pages themselves are
 * zone-neutral, so without ?zone= the nav on them would show every category.
 */
export function FooterLegalLinks() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const zone = resolveZone(pathname ?? "", searchParams.get("zone"));

  return (
    <nav className="mb-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={withZoneParam(link.href, zone)}
          className="rounded-lg bg-white/90 px-3 py-1 underline"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
