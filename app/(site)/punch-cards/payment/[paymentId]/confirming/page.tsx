import { PaymentStatusPoller } from "@/components/PaymentStatusPoller";

export default async function PunchCardConfirmingPage({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;
  return (
    <div className="py-10">
      <PaymentStatusPoller
        checkUrl={`/api/payments/${paymentId}`}
        confirmedHref={`/punch-cards/payment/${paymentId}/confirmed`}
        failedHref={`/punch-cards/payment/${paymentId}/failed`}
        pendingMessage="מאמתים את התשלום…"
      />
    </div>
  );
}
