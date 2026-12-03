import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-gradient-to-br from-rose-400 to-pink-400 text-white border-transparent shadow-[var(--cta-shadow)]",
  secondary:
    "bg-[var(--surface-card)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]",
  ghost:
    "bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]",
  danger:
    "bg-rose-500/10 text-rose-500 border-rose-400/30 hover:bg-rose-500/20",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "px-2.5 py-1.5 text-xs gap-1.5 rounded-[var(--radius-sm)]",
  md: "px-3.5 py-2 text-sm gap-2 rounded-[var(--radius-md)]",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`clicky inline-flex items-center justify-center font-medium border cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
}
