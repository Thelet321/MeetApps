"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatAgorot } from "@/lib/money";
import { categoryZone, withZoneParam } from "@/lib/zones";
import { TermsNotice } from "@/components/TermsNotice";
import type { Category } from "@/app/generated/prisma/client";

interface PunchCardOption {
  id: string;
  typeName: string;
  remainingSessions: number;
  totalSessions: number;
}

const submitButtonTheme: Record<Category, string> = {
  CERAMICS: "btn-multicolor text-ink",
  GEL_POLISH: "btn-multicolor text-ink",
  COCKTAILS: "btn-multicolor text-ink",
};

export function BookingForm({
  slotId,
  category,
  serviceName,
  priceAgorot,
  punchCards,
  showCoupon = false,
}: {
  slotId: string;
  category: Category;
  serviceName: string;
  priceAgorot: number;
  punchCards: PunchCardOption[];
  showCoupon?: boolean;
}) {
  const router = useRouter();
  const [couponCode, setCouponCode] = useState("");
  const [couponState, setCouponState] = useState<
    { status: "idle" } | { status: "checking" } | { status: "valid"; finalAgorot: number } | { status: "invalid"; reason: string }
  >({ status: "idle" });

  const [selectedPunchCardId, setSelectedPunchCardId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkCoupon() {
    if (!couponCode.trim()) return;
    setCouponState({ status: "checking" });
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, category, baseAgorot: priceAgorot }),
    });
    const data = await res.json();
    setCouponState(
      data.valid ? { status: "valid", finalAgorot: data.finalAgorot } : { status: "invalid", reason: data.reason },
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timeSlotId: slotId,
          couponCode: selectedPunchCardId ? undefined : couponCode || undefined,
          punchCardId: selectedPunchCardId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "אירעה שגיאה, נסו שוב");
        setSubmitting(false);
        return;
      }
      const zone = categoryZone[category];
      if (data.status === "CONFIRMED") {
        router.push(withZoneParam(`/booking/${data.bookingId}/confirmed`, zone));
      } else {
        window.location.href = withZoneParam(data.redirectUrl, zone);
      }
    } catch {
      setError("אירעה שגיאה בחיבור לשרת, נסו שוב");
      setSubmitting(false);
    }
  }

  const priceToShow = couponState.status === "valid" ? couponState.finalAgorot : priceAgorot;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 rounded-2xl bg-white p-5 shadow-sm">
      <div className="rounded-xl bg-zinc-50 p-3">
        <p className="text-sm text-ink-muted">נרשמת ל:</p>
        <p className="font-semibold text-ink">{serviceName}</p>
      </div>

      {punchCards.length > 0 && (
        <div className="rounded-xl bg-ceramics-50 p-3">
          <p className="mb-2 text-sm font-medium text-ink">יש לך כרטיסייה פעילה — לשלם איתה?</p>
          <div className="flex flex-col gap-2">
            {punchCards.map((card) => (
              <label key={card.id} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="punchCard"
                  checked={selectedPunchCardId === card.id}
                  onChange={() => setSelectedPunchCardId(card.id)}
                />
                {card.typeName} — נותרו {card.remainingSessions} מתוך {card.totalSessions}
              </label>
            ))}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="punchCard"
                checked={selectedPunchCardId === ""}
                onChange={() => setSelectedPunchCardId("")}
              />
              לא, לשלם רגיל
            </label>
          </div>
        </div>
      )}

      {showCoupon && !selectedPunchCardId && (
        <div>
          <label className="mb-1 block text-sm font-medium text-ink" htmlFor="coupon">
            קוד קופון (לא חובה)
          </label>
          <div className="flex gap-2">
            <input
              id="coupon"
              value={couponCode}
              onChange={(e) => {
                setCouponCode(e.target.value);
                setCouponState({ status: "idle" });
              }}
              className="ltr-field flex-1 rounded-xl border border-zinc-200 p-2.5"
            />
            <button
              type="button"
              onClick={checkCoupon}
              disabled={!couponCode.trim() || couponState.status === "checking"}
              className="rounded-xl bg-zinc-100 px-4 text-sm font-semibold text-ink disabled:opacity-50"
            >
              החלה
            </button>
          </div>
          {couponState.status === "valid" && (
            <p className="mt-1 text-sm text-green-700">הקופון הוחל! מחיר סופי: {formatAgorot(couponState.finalAgorot)}</p>
          )}
          {couponState.status === "invalid" && <p className="mt-1 text-sm text-red-600">{couponState.reason}</p>}
        </div>
      )}

      <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-3">
        <span className="text-sm text-ink-muted">לתשלום</span>
        <span className="text-lg font-bold text-ink">
          {selectedPunchCardId ? "ללא חיוב (כרטיסייה)" : formatAgorot(priceToShow)}
        </span>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className={`rounded-full px-6 py-3 text-center font-semibold transition-colors disabled:opacity-50 ${submitButtonTheme[category]}`}
      >
        {submitting ? "שולח…" : selectedPunchCardId ? "אישור הרשמה" : "המשך לתשלום"}
      </button>
      <TermsNotice category={category} />
    </form>
  );
}
