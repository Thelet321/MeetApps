import { MockCheckout } from "@/components/MockCheckout";

// Only allow same-site relative paths — never redirect off-site based on a
// query param, which anyone can craft into a link to this page (it needs no
// auth) and use to bounce a visitor through our real domain to a phishing site.
function safeRedirectTarget(target: string | undefined): string {
  return target && target.startsWith("/") && !target.startsWith("//") ? target : "/";
}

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
        successUrl={safeRedirectTarget(sp.successUrl)}
        failUrl={safeRedirectTarget(sp.failUrl)}
      />
    </div>
  );
}
