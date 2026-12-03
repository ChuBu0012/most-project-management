# AGENTS.md

Personal Project Catalog & Context Hub (`001-project-catalog`) — Next.js App Router + Drizzle + Neon Postgres + ElysiaJS-inspired `DESIGN.md`.

## Context Pointers

- **Spec & Acceptance Criteria**: [specs/001-project-catalog/spec.md](specs/001-project-catalog/spec.md) — read before adding features or changing scope.
- **Architecture & Schema**: [specs/001-project-catalog/plan.md](specs/001-project-catalog/plan.md) — read before modifying DB schema, auth, or folder seams.
- **Tasks & Evidence Protocol**: [specs/001-project-catalog/tasks.md](specs/001-project-catalog/tasks.md) — **mandatory** evidence gates before marking any task/phase done.
- **Visual Design System**: [DESIGN.md](DESIGN.md) — read before styling UI or editing `src/styles/tokens.css` / `src/components/ui/*`.
- **Project Memory**: [.agents/memory/project.md](.agents/memory/project.md) and [.agents/memory/rules.md](.agents/memory/rules.md).

## Architectural Boundaries

- `src/domain/` is **pure TypeScript** (zero React, zero DB, zero I/O).
- `src/server/` is **server-only**; every `/api/projects*` route and `(protected)/layout.tsx` calls `requireSession()` first.
- UI components style through semantic tokens in `src/styles/tokens.css` (`mauve` OKLCH neutrals + ElysiaJS gradients), never raw hex colors inside `src/features/`.
- Run `bun run typecheck`, `bun run test`, and `bun run build` before reporting completion.
