"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { z } from "zod";

const updateNameSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2),
});

export async function updateCustomerName(formData: FormData) {
  await requireAdminSession();
  const parsed = updateNameSchema.parse({
    id: formData.get("id"),
    name: formData.get("name"),
  });

  await prisma.customer.update({ where: { id: parsed.id }, data: { name: parsed.name } });

  revalidatePath("/admin/customers");
}
