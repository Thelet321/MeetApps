import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { logout } from "@/lib/auth/actions";

const NAV_ITEMS = [
  { href: "/admin", label: "לוח בקרה" },
  { href: "/admin/registrations", label: "כל ההרשמות" },
  { href: "/admin/payments", label: "תשלומים" },
  { href: "/admin/slots", label: "מועדים" },
  { href: "/admin/services", label: "שירותים ומחירים" },
  { href: "/admin/coupons", label: "קופונים" },
  { href: "/admin/punch-card-types", label: "סוגי כרטיסיות" },
  { href: "/admin/punch-cards", label: "כרטיסיות לקוחות" },
  { href: "/admin/subscription-types", label: "סוגי מנויים" },
  { href: "/admin/subscriptions", label: "מנויי לקוחות" },
  { href: "/admin/customers", label: "לקוחות" },
  { href: "/admin/settings", label: "הגדרות" },
];

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  // proxy.ts already gates /admin/* at the edge; this re-check is defense in
  // depth per Next's own guidance not to rely on Proxy as the sole boundary.
  const session = await getSession();
  if (!session.isAdmin) {
    redirect("/admin/login");
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink">ניהול האתר</h1>
        <form action={logout}>
          <button type="submit" className="text-sm font-semibold text-ink-muted underline">
            התנתקות ({session.adminEmail})
          </button>
        </form>
      </header>
      <nav className="flex flex-wrap gap-2">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-ink shadow-sm hover:bg-ceramics-50"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <main className="flex-1">{children}</main>
    </div>
  );
}
