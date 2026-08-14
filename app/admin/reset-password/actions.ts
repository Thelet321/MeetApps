"use server";

import { prisma } from "@/lib/db";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { consumeResetToken } from "@/lib/auth/passwordReset";
import { hashPassword } from "@/lib/auth/password";

export interface ResetPasswordState {
  error?: string;
  success?: boolean;
}

export async function submitAdminPasswordReset(
  _prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "קלט לא תקין" };
  }

  const consumed = await consumeResetToken(parsed.data.token, "admin");
  if (!consumed?.adminUserId) {
    return { error: "הקישור פג תוקף או שכבר נעשה בו שימוש. אפשר לבקש קישור חדש." };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await prisma.adminUser.update({ where: { id: consumed.adminUserId }, data: { passwordHash } });

  return { success: true };
}
