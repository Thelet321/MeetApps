"use server";

import { requireAdminSession } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/db";

export interface ChangePasswordState {
  error?: string;
  success?: boolean;
}

export async function changeAdminPassword(
  _prevState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const session = await requireAdminSession();

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (newPassword.length < 8) {
    return { error: "הסיסמה החדשה חייבת להכיל לפחות 8 תווים" };
  }
  if (newPassword !== confirmPassword) {
    return { error: "הסיסמאות החדשות אינן תואמות" };
  }

  const admin = await prisma.adminUser.findUniqueOrThrow({ where: { id: session.adminId } });
  const isCurrentValid = await verifyPassword(currentPassword, admin.passwordHash);
  if (!isCurrentValid) {
    return { error: "הסיסמה הנוכחית שגויה" };
  }

  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash: await hashPassword(newPassword) },
  });

  return { success: true };
}
