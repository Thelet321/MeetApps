import { getCustomerSession } from "@/lib/auth/customerSession";
import { LoginLink } from "@/components/LoginLink";
import { LogoutButton } from "@/components/LogoutButton";

export async function AccountControl() {
  const session = await getCustomerSession();

  if (session.isCustomer && session.customerName) {
    const firstName = session.customerName.trim().split(" ")[0];
    return (
      <div className="flex items-center gap-2">
        <span className="hidden text-xs text-ink-muted sm:inline">שלום, {firstName}</span>
        <LogoutButton />
      </div>
    );
  }

  return <LoginLink />;
}
