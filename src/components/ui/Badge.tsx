import type { ReactNode } from "react";

type BadgeTone = "neutral" | "idea" | "building" | "maintenance" | "paused" | "archived" | "pink" | "cyan";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
  idea: "bg-sky-500/12 text-sky-600 dark:text-sky-300 border-sky-400/30",
  building: "bg-pink-500/12 text-pink-600 dark:text-pink-300 border-pink-400/30",
  maintenance: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-400/30",
  paused: "bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-400/30",
  archived: "bg-[var(--surface-subtle)] text-[var(--text-muted)] border-[var(--border-subtle)]",
  pink: "bg-pink-400/12 text-pink-600 dark:text-pink-300 border-pink-400/25",
  cyan: "bg-cyan-400/12 text-cyan-600 dark:text-cyan-300 border-cyan-400/25",
};

export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
