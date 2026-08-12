import { CategoryPage } from "@/components/CategoryPage";

// Prices and open slots are admin-controlled and must reflect changes
// immediately — without this, Next would prerender this page once at build
// time and serve a stale snapshot to every visitor.
export const dynamic = "force-dynamic";

export default async function CeramicsPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const { week } = await searchParams;
  return <CategoryPage category="CERAMICS" weekParam={week} />;
}
