import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatHebrewDate } from "@/lib/time";
import { categoryHref } from "@/lib/catalog";

export default async function SubscriptionConfirmedPage({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { subscription: { include: { subscriptionType: true } } },
  });

  if (!payment || payment.status !== "COMPLETED" || !payment.subscription) notFound();

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center shadow-sm">
      <span className="text-4xl">📅</span>
      <h1 className="text-xl font-bold text-ink">המנוי נרכש בהצלחה!</h1>
      <div className="text-ink-muted">
        <p className="font-semibold text-ink">{payment.subscription.subscriptionType.name}</p>
        <p>{payment.subscription.subscriptionType.sessionsPerWeek}× בשבוע</p>
        <p>בתוקף עד {formatHebrewDate(payment.subscription.endDate)}</p>
      </div>
      <Link
        href={categoryHref[payment.subscription.subscriptionType.category]}
        className="mt-2 text-sm font-semibold text-ceramics-700 underline"
      >
        חזרה לדף הבית
      </Link>
    </div>
  );
}
