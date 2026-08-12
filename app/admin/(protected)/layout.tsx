import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { logout } from "@/lib/auth/actions";
import { AdminNavDrawer } from "@/components/AdminNavDrawer";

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
        <div className="flex items-center gap-3">
          <AdminNavDrawer />
          <h1 className="text-lg font-bold text-ink">ניהול האתר</h1>
        </div>
        <form action={logout}>
          <button type="submit" className="text-sm font-semibold text-ink-muted underline">
            התנתקות ({session.adminEmail})
          </button>
        </form>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
