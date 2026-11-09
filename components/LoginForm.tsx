"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signup, login, type AuthFormState } from "@/app/(site)/login/actions";

const initialState: AuthFormState = {};

export function LoginForm({ redirectTarget }: { redirectTarget: string }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loginPending] = useActionState(login, initialState);
  const [signupState, signupAction, signupPending] = useActionState(signup, initialState);

  return (
    <div className="flex flex-col items-center gap-5 py-4">
      <h1 className="inline-block w-fit rounded-lg bg-white/90 px-3 py-1 text-lg font-bold text-ink">הרשמה</h1>
      <div className="flex gap-2 rounded-full bg-white/90 p-1.5">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={`rounded-full px-6 py-2 text-sm font-semibold transition-colors ${
            mode === "login" ? "btn-multicolor text-ink" : "border-2 border-transparent text-ink-muted"
          }`}
        >
          התחברות
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`rounded-full px-6 py-2 text-sm font-semibold transition-colors ${
            mode === "signup" ? "btn-multicolor text-ink" : "border-2 border-transparent text-ink-muted"
          }`}
        >
          הרשמה
        </button>
      </div>

      {mode === "login" ? (
        // A distinct name= per mode (and autoComplete hints) keeps the browser's
        // password manager from confusing this form's fields with the signup
        // form's — that mismatch was previously causing Chrome to offer the
        // customer's *name* as a saved "username" suggestion on this field.
        <form action={loginAction} className="flex w-full flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm">
          <input type="hidden" name="redirect" value={redirectTarget} />
          <div>
            <label className="mb-1 block text-sm font-medium text-ink" htmlFor="login-email">
              אימייל
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink" htmlFor="login-password">
              סיסמה
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
            />
          </div>
          <Link href="/forgot-password" className="-mt-2 text-sm text-ink-muted underline">
            שכחתי סיסמה
          </Link>
          {loginState.error && <p className="text-sm text-red-600">{loginState.error}</p>}
          <button
            type="submit"
            disabled={loginPending}
            className="btn-multicolor rounded-full px-6 py-3 font-semibold text-ink disabled:opacity-50"
          >
            {loginPending ? "מתחברת…" : "התחברות"}
          </button>
        </form>
      ) : (
        <form action={signupAction} className="flex w-full flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm">
          <input type="hidden" name="redirect" value={redirectTarget} />
          <div>
            <label className="mb-1 block text-sm font-medium text-ink" htmlFor="signup-name">
              שם מלא
            </label>
            <input
              id="signup-name"
              name="name"
              autoComplete="name"
              required
              className="w-full rounded-xl border border-zinc-200 p-2.5"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink" htmlFor="signup-phone">
              טלפון
            </label>
            <input
              id="signup-phone"
              name="phone"
              autoComplete="tel"
              placeholder="0501234567"
              required
              className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink" htmlFor="signup-email">
              אימייל
            </label>
            <input
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink" htmlFor="signup-password">
              סיסמה (8 תווים לפחות)
            </label>
            <input
              id="signup-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink" htmlFor="signup-confirm-password">
              אימות סיסמה
            </label>
            <input
              id="signup-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              className="ltr-field w-full rounded-xl border border-zinc-200 p-2.5"
            />
          </div>
          <label className="flex items-start gap-2 text-sm text-ink">
            <input type="checkbox" name="acceptTerms" required className="mt-1" />
            <span>
              קראתי ואני מאשר/ת את{" "}
              <a href="/terms" target="_blank" rel="noopener noreferrer" className="underline">
                התקנון ותנאי השימוש
              </a>{" "}
              ואת{" "}
              <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline">
                מדיניות הפרטיות
              </a>
            </span>
          </label>
          {signupState.error && <p className="text-sm text-red-600">{signupState.error}</p>}
          <button
            type="submit"
            disabled={signupPending}
            className="btn-multicolor rounded-full px-6 py-3 font-semibold text-ink disabled:opacity-50"
          >
            {signupPending ? "נרשמת…" : "הרשמה"}
          </button>
        </form>
      )}
    </div>
  );
}
