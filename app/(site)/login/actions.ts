"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { getCustomerSession } from "@/lib/auth/customerSession";
import { signupSchema, loginSchema } from "@/lib/validation/auth";
import { getEmailProvider } from "@/lib/email";
import { signupConfirmationEmail } from "@/lib/email/templates";
import { parseZone, zoneHomeHref } from "@/lib/zones";

export interface AuthFormState {
  error?: string;
}

function safeRedirectTarget(formData: FormData): string {
  const target = String(formData.get("redirect") || "");
  // Only allow same-site relative paths — never redirect off-site based on user input.
  return target.startsWith("/") && !target.startsWith("//") ? target : "/ceramics";
}

export async function signup(_prevState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    acceptTerms: formData.get("acceptTerms"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "קלט לא תקין" };
  }
  const { name, phone, email, password } = parsed.data;

  // Deliberately does NOT auto-claim/merge into an existing phone-matched
  // record (e.g. a walk-in customer the owner added from /admin) — that used
  // to be allowed so returning customers could keep their punch-card
  // history, but it meant anyone who merely knew someone else's phone
  // number could take over their account. Now any match — with or without a
  // password already set — blocks the signup outright; a legitimate owner
  // of that phone/email who can't log in is pointed at contacting the
  // business directly, where the owner can verify identity herself.
  const existingByEmail = await prisma.customer.findUnique({ where: { email } });
  if (existingByEmail) {
    return {
      error: "כתובת האימייל הזו כבר רשומה במערכת. אם זו כתובת האימייל שלך ואת לא מצליחה להתחבר, נשמח שתפני אלינו ישירות — 0542325818.",
    };
  }

  const existingByPhone = await prisma.customer.findUnique({ where: { phone } });
  if (existingByPhone) {
    return {
      error: "מספר הטלפון הזה כבר רשום במערכת. אם זה מספר הטלפון שלך ואת לא מצליחה להתחבר, נשמח שתפני אלינו ישירות — 0542325818.",
    };
  }

  const passwordHash = await hashPassword(password);
  const customer = await prisma.customer.create({ data: { name, phone, email, passwordHash } });

  const session = await getCustomerSession();
  session.isCustomer = true;
  session.customerId = customer.id;
  session.customerName = customer.name;
  await session.save();

  try {
    const { subject, html } = signupConfirmationEmail(customer.name);
    await getEmailProvider().send({ to: customer.email!, subject, html });
  } catch (error) {
    // Don't block the signup itself on an email provider hiccup.
    console.error("Failed to send signup confirmation email:", error);
  }

  redirect(safeRedirectTarget(formData));
}

export async function login(_prevState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "קלט לא תקין" };
  }

  const customer = await prisma.customer.findUnique({ where: { email: parsed.data.email } });
  // Always run bcrypt.compare, even when no account/password matches —
  // otherwise a nonexistent email returns instantly while a real one takes
  // bcrypt's ~100-300ms, letting an attacker enumerate valid emails from timing.
  const isValid = await verifyPassword(parsed.data.password, customer?.passwordHash);
  if (!customer || !isValid) {
    return { error: "אימייל או סיסמה שגויים" };
  }

  const session = await getCustomerSession();
  session.isCustomer = true;
  session.customerId = customer.id;
  session.customerName = customer.name;
  await session.save();

  redirect(safeRedirectTarget(formData));
}

export async function logoutCustomer(formData: FormData) {
  const session = await getCustomerSession();
  session.destroy();
  // Land back in whichever "world" the customer was browsing — logging out
  // from /gel-polish shouldn't bounce them into the ceramics/cocktails side.
  const zone = parseZone(String(formData.get("from") || ""));
  redirect(zone ? zoneHomeHref[zone] : "/ceramics");
}
