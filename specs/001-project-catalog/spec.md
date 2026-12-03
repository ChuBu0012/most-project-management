# Feature Specification: Personal Project Catalog & Context Hub

- **Spec ID**: `001-project-catalog`
- **Status**: Draft (Ready for Implementation)
- **Date**: 2026-12-03
- **Visual Design Reference**: `DESIGN.md` (to be provided by owner; plugged in at Phase 4 via semantic tokens)

---

## 1. Problem Statement & Product Vision

With AI coding agents accelerating development, a solo developer creates and maintains many small-to-medium projects simultaneously (e.g. `most-agents-skill`, `moscode-pad`, `awake`, `dual-todolist`, `vscode-extension (quotadeck)`, `v11_server`). Without a single lightweight hub, projects are easily forgotten, live/repo URLs scatter across bookmarks and terminals, and resuming work requires reconstructing "where I left off."

**Personal Project Catalog & Context Hub** is a single-owner Cloud Web App that gathers all personal projects in one fast, calm catalog—focused on attaching links (Git repos, live web apps, docs, design files), capturing AI/human handoff context, and tracking lightweight next actions without the overhead of GitHub OAuth, API sync, or full Kanban boards.

---

## 2. Goals & Non-Goals

### Goals (v1)
1. **Single-Place Project Catalog**: View all projects at a glance on desktop and mobile with Status, Priority, Tags, and Pinned focus.
2. **Link-First Workflow**: Attach multiple typed links (`repo`, `web`, `docs`, `design`, `other`) per project, auto-normalizing SSH Git URLs (`git@github.com:owner/repo.git` → `https://github.com/owner/repo`) and supporting bulk-pasting multiple URLs.
3. **Instant Context Resume**: Open a Slide-over Drawer from any project to read/edit **Handoff / Context Note** and manage **Next Actions** (1–5 lightweight checklist items) without losing Dashboard context.
4. **Low-Friction Personal Security**: Protect the Cloud Web App with a simple single-owner password login (`.env` hash + signed `HttpOnly` cookie)—no OAuth app setup, no user registration.
5. **Design-System Ready**: Keep visual tokens and UI primitives cleanly decoupled so `DESIGN.md` can be applied in Phase 4 without touching domain logic or APIs.

### Non-Goals (Explicitly Out of Scope for v1)
- GitHub OAuth, GitHub API sync, commit/PR/issue fetching, or repository import pickers.
- Health/Cadence timers (`fresh`/`stale`/`neglected`), "Needs Attention" alerts, or snoozing.
- Multi-user accounts, RBAC, team collaboration, or public sharing.
- Full Kanban boards, sprints, Gantt charts, or activity/check-in history logs.
- External push notifications (Telegram, Discord, Email).

---

## 3. User Stories & Acceptance Criteria

### US-1: Single-Owner Authentication
> As the owner, I want to unlock my private project catalog with a single password on any device so my notes and links stay private without OAuth setup.

**Acceptance Criteria:**
- `AC-1.1`: Visiting `/` without a valid session redirects to `/login`.
- `AC-1.2`: Calling any `/api/projects*` endpoint without a valid session returns `401 Unauthorized`.
- `AC-1.3`: Submitting the correct password sets a signed `HttpOnly`, `SameSite=Lax` (`Secure` in production) session cookie and redirects to `/`.
- `AC-1.4`: Submitting an incorrect password returns `401` with a generic error message; >5 failed attempts per IP within 15 minutes returns `429 Too Many Requests`.
- `AC-1.5`: Clicking Logout clears the session cookie and redirects to `/login`.

### US-2: Dashboard Overview, Pinning & Filtering
> As the owner, I want to see all my projects grouped by Pinned focus, filter them quickly, and switch between Card Grid and Compact List views.

**Acceptance Criteria:**
- `AC-2.1`: Dashboard displays a Status Summary bar showing live counts per status (`idea`, `building`, `maintenance`, `paused`, `archived`).
- `AC-2.2`: Projects with `is_pinned = true` appear in a dedicated **Pinned** section at the top.
- `AC-2.3`: Users can filter projects by Search query (matches name, description, tags, handoff note), Status (compact status pill strip), and Tag, with instant client-side response.
- `AC-2.4`: Users can toggle between **Card Grid** and **Compact List** views.
- `AC-2.5`: Cards display clickable quick-link chips (`repo` / `web`) so the user can open a project's repo or live site in one click without opening the Drawer.

### US-3: Quick Add & Bulk-Paste URLs
> As the owner, I want to add a project manually or paste a list of Git/Web URLs at once so I can catalog existing projects in seconds.

**Acceptance Criteria:**
- `AC-3.1`: Single Add modal creates a project with name, description, status, priority, tags, optional initial Repo/Web links, and optional `is_pinned`.
- `AC-3.2`: Bulk-Paste tab accepts multi-line URLs (including `git@github.com:owner/repo.git`, `ssh://...`, and `https://...`), shows a parsed preview (auto-suggested project name, normalized HTTPS URL, auto-detected kind `repo` vs `web`), allows editing/removing rows before saving, and creates all selected projects in one request.
- `AC-3.3`: Invalid or non-`http:`/`https:` URLs (e.g. `javascript:alert(1)`) are rejected with clear inline validation errors.

### US-4: Slide-over Drawer (Handoff Note, Next Actions, Quick Links)
> As the owner, I want to click any project to open a Slide-over Drawer where I can update my handoff note, manage next actions, and manage links without leaving the Dashboard.

**Acceptance Criteria:**
- `AC-4.1`: Clicking a project card/row opens the Slide-over Drawer in **Read-only** mode; pressing `Esc` or clicking the backdrop closes it.
- `AC-4.2`: Clicking the **Pin** or **Edit (`Pencil`)** icon toggles pinning or switches project details (Name, Description, Status, Tags) into edit mode, persisting via `PATCH /api/projects/[id]` with optimistic UI updates.
- `AC-4.3`: **Handoff / Context Note** renders as read-only text with **Copy** and **Edit (`Pencil`)** icon actions; saving persists to DB and survives page reload.
- `AC-4.4`: **Next Actions** supports quick-add (Enter), toggle done/undone, reorder (up/down), and delete—persisted in DB with optimistic UI.
- `AC-4.5`: **Quick Links** supports adding (`repo`, `web`, `docs`, `design`, `other`), auto-normalizing SSH Git URLs, opening in new tab (`rel="noopener noreferrer"`), and deleting.
- `AC-4.6`: Deleting a project requires confirmation and cascades to its actions and links.

### US-5: `Cmd+K` Quick Switcher
> As the owner, I want to press `Cmd+K` (or `Ctrl+K`) anywhere to jump directly to a project Drawer or trigger common actions.

**Acceptance Criteria:**
- `AC-5.1`: Pressing `Cmd+K` / `Ctrl+K` opens the command palette; `Esc` closes it.
- `AC-5.2`: Typing filters projects by name/tags/status; selecting a project opens its Slide-over Drawer directly.
- `AC-5.3`: Includes quick commands: "Add Project", "Bulk-Paste URLs", "Toggle Grid/List View", and "Logout".

---

## 4. Functional Requirements Summary

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| `FR-001` | Single-owner password auth (`scrypt` + `timingSafeEqual` + `jose` HS256 cookie + rate limit) | Must |
| `FR-002` | Project CRUD (`name`, `slug`, `description`, `status`, `priority`, `tags[]`, `is_pinned`, `handoff_note`) | Must |
| `FR-003` | Quick Links CRUD (`label`, `url`, `kind: repo\|web\|docs\|design\|other`) with SSH→HTTPS normalization & `http(s)` validation | Must |
| `FR-004` | Bulk-Paste URLs endpoint & preview UI | Must |
| `FR-005` | Next Actions mini checklist CRUD + ordering (`position`) | Must |
| `FR-006` | Dashboard with Status Summary, Pinned section, Filters, and Grid/List view toggle | Must |
| `FR-007` | Slide-over Drawer with debounced Handoff Note auto-save & optimistic updates | Must |
| `FR-008` | `Cmd+K` Quick Switcher (`cmdk`) | Must |
| `FR-009` | Semantic CSS token seam (`src/styles/tokens.css`) ready for `DESIGN.md` | Must |

---

## 5. Edge Cases & Security Boundaries

- **Duplicate slugs**: Auto-disambiguate slug on create/bulk import (e.g. `awake`, `awake-2`) so bulk paste never crashes on collisions.
- **Malformed/malicious URLs**: Reject `javascript:`, `data:`, `file:` schemes on both client and server Zod schemas.
- **SSH URL variants**: Handle `git@github.com:user/repo.git`, `git@gitlab.com:group/sub/repo.git`, and `ssh://git@github.com/user/repo.git`.
- **Empty states**: Show helpful onboarding empty state when 0 projects exist (with buttons for Single Add and Bulk-Paste).
- **Session expiry**: Any `401` API response redirects cleanly to `/login`.

---

## 6. Completion Evidence Standard

No requirement or user story may be marked complete without verifiable **Completion Evidence** as defined in [`tasks.md`](./tasks.md#agent-completion-evidence-protocol). Every phase must pass its Verification Gate before the next phase starts, and final delivery must include a completed `EVIDENCE.md` report with real command outputs and check results.
