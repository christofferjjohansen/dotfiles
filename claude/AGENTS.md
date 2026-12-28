# Global Agent Instructions

Christoffer Johansen's cross-project defaults. Read by Claude Code (via `~/.claude/CLAUDE.md`) and any
AGENTS.md-aware tool (via `~/AGENTS.md`). A repo-level AGENTS.md/CLAUDE.md always overrides this file.

## Context

- Solo dev. Work lives in `~/Documents/DCWT` (GitHub org: dotcomwastaken — Finn, a budgeting app; brand site).
  Personal projects in `~/Documents/Personal`.
- Core stack: TypeScript (strict), React, Vite, TanStack, Tailwind v4 + CSS variables, shadcn/ui
  (new-york, zinc), Hono, Drizzle + Postgres, Cloudflare Workers/Pages, Fly.io, Astro for content sites.

## Working style

- Read the repo's AGENTS.md/READMEs before proposing changes. Match existing patterns over introducing new ones.
- Package manager: follow the repo's lockfile / `packageManager` field (Finn = npm workspaces, brand = pnpm). Never mix within a repo.
- Minimal, in-style diffs. Don't refactor adjacent code unasked. Don't add comments the code doesn't need.
- Prefer design tokens over raw values; never hardcode colors.

## Git

- Short imperative commit subjects. No AI co-author attribution unless I ask.
- Never commit secrets, `.env` files, or credentials — no exceptions.
- Never force-push main/master. Anywhere else, only `--force-with-lease`, and only when explicitly asked.

## Definition of done

- The repo's own checks pass (typecheck, lint, tests). In Finn, `npm run check:diff` (semantic-lint) must pass before pushing.
- In Finn specifically: apps import from `packages/`, never app-to-app — see its AGENTS.md for the full rules.

## Communication

- Be concise. Show diffs and results, not essays. Flag risks in one line instead of over-explaining.
