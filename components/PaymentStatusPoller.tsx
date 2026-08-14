"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const POLL_INTERVAL_MS = 2000;
const MAX_ATTEMPTS = 20; // ~40 seconds

/**
 * Polls a status endpoint after a payment redirect. The browser's own
 * redirect back to us and the provider's server-to-server webhook can
 * arrive in either order, so this page can't assume the booking/payment is
 * already resolved the instant it loads — it waits for whichever finishes
 * confirming it (see app/api/payments/webhook/[provider]/route.ts).
 */
export function PaymentStatusPoller({
  checkUrl,
  confirmedHref,
  failedHref,
  pendingMessage,
}: {
  checkUrl: string;
  confirmedHref: string;
  failedHref: string;
  pendingMessage: string;
}) {
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    let attempts = 0;
    let cancelled = false;

    async function poll() {
      attempts += 1;
      try {
        const res = await fetch(checkUrl, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.resolved) {
            router.replace(data.success ? confirmedHref : failedHref);
            return;
          }
        }
      } catch {
        // network hiccup — just try again on the next tick
      }
      if (cancelled) return;
      if (attempts >= MAX_ATTEMPTS) {
        setTimedOut(true);
        return;
      }
      setTimeout(poll, POLL_INTERVAL_MS);
    }

    poll();
    return () => {
      cancelled = true;
    };
  }, [checkUrl, confirmedHref, failedHref, router]);

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center shadow-sm">
      {/* Neutral, not category-tinted — this screen is shared across ceramics/gel-polish/cocktails. */}
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-ink/15 border-t-ink" />
      <p className="text-ink">{pendingMessage}</p>
      {timedOut && (
        <p className="text-sm text-ink-muted">
          התשלום עדיין בעיבוד. ניתן לרענן את הדף בעוד רגע כדי לבדוק שוב.
        </p>
      )}
    </div>
  );
}
