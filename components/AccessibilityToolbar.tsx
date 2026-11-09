"use client";

import { useEffect, useRef, useState } from "react";

interface Prefs {
  font: 0 | 1 | 2 | 3;
  contrast: boolean;
  links: boolean;
  motion: boolean;
}

const DEFAULTS: Prefs = { font: 0, contrast: false, links: false, motion: false };
const STORAGE_KEY = "a11y-prefs";

function apply(prefs: Prefs) {
  const el = document.documentElement;
  const set = (name: string, on: boolean, value = "1") => (on ? el.setAttribute(name, value) : el.removeAttribute(name));
  set("data-a11y-font", prefs.font > 0, String(prefs.font));
  set("data-a11y-contrast", prefs.contrast);
  set("data-a11y-links", prefs.links);
  set("data-a11y-motion", prefs.motion);
}

/**
 * Small built-in accessibility menu (text size, contrast, link emphasis,
 * stop animations). Preferences persist per browser. Real accessibility
 * comes from the page markup itself (labels, contrast, keyboard access) —
 * this toolbar is an additional convenience, not a substitute for it.
 */
export function AccessibilityToolbar() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const panelRef = useRef<HTMLDivElement>(null);

  function readSaved(): Prefs {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? ({ ...DEFAULTS, ...JSON.parse(saved) } as Prefs) : DEFAULTS;
    } catch {
      // Storage can be unavailable (private mode) — the toolbar still works for this visit.
      return DEFAULTS;
    }
  }

  // On first paint only touch the DOM (no React state) so saved preferences
  // take effect immediately; the buttons' own state is synced when the menu opens.
  useEffect(() => {
    apply(readSaved());
  }, []);

  function toggleOpen() {
    if (!open) setPrefs(readSaved());
    setOpen((v) => !v);
  }

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function update(next: Prefs) {
    setPrefs(next);
    apply(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  const toggleClass = (on: boolean) =>
    `w-full rounded-lg border-2 px-3 py-2 text-right text-sm font-semibold ${
      on ? "border-black bg-black text-white" : "border-zinc-300 bg-white text-black"
    }`;

  return (
    <div className="fixed bottom-24 left-4 z-50">
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-controls="a11y-panel"
        aria-label="תפריט נגישות"
        className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#1d4ed8] px-4 text-sm font-bold text-white shadow-lg"
      >
        <span aria-hidden="true" className="text-xl">♿</span>
        <span>נגישות</span>
      </button>
      {open && (
        <div
          id="a11y-panel"
          ref={panelRef}
          role="dialog"
          aria-label="הגדרות נגישות"
          className="absolute bottom-14 left-0 flex w-64 flex-col gap-2 rounded-2xl bg-white p-3 text-black shadow-xl"
        >
          <p className="text-sm font-bold">נגישות</p>
          <div className="flex items-center gap-2" role="group" aria-label="גודל טקסט">
            <button
              type="button"
              onClick={() => update({ ...prefs, font: Math.max(0, prefs.font - 1) as Prefs["font"] })}
              disabled={prefs.font === 0}
              aria-label="הקטנת טקסט"
              className="flex-1 rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm font-bold disabled:opacity-40"
            >
              א-
            </button>
            <button
              type="button"
              onClick={() => update({ ...prefs, font: Math.min(3, prefs.font + 1) as Prefs["font"] })}
              disabled={prefs.font === 3}
              aria-label="הגדלת טקסט"
              className="flex-1 rounded-lg border-2 border-zinc-300 px-3 py-2 text-base font-bold disabled:opacity-40"
            >
              א+
            </button>
          </div>
          <button
            type="button"
            aria-pressed={prefs.contrast}
            onClick={() => update({ ...prefs, contrast: !prefs.contrast })}
            className={toggleClass(prefs.contrast)}
          >
            ניגודיות גבוהה
          </button>
          <button
            type="button"
            aria-pressed={prefs.links}
            onClick={() => update({ ...prefs, links: !prefs.links })}
            className={toggleClass(prefs.links)}
          >
            הדגשת קישורים
          </button>
          <button
            type="button"
            aria-pressed={prefs.motion}
            onClick={() => update({ ...prefs, motion: !prefs.motion })}
            className={toggleClass(prefs.motion)}
          >
            עצירת אנימציות
          </button>
          <button
            type="button"
            onClick={() => update(DEFAULTS)}
            className="rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm font-semibold"
          >
            איפוס
          </button>
          <a href="/accessibility" className="text-center text-xs underline">
            הצהרת נגישות
          </a>
        </div>
      )}
    </div>
  );
}
