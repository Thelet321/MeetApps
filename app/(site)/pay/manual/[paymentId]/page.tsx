import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatAgorot } from "@/lib/money";
import { formatHebrewDate, formatHebrewTime } from "@/lib/time";
import { categoryZone, withZoneParam } from "@/lib/zones";
import type { Category } from "@/app/generated/prisma/client";

export default async function ManualPaymentPage({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      booking: { include: { service: true, timeSlot: true } },
    },
  });
  if (!payment) notFound();

  let description: string;
  let when: string | null = null;
  let category: Category | null;
  if (payment.booking) {
    description = payment.booking.service.name;
    const { startAt, endAt } = payment.booking.timeSlot;
    when = `${formatHebrewDate(startAt)} · ${formatHebrewTime(startAt)}–${formatHebrewTime(endAt)}`;
    category = payment.booking.timeSlot.category;
  } else if (payment.intentCustomerId) {
    const punchCardType = payment.intentPunchCardTypeId
      ? await prisma.punchCardType.findUnique({ where: { id: payment.intentPunchCardTypeId } })
      : null;
    const subscriptionType = payment.intentSubscriptionTypeId
      ? await prisma.subscriptionType.findUnique({ where: { id: payment.intentSubscriptionTypeId } })
      : null;
    description = punchCardType?.name ?? subscriptionType?.name ?? "רכישה";
    category = punchCardType?.category ?? subscriptionType?.category ?? null;
  } else {
    notFound();
  }
  const myBookingsHref = withZoneParam("/my-bookings", category ? categoryZone[category] : null);

  const bitPhone = process.env.MANUAL_PAYMENT_PHONE ?? "";
  // Israeli local format (05x…) -> international digits for a wa.me link.
  const whatsappHref = /^0\d{8,9}$/.test(bitPhone) ? `https://wa.me/972${bitPhone.slice(1)}` : null;

  return (
    <div className="flex flex-col items-center gap-5 rounded-2xl bg-white p-6 text-center shadow-sm">
      <span className="text-4xl">📱</span>
      <h1 className="text-lg font-bold text-ink">ההרשמה נקלטה!</h1>
      <div className="text-ink-muted">
        <p className="font-semibold text-ink">{description}</p>
        {when && <p>{when}</p>}
      </div>
      <p className="text-2xl font-bold text-ink">{formatAgorot(payment.amountAgorot)}</p>

      <div className="w-full rounded-xl bg-ceramics-50 p-4 text-right">
        <p className="mb-2 font-semibold text-ink">להשלמת ההרשמה:</p>
        <ol className="flex list-decimal flex-col gap-2 pr-5 text-sm text-ink">
          <li>
            העבירי {formatAgorot(payment.amountAgorot)} בביט למספר{" "}
            <span className="ltr-field font-bold">{bitPhone}</span>
          </li>
          <li>
            שלחי בוואטסאפ לאותו מספר צילום מסך של ההעברה, וציני את שמך המלא
            {whatsappHref && (
              <>
                {" "}
                (<a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="underline">
                  פתיחת וואטסאפ
                </a>
                )
              </>
            )}
          </li>
        </ol>
        <p className="mt-3 text-xs text-ink-muted">
          ההרשמה תאושר סופית לאחר שהתשלום יתקבל וייבדק. אפשר לעקוב אחרי הסטטוס ב&quot;ההרשמות שלי&quot;.
        </p>
      </div>

      <Link href={myBookingsHref} className="btn-multicolor rounded-full px-6 py-3 font-semibold text-ink">
        ההרשמות שלי
      </Link>
    </div>
  );
}
