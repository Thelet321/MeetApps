"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { subscriptionTypeFormSchema, subscriptionTypeUpdateFormSchema } from "@/lib/validation/admin";
import { shekelsToAgorot } from "@/lib/money";

export async function createSubscriptionType(formData: FormData) {
  await requireAdminSession();
  const parsed = subscriptionTypeFormSchema.parse({
    category: formData.get("category"),
    name: formData.get("name"),
    sessionsPerWeek: formData.get("sessionsPerWeek"),
    durationDays: formData.get("durationDays"),
    priceShekels: formData.get("priceShekels"),
  });

  await prisma.subscriptionType.create({
    data: {
      category: parsed.category,
      name: parsed.name,
      sessionsPerWeek: parsed.sessionsPerWeek,
      durationDays: parsed.durationDays,
      priceAgorot: shekelsToAgorot(parsed.priceShekels),
    },
  });

  revalidatePath("/admin/subscription-types");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
  revalidatePath("/cocktails");
}

export async function toggleSubscriptionTypeActive(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));
  const type = await prisma.subscriptionType.findUniqueOrThrow({ where: { id } });
  await prisma.subscriptionType.update({ where: { id }, data: { active: !type.active } });
  revalidatePath("/admin/subscription-types");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
  revalidatePath("/cocktails");
}

export async function updateSubscriptionType(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));
  const parsed = subscriptionTypeUpdateFormSchema.parse({
    name: formData.get("name"),
    sessionsPerWeek: formData.get("sessionsPerWeek"),
    durationDays: formData.get("durationDays"),
    priceShekels: formData.get("priceShekels"),
  });

  await prisma.subscriptionType.update({
    where: { id },
    data: {
      name: parsed.name,
      sessionsPerWeek: parsed.sessionsPerWeek,
      durationDays: parsed.durationDays,
      priceAgorot: shekelsToAgorot(parsed.priceShekels),
    },
  });

  revalidatePath("/admin/subscription-types");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
  revalidatePath("/cocktails");
  redirect("/admin/subscription-types");
}
