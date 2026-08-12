import { MockCheckout } from "@/components/MockCheckout";

export default async function MockPayPage({
  params,
  searchParams,
}: {
  params: Promise<{ paymentId: string }>;
  searchParams: Promise<{ amount?: string; description?: string; successUrl?: string; failUrl?: string }>;
}) {
  const { paymentId } = await params;
  const sp = await searchParams;

  return (
    <div className="py-10">
      <MockCheckout
        paymentId={paymentId}
        amountAgorot={Number(sp.amount ?? 0)}
        description={sp.description ?? ""}
        successUrl={sp.successUrl ?? "/"}
        failUrl={sp.failUrl ?? "/"}
      />
    </div>
  );
}
