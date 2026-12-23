"use client";

import { useState } from "react";
import { formatAgorot } from "@/lib/money";
import { categoryZone, withZoneParam } from "@/lib/zones";
import { TermsNotice } from "@/components/TermsNotice";
import type { Category } from "@/app/generated/prisma/client";

interface SubscriptionTypeOption {
  id: string;
  name: string;
  sessionsPerWeek: number;
  durationDays: number;
  priceAgorot: number;
}

const submitButtonTheme: Record<Category, string> = {
  CERAMICS: "btn-multicolor text-ink",
  GEL_POLISH: "btn-multicolor text-ink",
  COCKTAILS: "btn-multicolor text-ink",
};

export function SubscriptionPurchaseForm({
  category,
  subscriptionTypes,
  initialTypeId,
  showCoupon = false,
}: {
  category: Category;
  subscriptionTypes: SubscriptionTypeOption[];
  initialTypeId?: string;
  showCoupon?: boolean;
}) {
  const [subscriptionTypeId, setSubscriptionTypeId] = useState(initialTypeId ?? subscriptionTypes[0]?.id ?? "");
  const [couponCode, setCouponCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = subscriptionTypes.find((t) => t.id === subscriptionTypeId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionTypeId, couponCode: couponCode || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "אירעה שגיאה, נסו שוב");
        setSubmitting(false);
        return;
      }
      window.location.href = withZoneParam(data.redirectUrl, categoryZone[category]);
    } catch {
      setError("אירעה שגיאה בחיבור לשרת, נסו שוב");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 rounded-2xl bg-white p-5 shadow-sm">
      <div>
        <label className="mb-1 block text-sm font-medium text-ink" htmlFor="subscriptionType">
          בחירת מנוי
        </label>
        <select
          id="subscriptionType"
          value={subscriptionTypeId}
          onChange={(e) => setSubscriptionTypeId(e.target.value)}
          className="w-full rounded-xl border border-zinc-200 p-2.5"
        >
          {subscriptionTypes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} — {formatAgorot(t.priceAgorot)}
            </option>
          ))}
        </select>
        {selected && (
          <p className="mt-1 text-xs text-ink-muted">
            {selected.sessionsPerWeek}× בשבוע · בתוקף {selected.durationDays} ימים
          </p>
        )}
      </div>

      {showCoupon && (
        <div>
          <label className="mb-1 block text-sm font-medium text-ink" htmlFor="coupon">
            קוד קופון (לא חובה)
          </label>
          <input
            id="coupon"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
          />
        </div>
      )}

      <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-3">
        <span className="text-sm text-ink-muted">לתשלום</span>
        <span className="text-lg font-bold text-ink">{selected ? formatAgorot(selected.priceAgorot) : "—"}</span>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting || !subscriptionTypeId}
        className={`rounded-full px-6 py-3 text-center font-semibold transition-colors disabled:opacity-50 ${submitButtonTheme[category]}`}
      >
        {submitting ? "שולח…" : "המשך לתשלום"}
      </button>
      <TermsNotice category={category} />
    </form>
  );
}
