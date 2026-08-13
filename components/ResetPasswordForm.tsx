"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitPasswordReset, type ResetPasswordState } from "@/app/(site)/reset-password/actions";

const initialState: ResetPasswordState = {};

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(submitPasswordReset, initialState);

  if (state.success) {
    return (
      <div className="flex w-full flex-col items-center gap-4 rounded-2xl bg-white p-5 text-center shadow-sm">
        <p className="text-ink">הסיסמה עודכנה בהצלחה!</p>
        <Link href="/login" className="btn-multicolor rounded-full px-6 py-3 font-semibold text-ink">
          התחברות
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex w-full flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm">
      <input type="hidden" name="token" value={token} />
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
        className="btn-multicolor rounded-full px-6 py-3 font-semibold text-ink disabled:opacity-50"
      >
        {pending ? "מעדכנת…" : "עדכון סיסמה"}
      </button>
    </form>
  );
}
