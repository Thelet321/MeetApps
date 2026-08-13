"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { getCustomerSession } from "@/lib/auth/customerSession";
import { signupSchema, loginSchema } from "@/lib/validation/auth";
import { getEmailProvider } from "@/lib/email";
import { signupConfirmationEmail } from "@/lib/email/templates";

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
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "קלט לא תקין" };
  }
  const { name, phone, email, password } = parsed.data;

  const existingByEmail = await prisma.customer.findUnique({ where: { email } });
  if (existingByEmail?.passwordHash) {
    return { error: "כתובת האימייל הזו כבר רשומה. נסי להתחבר במקום." };
  }

  const existingByPhone = await prisma.customer.findUnique({ where: { phone } });
  if (existingByPhone?.passwordHash) {
    return { error: "מספר הטלפון הזה כבר משויך לחשבון קיים." };
  }
  if (existingByPhone && existingByEmail && existingByPhone.id !== existingByEmail.id) {
    return { error: "אירעה בעיה בהתאמת הפרטים. נסי שוב או צרי איתנו קשר." };
  }

  // Prefer claiming a phone-matched record — that's how walk-in customers the
  // owner adds from /admin (with a punch card, but no online account yet) end
  // up in the database, and this lets them keep that history once they sign up.
  const existing = existingByPhone ?? existingByEmail;
  const passwordHash = await hashPassword(password);
  const customer = existing
    ? await prisma.customer.update({ where: { id: existing.id }, data: { name, phone, email, passwordHash } })
    : await prisma.customer.create({ data: { name, phone, email, passwordHash } });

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

export async function logoutCustomer() {
  const session = await getCustomerSession();
  session.destroy();
  redirect("/ceramics");
}
