"use server";

import { prisma } from "@/lib/db";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { createCustomerResetToken } from "@/lib/auth/passwordReset";
import { getEmailProvider } from "@/lib/email";
import { passwordResetEmail } from "@/lib/email/templates";

export interface ForgotPasswordState {
  error?: string;
  success?: boolean;
}

export async function requestPasswordReset(
  _prevState: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "קלט לא תקין" };
  }

  const customer = await prisma.customer.findUnique({ where: { email: parsed.data.email } });
  // Always return the same success response below regardless of whether the
  // email matched a real account — otherwise this form could be used to
  // check which emails have accounts on the site.
  if (customer?.passwordHash && customer.email) {
    const token = await createCustomerResetToken(customer.id);
    const baseUrl = process.env.APP_BASE_URL ?? "http://localhost:3000";
    const resetUrl = new URL(`/reset-password?token=${token}`, baseUrl).toString();
    try {
      const { subject, html } = passwordResetEmail(customer.name, resetUrl);
      await getEmailProvider().send({ to: customer.email, subject, html });
    } catch (error) {
      console.error("Failed to send password reset email:", error);
    }
  }

  return { success: true };
}
