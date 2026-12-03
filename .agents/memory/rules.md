# Project Rules — Personal Project Catalog

1. **URL Safety**: Normalize and validate all user-supplied URLs through `src/domain/url-normalizer.ts` (`http:` / `https:` only; convert `git@github.com:owner/repo.git` to `https://github.com/owner/repo`).
2. **Auth Guard**: Every protected route handler starts with `requireSession()`. Never log or expose `APP_PASSWORD_HASH` or `SESSION_SECRET`.
3. **Design Tokens**: Keep `src/features/*` free of hardcoded colors; consume semantic CSS variables from `src/styles/tokens.css` and `src/components/ui/*`.
4. **Evidence Gate**: Never claim completion without running `bun run typecheck`, `bun run test`, and `bun run build` after the final edit and recording outputs in `specs/001-project-catalog/EVIDENCE.md`.
