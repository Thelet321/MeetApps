"use server";

import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { getSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export interface LoginState {
  error?: string;
}

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const admin = await prisma.adminUser.findUnique({ where: { email } });
  const isValid = admin ? await verifyPassword(password, admin.passwordHash) : false;

  if (!admin || !isValid) {
    return { error: "אימייל או סיסמה שגויים" };
  }

  const session = await getSession();
  session.isAdmin = true;
  session.adminId = admin.id;
  session.adminEmail = admin.email;
  await session.save();

  redirect("/admin");
}
