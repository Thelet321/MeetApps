import Link from "next/link";
import { prisma } from "@/lib/db";
import { categoryHref } from "@/lib/catalog";

export default async function SubscriptionFailedPage({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { subscription: { include: { subscriptionType: true } } },
  });
  let subscriptionType = payment?.subscription?.subscriptionType ?? null;
  if (!subscriptionType && payment?.intentSubscriptionTypeId) {
    subscriptionType = await prisma.subscriptionType.findUnique({ where: { id: payment.intentSubscriptionTypeId } });
  }
  const backHref = subscriptionType ? categoryHref[subscriptionType.category] : "/ceramics";

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center shadow-sm">
      <span className="text-4xl">😕</span>
      <h1 className="text-xl font-bold text-ink">התשלום לא הושלם</h1>
      <p className="text-ink-muted">אפשר לנסות שוב בכל עת.</p>
      <Link href={backHref} className="mt-2 rounded-full bg-zinc-100 px-6 py-2 text-sm font-semibold text-ink">
        חזרה לדף הבית
      </Link>
    </div>
  );
}
