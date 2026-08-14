"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { serviceFormSchema, serviceUpdateFormSchema } from "@/lib/validation/admin";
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
  revalidatePath("/cocktails");
}

export async function toggleServiceActive(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));
  const service = await prisma.service.findUniqueOrThrow({ where: { id } });
  await prisma.service.update({ where: { id }, data: { active: !service.active } });

  revalidatePath("/admin/services");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
  revalidatePath("/cocktails");
}

export async function updateService(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));
  const parsed = serviceUpdateFormSchema.parse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    priceShekels: formData.get("priceShekels"),
    durationMinutes: formData.get("durationMinutes"),
  });

  await prisma.service.update({
    where: { id },
    data: {
      name: parsed.name,
      description: parsed.description,
      priceAgorot: shekelsToAgorot(parsed.priceShekels),
      durationMinutes: parsed.durationMinutes,
    },
  });

  revalidatePath("/admin/services");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
  revalidatePath("/cocktails");
  redirect("/admin/services");
}

/**
 * Only hard-deletes when nothing references this service — a booking or
 * slot pointing at a deleted service would lose its price/name history (or
 * break entirely, since both relations are required, not nullable). When
 * that's the case, this throws instead so the admin error boundary shows a
 * clear message pointing at the existing active/inactive toggle instead.
 */
export async function deleteService(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id"));

  const [bookingCount, slotCount] = await Promise.all([
    prisma.booking.count({ where: { serviceId: id } }),
    prisma.timeSlot.count({ where: { serviceId: id } }),
  ]);
  if (bookingCount > 0 || slotCount > 0) {
    throw new Error(
      "לא ניתן למחוק שירות שיש לו הרשמות או מועדים קיימים. אפשר להשבית אותו במקום כדי שלא יוצג ללקוחות חדשים (כפתור 'פעיל/מושבת' ברשימת השירותים).",
    );
  }

  await prisma.service.delete({ where: { id } });

  revalidatePath("/admin/services");
  revalidatePath("/ceramics");
  revalidatePath("/gel-polish");
  revalidatePath("/cocktails");
  redirect("/admin/services");
}
