# Project Memory — Personal Project Catalog

## Core Decisions (Locked)
- **Role**: Personal Project Catalog & Context Hub (no GitHub OAuth, no GitHub API sync, no Health/Cadence timers).
- **Auth**: Single-owner password login via `APP_PASSWORD_HASH` (`scrypt:<salt_hex>:<hash_hex>`) + `timingSafeEqual` + `jose` HS256 `HttpOnly` cookie (`SESSION_SECRET`).
- **Database**: Neon Serverless Postgres + Drizzle ORM with 3 tables (`projects`, `project_actions`, `project_links`).
- **Design System**: ElysiaJS (`DESIGN.md`) — warm `mauve` OKLCH neutral scale, rose-pink/violet/cyan gradients, `.ray` aurora hero, `.clicky` micro-interactions, `Inter` + `Geist Mono`, light/dark theme support.
- **Package Manager**: `bun` (`bun 1.3.1`).
