---
name: ElysiaJS
description: >-
  Pastel-vivid developer-first design system extracted from elysiajs.com.
  Pairs warm-tinted mauve neutrals (OKLCH) with rose-pink, violet, and cyan-sky
  gradients, aurora light-ray backgrounds, springy micro-interactions, and
  clean VitePress-style technical typography.
source:
  url: "https://elysiajs.com/"
  stack: "VitePress v2 + Tailwind CSS v4 (OKLCH) + Shiki"
  extractedAt: 2026-12-03
---

# DESIGN.md — ElysiaJS

## Overview

ElysiaJS blends **warm developer ergonomics** with **expressive anime/pastel accents**. Instead of cold pure-gray neutrals, surfaces use a subtle mauve-tinted neutral scale (`oklch(..., hue ~322–326)`), paired with luminous rose-to-pink and violet-to-pink gradients, soft frosted pills, and an animated aurora light-ray header.

---

## Color Palette

### Mauve Neutral Scale (OKLCH)
Used for surfaces, borders, muted copy, and dark-mode backgrounds:

| Token | Value | Role |
|---|---|---|
| `mauve-50` | `oklch(98.5% 0 0)` | Light surface / frosted pill tint |
| `mauve-100` | `oklch(96% .003 325.6)` | Subtle card / code container |
| `mauve-200` | `oklch(92.2% .005 325.62)` | Light borders (`mauve-200/65`) |
| `mauve-300` | `oklch(86.5% .012 325.68)` | Subtle dividers |
| `mauve-400` | `oklch(71.1% .019 323.02)` | Dark-mode secondary text |
| `mauve-500` | `oklch(54.2% .034 322.5)` | Light-mode secondary text (`mauve-500/80`) |
| `mauve-600` | `oklch(43.5% .029 321.78)` | Dark-mode subtle borders |
| `mauve-700` | `oklch(36.4% .029 323.89)` | Dark-mode elevated pill / border |
| `mauve-800` | `oklch(26.3% .024 320.12)` | Dark-mode card / gradient stop |
| `mauve-900` | `oklch(21.2% .019 322.12)` | Dark-mode surface (`mauve-900/95`) |
| `mauve-950` | `oklch(14.5% .008 326)` | Dark-mode canvas |

### Brand & Accent Gradients
Elysia uses `to bottom right in oklab` text and button gradients:
- **Primary Brand CTA:** `rose-400` → `pink-400` (with pink glow shadow `shadow-pink-400/40`)
- **Section Headings:** `rose-400` → `pink-300`, `violet-400` → `pink-400`, `purple-400` → `rose-400`
- **Feature Highlights:** `cyan-500` → `blue-500`, `teal-400` → `violet-400`, `lime-400` → `sky-400`, `pink-400` → `fuchsia-400`
- **Mobile Action Tint:** `cyan-400` / `cyan-300` on `cyan-300/10` (`dark:bg-cyan-300/5`)

---

## Typography

| Role | Font Family | Notes |
|---|---|---|
| Base UI & Headings | `"Inter"`, `"Inter4CJK"` (CJK), `-apple-system`, `sans-serif` | Base `16px`, tight display headings (`text-6xl` / `md:text-7xl`, `font-semibold` / `font-bold`) |
| Code & Monospace | `"Geist Mono"`, `ui-monospace`, `Menlo`, `Monaco`, `Consolas` | Paired with Shiki dual-theme (`github-light` / `github-dark`) |

---

## Signature Style Effects & Visual Tricks

### 1. Aurora Light-Ray Hero (`ray`)
Creates diagonal rainbow light beams masked to the top-right corner, using `mix-blend-mode: difference` over striped gradients:

```css
.ray {
  --stripes: repeating-linear-gradient(
    100deg,
    #fff 0%, #fff 7%,
    transparent 10%, transparent 12%,
    #fff 16%
  );
  --stripesDark: repeating-linear-gradient(
    100deg,
    #000 0%, #000 7%,
    transparent 10%, transparent 12%,
    #000 16%
  );
  --rainbow: repeating-linear-gradient(
    100deg,
    #60a5fa 10%, #e879f9 16%, #5eead4 22%, #60a5fa 30%
  );
  background-image: var(--stripes), var(--rainbow);
  background-size: 300%, 200%;
  background-position: 50% 50%, 50% 50%;
  filter: invert(100%);
  mask-image: radial-gradient(ellipse at 100% 0%, black 40%, transparent 70%);
  pointer-events: none;
}

.ray::after {
  content: "";
  position: absolute;
  inset: 0;
  background-image: var(--stripes), var(--rainbow);
  background-size: 200%, 100%;
  mix-blend-mode: difference;
  animation: ray-move 90s linear infinite;
}

.dark .ray {
  background-image: var(--stripesDark), var(--rainbow);
  filter: opacity(50%) saturate(200%);
}

@keyframes ray-move {
  0% { background-position: 50% 50%, 50% 50%; }
  100% { background-position: 350% 50%, 350% 50%; }
}
```

### 2. Multi-Layer Mesh Radial Glow
Soft ambient color wash behind showcase panels using stacked `radial-gradient(at X% Y%, ...)` stops:
- `#4c7fff24` at `29% 66%`
- `#61b0ff4a` at `47% 51%`
- `#bdbdff59` at `34% 34%`
- `#d580ff42` at `74% 32%`
- `#ffb58a30` at `57% 66%`
- `#ff85a72b` at `59% 10%`

### 3. Tactile `.clicky` Micro-Interaction
Applied to buttons, pill badges, and interactive icons for subtle physical feedback:

```css
.clicky {
  transition: all 150ms cubic-bezier(0.4, 0, 0.2, 1);
}
.clicky:hover,
.clicky:focus {
  scale: 1.03;
}
.clicky:active {
  scale: 0.98;
}
```

### 4. OKLCH Gradient Text (`.text-gradient`) & Shimmer
Highlights key phrases inside neutral prose instead of bolding everything:

```css
.text-gradient {
  display: inline-block;
  color: transparent;
  background-image: linear-gradient(to bottom right in oklab, var(--from), var(--to));
  -webkit-background-clip: text;
  background-clip: text;
}

@keyframes text-shimmer {
  to { background-position: -200% 0; }
}
```

### 5. Motion & Scroll-Reveal Tricks
- **Scroll-triggered section reveal:** Elements start at `opacity: 0; transform: translateY(1.75rem)` and animate cleanly into place on intersection.
- **Spring-in popovers (`spring-in`):**
  ```css
  @keyframes spring-in {
    0% { opacity: 0; transform: scale(0.9) translateY(8px); }
    100% { opacity: 1; transform: scale(1) translateY(0); }
  }
  ```
- **Mascot idle breathing (`elysia-chan-idle`):** Gentle vertical squash-and-stretch (`scaleY(101%) translateY(-1%)` ↔ `scaleY(99%) translateY(1%)`) so character illustrations feel alive without distracting from code.
- **Frosted glass pills:** `backdrop-blur-sm` / `backdrop-blur-md` with translucent mauve or pink fills (`bg-mauve-50/40`, `bg-pink-400/12.5`) and `pointer-events-none` on floating labels.
- **Dual-theme asset switching:** Separate light/dark logo variants (`dark:hidden` / `hidden dark:block`) and Shiki CSS variable theming (`--shiki-light` / `--shiki-dark`) so code and partner logos stay crisp in both modes.

---

## Do / Don't

### Do
- Pair warm `mauve` neutrals with one focused gradient accent per heading or CTA.
- Use `pointer-events-none` and `radial-gradient` masks on decorative `.ray` overlays so they never block clicks or wash out text contrast.
- Respect `prefers-reduced-motion` (provide a `-static` fallback that disables the `90s` ray animation).

### Don't
- Don't apply heavy opaque drop-shadows everywhere—reserve colored glow (`shadow-pink-400/40`) for the primary hero CTA.
- Don't mix pure cold grays (`#888`) with `mauve` surfaces; keep neutral tones on the same hue family.
