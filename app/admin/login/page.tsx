"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login, type LoginState } from "./actions";

const initialState: LoginState = {};

export default function AdminLoginPage() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-ceramics-50 to-gel-50 px-4">
      <form
        action={formAction}
        className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm"
        autoComplete="on"
      >
        <h1 className="text-center text-lg font-bold text-ink">כניסת ניהול</h1>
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
        <div>
          <label className="mb-1 block text-sm font-medium text-ink" htmlFor="password">
            סיסמה
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
          />
        </div>
        <Link href="/admin/forgot-password" className="-mt-2 text-sm text-ink-muted underline">
          שכחתי סיסמה
        </Link>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-ceramics-400 px-6 py-3 font-semibold text-ink disabled:opacity-50"
        >
          {pending ? "מתחברת…" : "כניסה"}
        </button>
      </form>
    </div>
  );
}
