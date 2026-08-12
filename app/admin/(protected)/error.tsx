"use client";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-2xl bg-red-50 p-6 text-center">
      <p className="font-semibold text-red-700">משהו השתבש</p>
      <p className="mt-1 text-sm text-red-600">{error.message || "שגיאה לא צפויה"}</p>
      <button onClick={reset} className="mt-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink shadow-sm">
        נסי שוב
      </button>
    </div>
  );
}
