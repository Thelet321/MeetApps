import { PaymentStatusPoller } from "@/components/PaymentStatusPoller";

export default async function SubscriptionConfirmingPage({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;
  return (
    <div className="py-10">
      <PaymentStatusPoller
        checkUrl={`/api/payments/${paymentId}`}
        confirmedHref={`/subscriptions/payment/${paymentId}/confirmed`}
        failedHref={`/subscriptions/payment/${paymentId}/failed`}
        pendingMessage="מאמתים את התשלום…"
      />
    </div>
  );
}
