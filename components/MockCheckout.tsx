"use client";

import { useState } from "react";
import { formatAgorot } from "@/lib/money";

export function MockCheckout({
  paymentId,
  amountAgorot,
  description,
  successUrl,
  failUrl,
}: {
  paymentId: string;
  amountAgorot: number;
  description: string;
  successUrl: string;
  failUrl: string;
}) {
  const [submitting, setSubmitting] = useState<string | null>(null);

  async function resolve(outcome: "success" | "fail", method?: "BIT" | "CREDIT_CARD") {
    setSubmitting(outcome);
    await fetch("/api/payments/webhook/mock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId, outcome, method }),
    });
    window.location.href = outcome === "success" ? successUrl : failUrl;
  }

  return (
    <div className="flex flex-col gap-5 rounded-2xl bg-white p-6 text-center shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">קופה לדוגמה — אין חיוב אמיתי</p>
      <h1 className="text-lg font-bold text-ink">{description}</h1>
      <p className="text-2xl font-bold text-ink">{formatAgorot(amountAgorot)}</p>

      <div className="flex flex-col gap-2">
        <button
          onClick={() => resolve("success", "BIT")}
          disabled={submitting !== null}
          className="rounded-full border-2 border-ceramics-500 bg-white px-6 py-3 font-semibold text-ceramics-700 disabled:opacity-50"
        >
          {submitting === "success" ? "מעבד…" : "שלם בביט (הדמיה)"}
        </button>
        <button
          onClick={() => resolve("success", "CREDIT_CARD")}
          disabled={submitting !== null}
          className="rounded-full border-2 border-gel-500 bg-white px-6 py-3 font-semibold text-gel-700 disabled:opacity-50"
        >
          {submitting === "success" ? "מעבד…" : "שלם באשראי (הדמיה)"}
        </button>
        <button
          onClick={() => resolve("fail")}
          disabled={submitting !== null}
          className="rounded-full bg-zinc-100 px-6 py-3 text-sm font-semibold text-ink-muted disabled:opacity-50"
        >
          דמה תשלום שנכשל
        </button>
      </div>
    </div>
  );
}
