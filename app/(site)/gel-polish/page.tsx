import { CategoryPage } from "@/components/CategoryPage";

export const dynamic = "force-dynamic";

export default async function GelPolishPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const { week } = await searchParams;
  return <CategoryPage category="GEL_POLISH" weekParam={week} />;
}
