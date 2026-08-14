"use client";

import { useEffect } from "react";

// Zod/Prisma errors carry raw English messages ("Number must be greater than
// 0", "Unique constraint failed on the fields: (`code`)") that aren't useful
// to a Hebrew-speaking, non-technical admin — show a generic message instead
// and keep the real error in the console for whoever's debugging it.
const KNOWN_HEBREW_MESSAGE = /[֐-׿]/;

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const message =
    error.message && KNOWN_HEBREW_MESSAGE.test(error.message)
      ? error.message
      : "אירעה שגיאה. בדקי שכל השדות מולאו כראוי ונסי שוב.";

  return (
    <div className="rounded-2xl bg-red-50 p-6 text-center">
      <p className="font-semibold text-red-700">משהו השתבש</p>
      <p className="mt-1 text-sm text-red-600">{message}</p>
      <button onClick={reset} className="mt-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink shadow-sm">
        נסי שוב
      </button>
    </div>
  );
}
