import { PaymentStatusPoller } from "@/components/PaymentStatusPoller";

export default async function BookingConfirmingPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  return (
    <div className="py-10">
      <PaymentStatusPoller
        checkUrl={`/api/bookings/${bookingId}`}
        confirmedHref={`/booking/${bookingId}/confirmed`}
        failedHref={`/booking/${bookingId}/failed`}
        pendingMessage="מאמתים את התשלום…"
      />
    </div>
  );
}
