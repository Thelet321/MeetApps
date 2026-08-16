import { NextResponse } from "next/server";
import { z } from "zod";
import { createSubscriptionPurchaseIntent } from "@/lib/bookings/subscriptions";
import { BookingError } from "@/lib/bookings/holds";
import { getPaymentProvider } from "@/lib/payments";
import { getLoggedInCustomerId } from "@/lib/auth/customerSession";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/errorLog";

const schema = z.object({
  subscriptionTypeId: z.string().min(1),
  couponCode: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const customerId = await getLoggedInCustomerId();
  if (!customerId) {
    return NextResponse.json({ error: "יש להתחבר כדי לרכוש מנוי" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "קלט לא תקין" }, { status: 400 });
  }

  try {
    const intent = await createSubscriptionPurchaseIntent({ ...parsed.data, customerId });

    const baseUrl = process.env.APP_BASE_URL ?? new URL(request.url).origin;
    const provider = getPaymentProvider();
    const { redirectUrl, providerTransactionId } = await provider.createPayment({
      paymentId: intent.paymentId,
      amountAgorot: intent.amountAgorot,
      description: intent.description,
      successUrl: new URL(`/subscriptions/payment/${intent.paymentId}/confirming`, baseUrl).toString(),
      failUrl: new URL(`/subscriptions/payment/${intent.paymentId}/failed`, baseUrl).toString(),
    });

    await prisma.payment.update({ where: { id: intent.paymentId }, data: { providerTransactionId } });

    return NextResponse.json({ redirectUrl });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    await logError("POST /api/subscriptions", error, { customerId, body: parsed.data });
    return NextResponse.json({ error: "שגיאה בעת רכישת המנוי, נסו שוב" }, { status: 500 });
  }
}
