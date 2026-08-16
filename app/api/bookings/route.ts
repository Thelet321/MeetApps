import { NextResponse } from "next/server";
import { createBookingSchema } from "@/lib/validation/booking";
import { createBookingHold, BookingError } from "@/lib/bookings/holds";
import { getPaymentProvider } from "@/lib/payments";
import { getLoggedInCustomerId } from "@/lib/auth/customerSession";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/errorLog";

export async function POST(request: Request) {
  const customerId = await getLoggedInCustomerId();
  if (!customerId) {
    return NextResponse.json({ error: "יש להתחבר כדי להירשם" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "קלט לא תקין" }, { status: 400 });
  }

  try {
    const result = await createBookingHold({ ...parsed.data, customerId });

    if (result.kind === "confirmed") {
      return NextResponse.json({ status: "CONFIRMED", bookingId: result.bookingId });
    }

    const baseUrl = process.env.APP_BASE_URL ?? new URL(request.url).origin;
    const provider = getPaymentProvider();
    const { redirectUrl, providerTransactionId } = await provider.createPayment({
      paymentId: result.paymentId,
      amountAgorot: result.amountAgorot,
      description: result.description,
      successUrl: new URL(`/booking/${result.bookingId}/confirming`, baseUrl).toString(),
      failUrl: new URL(`/booking/${result.bookingId}/failed`, baseUrl).toString(),
    });

    await prisma.payment.update({
      where: { id: result.paymentId },
      data: { providerTransactionId },
    });

    return NextResponse.json({
      status: "PENDING_PAYMENT",
      bookingId: result.bookingId,
      redirectUrl,
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    await logError("POST /api/bookings", error, { customerId, body: parsed.data });
    return NextResponse.json({ error: "שגיאה בעת יצירת ההרשמה, נסו שוב" }, { status: 500 });
  }
}
