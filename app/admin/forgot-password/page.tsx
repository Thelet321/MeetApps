"use client";

import { useActionState } from "react";
import { requestAdminPasswordReset, type ForgotPasswordState } from "./actions";

const initialState: ForgotPasswordState = {};

export default function AdminForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(requestAdminPasswordReset, initialState);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-ceramics-50 to-gel-50 px-4">
      {state.success ? (
        <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-sm">
          <p className="text-ink">אם קיים חשבון עם כתובת האימייל הזו, נשלח אליה מייל עם קישור לאיפוס הסיסמה.</p>
        </div>
      ) : (
        <form
          action={formAction}
          className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm"
          autoComplete="on"
        >
          <h1 className="text-center text-lg font-bold text-ink">שכחתי סיסמה</h1>
          <p className="text-sm text-ink-muted">הזיני את כתובת האימייל של חשבון הניהול, ונשלח קישור לאיפוס הסיסמה.</p>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink" htmlFor="email">
              אימייל
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
            />
          </div>
          {state.error && <p className="text-sm text-red-600">{state.error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="rounded-full bg-ceramics-400 px-6 py-3 font-semibold text-ink disabled:opacity-50"
          >
            {pending ? "שולח…" : "שליחת קישור לאיפוס"}
          </button>
        </form>
      )}
    </div>
  );
}
