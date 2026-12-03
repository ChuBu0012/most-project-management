# Tasks & Agent Completion Evidence: Personal Project Catalog

- **Spec Reference**: [`spec.md`](./spec.md)
- **Plan Reference**: [`plan.md`](./plan.md)
- **Legend**: `[P]` = Parallelizable with sibling tasks in the same phase once dependencies are met.

---

## Agent Completion Evidence Protocol

> **CRITICAL RULE FOR ALL AGENTS:** A task or phase is **NOT DONE** until its required **Evidence** is produced, verified directly from real command/tool execution, and recorded.
>
> - **Valid Evidence**: Exact command + exit code `0`, Vitest pass counts, HTTP status codes from live curl/test calls, TypeScript/Next build logs, or browser/DOM verification screenshots/snapshots.
> - **Invalid Evidence (Reject)**: Claims like *"implemented"*, *"should work"*, *"looks good"*, skipped/weakened tests, or unexecuted commands.
> - **Final Deliverable**: Before declaring the project complete, the agent MUST write `specs/001-project-catalog/EVIDENCE.md` containing the filled-out **Final Release Evidence Checklist** with actual captured outputs.

---

## Phase 0: Project Bootstrap & Tooling

**Dependencies**: None (Start here)

- [ ] **T001** Scaffold Next.js (App Router, TypeScript, Tailwind v4) in repo root and configure scripts (`dev`, `build`, `typecheck`, `lint`, `test`) in `package.json`.
  - **Evidence**: `package.json` exists with all 5 scripts; `bun run typecheck` exits `0`.
- [ ] **T002** Install core dependencies (`drizzle-orm`, `@neondatabase/serverless`, `drizzle-kit`, `jose`, `zod`, `@tanstack/react-query`, `@radix-ui/react-dialog`, `@radix-ui/react-select`, `cmdk`, `lucide-react`, `vitest`).
  - **Evidence**: `package.json` + lockfile updated; `bun run build` exits `0`.
- [ ] **T003** `[P]` Create `src/server/env.ts` (Zod env validator) and `.env.example` (`DATABASE_URL`, `APP_PASSWORD_HASH`, `SESSION_SECRET`).
  - **Evidence**: `.env.example` contains all 3 keys with no real secrets; unit check confirms missing env throws descriptive Zod error.
- [ ] **T004** `[P]` Create `scripts/hash-password.ts` CLI helper producing `scrypt:<salt_hex>:<hash_hex>`.
  - **Evidence**: Running `bun run scripts/hash-password.ts "test-pass"` prints a valid `scrypt:<32-hex>:<128-hex>` string and exits `0`.

### Phase 0 Exit Gate (Required Evidence)
```bash
bun run typecheck   # exit 0
bun run build       # exit 0
```

---

## Phase 1: Database Schema & Simple Password Auth

**Dependencies**: Phase 0 Exit Gate passed

- [ ] **T005** Create `src/server/db/schema.ts` (`projects`, `project_actions`, `project_links` + enums & indexes), `src/server/db/index.ts`, and `drizzle.config.ts`.
  - **Evidence**: `bunx drizzle-kit generate` creates SQL migration in `drizzle/` with all 3 tables, FKs (`ON DELETE CASCADE`), and indexes; migration applied to dev Neon DB with exit `0`.
- [ ] **T006** `[P]` Implement `src/server/auth/password.ts` (`hashPassword`, `verifyPassword` using `crypto.scrypt` + `timingSafeEqual`), `src/server/auth/session.ts` (`signSession`, `verifySession`, `requireSession` using `jose`), and `src/server/auth/rate-limit.ts`.
  - **Evidence**: `tests/server/password.test.ts` and `tests/server/session.test.ts` pass in `bun run test` (covering valid password, wrong password, tampered token, expired token, rate limit threshold >5).
- [ ] **T007** Implement `/api/auth/login` (with rate limit + failure delay + cookie flags), `/api/auth/logout`, `/login` page, and `(protected)/layout.tsx` redirect gate.
  - **Evidence**: Live HTTP verification against local dev server:
    1. `GET /` without cookie → `307`/`302` to `/login`
    2. `POST /api/auth/login` with wrong password → `401`
    3. `POST /api/auth/login` with valid password → `200` + `Set-Cookie` contains `HttpOnly` & `SameSite=Lax`
    4. `POST /api/auth/logout` → `200` + clears cookie

### Phase 1 Exit Gate (Required Evidence)
```bash
bun run test tests/server/   # all auth tests pass, exit 0
bun run typecheck            # exit 0
```

---

## Phase 2: Domain Utilities & Project CRUD / Bulk APIs

**Dependencies**: Phase 1 Exit Gate passed

- [ ] **T008** `[P]` Implement pure module `src/domain/url-normalizer.ts` (SSH→HTTPS normalization, auto-kind `repo`/`web`, multi-line bulk-paste parser, `http:`/`https:` XSS guard) and `src/domain/schemas.ts` (Zod v4 DTOs).
  - **Evidence**: `tests/domain/url-normalizer.test.ts` and `tests/domain/schemas.test.ts` pass in `bun run test` covering:
    - `git@github.com:ChuBu0012/v11_server.git` → `https://github.com/ChuBu0012/v11_server` (`kind: 'repo'`, `name: 'v11_server'`)
    - `https://moscode-pad.vercel.app` → `kind: 'web'`
    - `javascript:alert(1)` → rejected
    - Multi-line bulk paste with blank lines & comments → clean parsed array
- [ ] **T009** Implement `src/server/services/project.service.ts` (list with actions & links, create with slug disambiguation, bulk create, update, cascade delete, checklist CRUD + position reorder, links CRUD).
  - **Evidence**: Service functions typecheck cleanly and handle duplicate slug disambiguation (`slug`, `slug-2`).
- [ ] **T010** Implement API Route Handlers (`/api/projects`, `/api/projects/bulk`, `/api/projects/[id]`, `/api/projects/[id]/actions`, `/api/projects/[id]/links`) with `requireSession()` as first line and Zod validation.
  - **Evidence**: Live API verification script/curl log proving:
    - Unauthenticated `GET /api/projects` → `401`
    - Authenticated `POST /api/projects/bulk` with 6 sample repos → `201` (all 6 created with normalized HTTPS links)
    - `PATCH /api/projects/[id]` (pin + handoff note) → `200`
    - `POST/PATCH/DELETE /api/projects/[id]/actions` & `/links` → `200`/`201`
    - `DELETE /api/projects/[id]` → `200` (cascades actions & links)

### Phase 2 Exit Gate (Required Evidence)
```bash
bun run test        # all domain + server tests pass, exit 0
bun run typecheck   # exit 0
```

---

## Phase 3: Functional UI Shell (Semantic Tokens, Pre-`DESIGN.md`)

**Dependencies**: Phase 2 Exit Gate passed

- [ ] **T011** `[P]` Create `src/styles/tokens.css` (neutral default semantic tokens) and reusable Radix primitives in `src/components/ui/` (Drawer, Dialog, Select, Badge, Button, Input).
  - **Evidence**: Components use semantic CSS variables (zero hardcoded hex colors inside `src/features/`).
- [ ] **T012** Build Dashboard (`src/features/dashboard/`): SSR hydration in `(protected)/page.tsx`, Status Summary bar, **Pinned** section, Filter bar (Search, Status, Priority, Tag), Card Grid & Compact List toggle, and clickable quick-link chips on cards.
  - **Evidence**: Browser verification confirming all 5 statuses count accurately, Pinned projects appear at top, Grid/List toggle switches cleanly, and filters work with 0 console errors.
- [ ] **T013** `[P]` Build Slide-over Drawer (`src/features/project-drawer/`): Meta controls (Status, Priority, Pin, Tags, Description), debounced auto-save **Handoff Note** with status indicator, **Next Actions** (add/toggle/reorder/delete), **Quick Links** (add with SSH normalize/delete), and Delete Project with confirmation.
  - **Evidence**: Browser walkthrough proving edits persist across full page reload (`F5`) and `Esc` closes the Drawer.
- [ ] **T014** `[P]` Build **Add Project Modal** (`src/features/add-project/`: Single Add + Bulk-Paste URLs with live preview) and **`Cmd+K` Quick Switcher** (`src/features/command-palette/`).
  - **Evidence**: Browser verification proving bulk-pasting 6 URLs previews & creates 6 projects, and pressing `Cmd+K` searches projects and opens the selected Drawer.

### Phase 3 Exit Gate (Required Evidence)
```bash
bun run typecheck   # exit 0
bun run lint        # exit 0
bun run test        # exit 0
bun run build       # exit 0
```
Plus rendered browser check on Desktop (`1440px`) and Mobile (`390px`) viewports with 0 console/page errors.

---

## Phase 4: `DESIGN.md` Visual Styling Plug-in

**Dependencies**: Phase 3 Exit Gate passed + Owner provides `DESIGN.md`

- [ ] **T015** Map visual tokens (colors, typography, spacing, radius, shadows, motion, dark/light surface) from `DESIGN.md` into `src/styles/tokens.css` and `src/app/layout.tsx`.
  - **Evidence**: Diff shows changes scoped to `src/styles/tokens.css`, `src/app/layout.tsx`, `src/components/ui/*`, and layout classes—zero modifications to `src/domain/` or `src/server/`.
- [ ] **T016** Polish visual recipes in `src/components/ui/*` and `src/features/*` to match `DESIGN.md` across Desktop (`1440px`), Laptop (`1280px`), and Mobile (`390px`).
  - **Evidence**: Screenshots captured for `/login`, Dashboard (Grid + List), Slide-over Drawer, Bulk-Paste Modal, and `Cmd+K` on Desktop & Mobile; keyboard navigation (`Cmd+K`, `Tab`, `Esc`) verified.

### Phase 4 Exit Gate (Required Evidence)
```bash
bun run typecheck && bun run lint && bun run test && bun run build  # all exit 0
```
Plus side-by-side visual checklist against `DESIGN.md` (no console errors, no horizontal overflow at `390px`).

---

## Phase 5: Hardening & Production Deploy

**Dependencies**: Phase 4 Exit Gate passed + Owner approval for deploy

- [ ] **T017** Verify edge cases: empty state (0 projects), duplicate slug bulk paste, invalid URL rejection (`javascript:`), long handoff note, and `401` redirect on expired session.
  - **Evidence**: Recorded pass/fail log for all 5 edge cases in `EVIDENCE.md`.
- [ ] **T018** Deploy to Vercel Production with env vars (`DATABASE_URL`, `APP_PASSWORD_HASH`, `SESSION_SECRET`) and configure Vercel Firewall rate-limit rule on `/api/auth/login`.
  - **Evidence**: Production URL returns `307`/`302` to `/login` when unauthenticated; owner login succeeds with `Secure; HttpOnly` cookie; creating/editing a project persists in production Neon DB.
- [ ] **T019** Remove/archive throwaway prototype (`prototype-radar-features.html`) out of `main` (per `/prototype` skill rule) and generate final `specs/001-project-catalog/EVIDENCE.md`.
  - **Evidence**: `git status` clean on `main`; `specs/001-project-catalog/EVIDENCE.md` complete with all gate outputs.

---

## Final Release Evidence Checklist (Template for `EVIDENCE.md`)

An agent claiming completion MUST produce `specs/001-project-catalog/EVIDENCE.md` filling in every row with **real outputs**:

| Check | Requirement | Captured Proof / Output | Status |
| :--- | :--- | :--- | :---: |
| **Typecheck** | `bun run typecheck` exits `0` | _(paste command + exit code)_ | [ ] |
| **Lint** | `bun run lint` exits `0` | _(paste command + exit code)_ | [ ] |
| **Unit Tests** | `bun run test` — all domain & auth tests pass | _(paste test summary: X passed, 0 failed)_ | [ ] |
| **Prod Build** | `bun run build` exits `0` | _(paste build summary)_ | [ ] |
| **Auth Gate** | Unauthenticated `/api/projects` → `401`; wrong pass → `401`; >5 tries → `429` | _(paste curl status codes)_ | [ ] |
| **Core CRUD & Bulk** | Bulk-paste 6 URLs, pin, edit handoff note, checklist, quick links, reload persistence | _(paste test log / browser result)_ | [ ] |
| **`DESIGN.md` Fidelity** | Visual tokens & responsive QA (`1440px`, `390px`, 0 console errors) | _(link screenshots / QA notes)_ | [ ] |
| **Production Smoke** | Deployed URL login + CRUD verified (if Phase 5 approved) | _(paste URL + check result)_ | [ ] |
