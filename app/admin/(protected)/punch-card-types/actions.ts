"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { punchCardTypeFormSchema, punchCardTypeUpdateFormSchema } from "@/lib/validation/admin";
import { shekelsToAgorot } from "@/lib/money";

export async function createPunchCardType(formData: FormData) {
  await requireAdminSession();
  const parsed = punchCardTypeFormSchema.parse({
    category: formData.get("category"),
    name: formData.get("name"),
    sessionCount: formData.get("sessionCount"),
    priceShekels: formData.get("priceShekels"),
    validityDays: formData.get("validityDays"),
  });

  await prisma.punchCardType.create({
    data: {
      category: parsed.category,
      name: parsed.name,
      sessionCount: parsed.sessionCount,
      priceAgorot: shekelsToAgorot(parsed.priceShekels),
      validityDays: parsed.validityDays,
    },
  });

  revalidatePath("/admin/punch-card-types");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
  revalidatePath("/cocktails");
}

export async function togglePunchCardTypeActive(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));
  const type = await prisma.punchCardType.findUniqueOrThrow({ where: { id } });
  await prisma.punchCardType.update({ where: { id }, data: { active: !type.active } });
  revalidatePath("/admin/punch-card-types");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
  revalidatePath("/cocktails");
}

export async function updatePunchCardType(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));
  const parsed = punchCardTypeUpdateFormSchema.parse({
    name: formData.get("name"),
    sessionCount: formData.get("sessionCount"),
    priceShekels: formData.get("priceShekels"),
    validityDays: formData.get("validityDays"),
  });

  await prisma.punchCardType.update({
    where: { id },
    data: {
      name: parsed.name,
      sessionCount: parsed.sessionCount,
      priceAgorot: shekelsToAgorot(parsed.priceShekels),
      validityDays: parsed.validityDays,
    },
  });

  revalidatePath("/admin/punch-card-types");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
  revalidatePath("/cocktails");
  redirect("/admin/punch-card-types");
}
