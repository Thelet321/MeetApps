const PATTERN_CLASS = {
  ceramics: "bg-pattern-ceramics",
  gel: "bg-pattern-gel",
  wavy: "bg-pattern-wavy",
  cocktails: "bg-pattern-cocktails",
} as const;

/** Full-viewport, low-opacity decorative background tile sitting behind the page content. */
export function PatternBackground({ pattern }: { pattern: keyof typeof PATTERN_CLASS }) {
  return <div aria-hidden className={`fixed inset-0 -z-10 ${PATTERN_CLASS[pattern]}`} />;
}
