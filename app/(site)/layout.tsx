import Link from "next/link";
import { NavDrawer } from "@/components/NavDrawer";
import { AccountControl } from "@/components/AccountControl";
import { getLoggedInCustomerId } from "@/lib/auth/customerSession";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const customerId = await getLoggedInCustomerId();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 flex items-center justify-between bg-white px-4 py-3 shadow-sm">
        <NavDrawer isLoggedIn={Boolean(customerId)} />
        <Link href="/ceramics" className="text-lg font-bold text-ink">
          MeetApps
        </Link>
        <AccountControl />
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">{children}</main>
      <footer className="px-4 pb-8 text-center text-xs text-ink-muted">
        שאלות? נשמח שתפני/תפנה אלינו ישירות.
      </footer>
    </div>
  );
}
