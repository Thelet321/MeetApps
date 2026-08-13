import Link from "next/link";
import { NavDrawer } from "@/components/NavDrawer";
import { AccountControl } from "@/components/AccountControl";
import { getLoggedInCustomerId } from "@/lib/auth/customerSession";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const customerId = await getLoggedInCustomerId();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 grid grid-cols-3 items-center gap-2 bg-white px-4 py-3 shadow-sm">
        <div className="justify-self-start">
          <NavDrawer isLoggedIn={Boolean(customerId)} />
        </div>
        <Link href="/ceramics" className="justify-self-center text-xl font-bold text-ink">
          MeetApps
        </Link>
        <div className="justify-self-end">
          <AccountControl />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">{children}</main>
      <footer className="px-4 pb-8 text-center text-xs text-ink-muted">
        <span className="ltr-field inline-block rounded-lg bg-white/90 px-3 py-1">
          שאלות? נשמח שתפני/תפנה אלינו ישירות — 0542325818
        </span>
      </footer>
    </div>
  );
}
