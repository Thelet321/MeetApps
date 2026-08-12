"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { serviceFormSchema } from "@/lib/validation/admin";
import { shekelsToAgorot } from "@/lib/money";

export async function createService(formData: FormData) {
  await requireAdminSession();
  const parsed = serviceFormSchema.parse({
    category: formData.get("category"),
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    priceShekels: formData.get("priceShekels"),
    durationMinutes: formData.get("durationMinutes"),
  });

  await prisma.service.create({
    data: {
      category: parsed.category,
      name: parsed.name,
      description: parsed.description,
      priceAgorot: shekelsToAgorot(parsed.priceShekels),
      durationMinutes: parsed.durationMinutes,
    },
  });

  revalidatePath("/admin/services");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
}

export async function toggleServiceActive(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));
  const service = await prisma.service.findUniqueOrThrow({ where: { id } });
  await prisma.service.update({ where: { id }, data: { active: !service.active } });

  revalidatePath("/admin/services");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
}
