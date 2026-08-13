"use server";

import { prisma } from "@/lib/db";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { createAdminResetToken } from "@/lib/auth/passwordReset";
import { getEmailProvider } from "@/lib/email";
import { passwordResetEmail } from "@/lib/email/templates";

export interface ForgotPasswordState {
  error?: string;
  success?: boolean;
}

export async function requestAdminPasswordReset(
  _prevState: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "קלט לא תקין" };
  }

  const admin = await prisma.adminUser.findUnique({ where: { email: parsed.data.email } });
  // Same success response either way — don't leak whether the email exists.
  if (admin) {
    const token = await createAdminResetToken(admin.id);
    const baseUrl = process.env.APP_BASE_URL ?? "http://localhost:3000";
    const resetUrl = new URL(`/admin/reset-password?token=${token}`, baseUrl).toString();
    try {
      const { subject, html } = passwordResetEmail("מנהלת האתר", resetUrl);
      await getEmailProvider().send({ to: admin.email, subject, html });
    } catch (error) {
      console.error("Failed to send admin password reset email:", error);
    }
  }

  return { success: true };
}
