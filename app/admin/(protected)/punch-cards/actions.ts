"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth/session";
import { issuePunchCardFormSchema } from "@/lib/validation/admin";
import { getPaymentProvider } from "@/lib/payments";

/**
 * Manually issues a punch card outside the online payment flow — e.g. the
 * owner sold it in person for cash. Records a CASH Payment row for the
 * audit trail, matching how bookings/webhooks always leave a Payment
 * record behind.
 */
export async function issuePunchCard(formData: FormData) {
  await requireAdminSession();
  const parsed = issuePunchCardFormSchema.parse({
    punchCardTypeId: formData.get("punchCardTypeId"),
    customerName: formData.get("customerName"),
    customerPhone: formData.get("customerPhone"),
  });

  const punchCardType = await prisma.punchCardType.findUniqueOrThrow({ where: { id: parsed.punchCardTypeId } });

  const customer = await prisma.customer.upsert({
    where: { phone: parsed.customerPhone },
    update: { name: parsed.customerName },
    create: { name: parsed.customerName, phone: parsed.customerPhone },
  });

  const punchCard = await prisma.punchCard.create({
    data: {
      customerId: customer.id,
      punchCardTypeId: punchCardType.id,
      totalSessions: punchCardType.sessionCount,
      remainingSessions: punchCardType.sessionCount,
    },
  });

  await prisma.payment.create({
    data: {
      provider: getPaymentProvider().name,
      amountAgorot: punchCardType.priceAgorot,
      method: "CASH",
      status: "COMPLETED",
      punchCardId: punchCard.id,
    },
  });

  revalidatePath("/admin/punch-cards");
}
