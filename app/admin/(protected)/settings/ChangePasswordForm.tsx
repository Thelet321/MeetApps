"use client";

import { useActionState } from "react";
import { changeAdminPassword, type ChangePasswordState } from "./actions";

const initialState: ChangePasswordState = {};

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(changeAdminPassword, initialState);

  return (
    <form action={formAction} className="flex max-w-sm flex-col gap-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-ink" htmlFor="currentPassword">
          סיסמה נוכחית
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
        />
      </div>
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
          אימות סיסמה חדשה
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
      {state.success && <p className="text-sm text-green-700">הסיסמה עודכנה בהצלחה!</p>}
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
