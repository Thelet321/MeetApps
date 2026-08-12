import { cookies } from "next/headers";
import { getIronSession, type IronSession } from "iron-session";

export interface CustomerSessionData {
  isCustomer?: boolean;
  customerId?: string;
  customerName?: string;
}

const sessionPassword = process.env.SESSION_SECRET;

if (!sessionPassword || sessionPassword.length < 32) {
  throw new Error(
    "SESSION_SECRET must be set in .env to a random string of at least 32 characters.",
  );
}

// A separate cookie from the admin session (lib/auth/session.ts) — a
// customer and the business owner can be logged in on the same browser
// (e.g. the owner testing the site) without one login clobbering the other.
export const customerSessionOptions = {
  password: sessionPassword,
  cookieName: "ceramic_nails_customer_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax" as const,
    maxAge: 60 * 60 * 24 * 30, // 30 days — customers shouldn't have to re-login often
  },
};

export async function getCustomerSession(): Promise<IronSession<CustomerSessionData>> {
  const cookieStore = await cookies();
  return getIronSession<CustomerSessionData>(cookieStore, customerSessionOptions);
}

/** Returns the logged-in customer's id, or null. Never trust a client-submitted customerId instead of this. */
export async function getLoggedInCustomerId(): Promise<string | null> {
  const session = await getCustomerSession();
  return session.isCustomer && session.customerId ? session.customerId : null;
}
