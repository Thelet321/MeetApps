"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitAdminPasswordReset, type ResetPasswordState } from "./actions";

const initialState: ResetPasswordState = {};

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(submitAdminPasswordReset, initialState);

  if (state.success) {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl bg-white p-6 text-center shadow-sm">
        <p className="text-ink">הסיסמה עודכנה בהצלחה!</p>
        <Link href="/admin/login" className="rounded-full bg-ceramics-400 px-6 py-3 font-semibold text-ink">
          כניסה
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm">
      <input type="hidden" name="token" value={token} />
      <h1 className="text-center text-lg font-bold text-ink">בחירת סיסמה חדשה</h1>
      <div>
        <label className="mb-1 block text-sm font-medium text-ink" htmlFor="newPassword">
          סיסמה חדשה (8 תווים לפחות)
        </label>
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-ink" htmlFor="confirmPassword">
          אימות סיסמה
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
        />
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-ceramics-400 px-6 py-3 font-semibold text-ink disabled:opacity-50"
      >
        {pending ? "מעדכנת…" : "עדכון סיסמה"}
      </button>
    </form>
  );
}
