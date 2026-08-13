"use client";

import { useActionState } from "react";
import { requestPasswordReset, type ForgotPasswordState } from "@/app/(site)/forgot-password/actions";

const initialState: ForgotPasswordState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialState);

  if (state.success) {
    return (
      <div className="w-full rounded-2xl bg-white p-5 text-center shadow-sm">
        <p className="text-ink">
          אם קיים חשבון עם כתובת האימייל הזו, נשלח אליה מייל עם קישור לאיפוס הסיסמה.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex w-full flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm">
      <p className="text-sm text-ink-muted">הזיני את כתובת האימייל שאיתה נרשמת, ונשלח קישור לאיפוס הסיסמה.</p>
      <div>
        <label className="mb-1 block text-sm font-medium text-ink" htmlFor="email">
          אימייל
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
        />
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="btn-multicolor rounded-full px-6 py-3 font-semibold text-ink disabled:opacity-50"
      >
        {pending ? "שולח…" : "שליחת קישור לאיפוס"}
      </button>
    </form>
  );
}
