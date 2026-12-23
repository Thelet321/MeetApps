"use client";

import { useState } from "react";
import { formatAgorot } from "@/lib/money";
import { categoryZone, withZoneParam } from "@/lib/zones";
import { TermsNotice } from "@/components/TermsNotice";
import type { Category } from "@/app/generated/prisma/client";

interface PunchCardTypeOption {
  id: string;
  name: string;
  sessionCount: number;
  priceAgorot: number;
}

const submitButtonTheme: Record<Category, string> = {
  CERAMICS: "btn-multicolor text-ink",
  GEL_POLISH: "btn-multicolor text-ink",
  COCKTAILS: "btn-multicolor text-ink",
};

export function PunchCardPurchaseForm({
  category,
  punchCardTypes,
  initialTypeId,
  showCoupon = false,
}: {
  category: Category;
  punchCardTypes: PunchCardTypeOption[];
  initialTypeId?: string;
  showCoupon?: boolean;
}) {
  const [punchCardTypeId, setPunchCardTypeId] = useState(initialTypeId ?? punchCardTypes[0]?.id ?? "");
  const [couponCode, setCouponCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = punchCardTypes.find((t) => t.id === punchCardTypeId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/punch-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ punchCardTypeId, couponCode: couponCode || undefined }),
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
        <label className="mb-1 block text-sm font-medium text-ink" htmlFor="punchCardType">
          בחירת כרטיסייה
        </label>
        <select
          id="punchCardType"
          value={punchCardTypeId}
          onChange={(e) => setPunchCardTypeId(e.target.value)}
          className="w-full rounded-xl border border-zinc-200 p-2.5"
        >
          {punchCardTypes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} — {formatAgorot(t.priceAgorot)}
            </option>
          ))}
        </select>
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
        disabled={submitting || !punchCardTypeId}
        className={`rounded-full px-6 py-3 text-center font-semibold transition-colors disabled:opacity-50 ${submitButtonTheme[category]}`}
      >
        {submitting ? "שולח…" : "המשך לתשלום"}
      </button>
      <TermsNotice category={category} />
    </form>
  );
}
