import { notFound, redirect } from "next/navigation";
import { getPunchCardTypes, hasActiveCoupons } from "@/lib/catalog";
import { getLoggedInCustomerId } from "@/lib/auth/customerSession";
import { PunchCardPurchaseForm } from "@/components/PunchCardPurchaseForm";
import type { Category } from "@/app/generated/prisma/client";

const slugToCategory: Record<string, Category> = {
  ceramics: "CERAMICS",
  "gel-polish": "GEL_POLISH",
  cocktails: "COCKTAILS",
};

export default async function PunchCardCategoryPage({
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
    redirect(`/login?redirect=${encodeURIComponent(`/punch-cards/${categorySlug}${type ? `?type=${type}` : ""}`)}`);
  }

  const punchCardTypes = await getPunchCardTypes(category);
  if (punchCardTypes.length === 0) notFound();

  return (
    <div className="py-4">
      <h1 className="mb-4 text-lg font-bold text-ink">רכישת כרטיסייה</h1>
      <PunchCardPurchaseForm
        category={category}
        punchCardTypes={punchCardTypes}
        initialTypeId={type}
        showCoupon={await hasActiveCoupons()}
      />
    </div>
  );
}
