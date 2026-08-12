import { getCustomerSession } from "@/lib/auth/customerSession";
import { logoutCustomer } from "@/app/(site)/login/actions";
import { LoginLink } from "@/components/LoginLink";

export async function AccountControl() {
  const session = await getCustomerSession();

  if (session.isCustomer && session.customerName) {
    const firstName = session.customerName.trim().split(" ")[0];
    return (
      <div className="flex items-center gap-2">
        <span className="hidden text-xs text-ink-muted sm:inline">שלום, {firstName}</span>
        <form action={logoutCustomer}>
          <button
            type="submit"
            className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-sm"
          >
            התנתקות
          </button>
        </form>
      </div>
    );
  }

  return <LoginLink />;
}
