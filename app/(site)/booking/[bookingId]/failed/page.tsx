import Link from "next/link";
import { prisma } from "@/lib/db";
import type { Category } from "@/app/generated/prisma/client";

const categoryHref: Record<Category, string> = {
  CERAMICS: "/ceramics",
  GEL_POLISH: "/gel-polish",
  COCKTAILS: "/cocktails",
};

export default async function BookingFailedPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { timeSlot: { select: { category: true } } },
  });
  const backHref = booking ? categoryHref[booking.timeSlot.category] : "/ceramics";

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center shadow-sm">
      <span className="text-4xl">😕</span>
      <h1 className="text-xl font-bold text-ink">התשלום לא הושלם</h1>
      <p className="text-ink-muted">המקום שוחרר ואפשר לנסות שוב.</p>
      <Link href={backHref} className="mt-2 rounded-full bg-zinc-100 px-6 py-2 text-sm font-semibold text-ink">
        חזרה למועדים
      </Link>
    </div>
  );
}
