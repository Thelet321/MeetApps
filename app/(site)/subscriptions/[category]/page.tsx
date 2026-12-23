import { notFound, redirect } from "next/navigation";
import { getSubscriptionTypes, hasActiveCoupons } from "@/lib/catalog";
import { getLoggedInCustomerId } from "@/lib/auth/customerSession";
import { SubscriptionPurchaseForm } from "@/components/SubscriptionPurchaseForm";
import type { Category } from "@/app/generated/prisma/client";

const slugToCategory: Record<string, Category> = {
  ceramics: "CERAMICS",
  "gel-polish": "GEL_POLISH",
  cocktails: "COCKTAILS",
};

export default async function SubscriptionCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ type?: string }>;
}) {
  const { category: categorySlug } = await params;
  const { type } = await searchParams;
  const category = slugToCategory[categorySlug];
  if (!category) notFound();

  const customerId = await getLoggedInCustomerId();
  if (!customerId) {
    redirect(`/login?redirect=${encodeURIComponent(`/subscriptions/${categorySlug}${type ? `?type=${type}` : ""}`)}`);
  }

  const subscriptionTypes = await getSubscriptionTypes(category);
  if (subscriptionTypes.length === 0) notFound();

  return (
    <div className="py-4">
      <h1 className="mb-4 text-lg font-bold text-ink">רכישת מנוי</h1>
      <SubscriptionPurchaseForm
        category={category}
        subscriptionTypes={subscriptionTypes}
        initialTypeId={type}
        showCoupon={await hasActiveCoupons()}
      />
    </div>
  );
}
