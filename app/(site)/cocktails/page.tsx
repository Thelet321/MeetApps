import { CategoryPage } from "@/components/CategoryPage";

export const dynamic = "force-dynamic";

export default async function CocktailsPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const { week } = await searchParams;
  return <CategoryPage category="COCKTAILS" weekParam={week} />;
}
