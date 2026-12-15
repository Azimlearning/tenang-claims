/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-08
 * Human review: — — (pending)
 */
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";

// Shared UI primitives (plain Tailwind, native elements for accessibility).
// HUMAN-OVERRIDE: brief planned shadcn/ui → plain Tailwind primitives to save setup time (journal #J-08).

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "danger" | "ghost";
const VARIANT: Record<Variant, string> = {
  primary: "bg-sea text-white hover:bg-sea-dark",
  secondary: "bg-card text-ink border border-line hover:bg-sand/50",
  danger: "bg-coral text-white hover:opacity-90",
  ghost: "text-sea hover:bg-sand/40",
};

export function Button({ variant = "primary", className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 font-medium transition",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        VARIANT[variant],
        className,
      )}
      {...rest}
    />
  );
}

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-2xl border border-line bg-card p-5 shadow-sm", className)} {...rest} />;
}

type Tone = "neutral" | "sea" | "success" | "danger" | "warning";
const TONE: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100",
  sea: "bg-teal-50 text-teal-900 dark:bg-teal-950 dark:text-teal-100",
  success: "bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-100",
  danger: "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-100",
  warning: "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100",
};

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", TONE[tone], className)}>{children}</span>;
}

/** Status → tone. Colour is for status only (brief §7). */
export const STATUS_TONE = {
  submitted: "neutral",
  in_review: "sea",
  info_requested: "warning",
  approved: "success",
  rejected: "danger",
} as const;

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <label className="block space-y-1" htmlFor={htmlFor}>
      <span className="block font-medium">{label}</span>
      {children}
      {hint && <span className="block text-sm text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-line bg-card px-3 py-2 text-ink focus:outline focus:outline-2 focus:outline-sea";

export { cx };
