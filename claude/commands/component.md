---
description: Scaffold a new component in the repo's shared UI package, following its design-system conventions
argument-hint: <component-name> [shadcn-source]
allowed-tools: Read, Grep, Glob, Edit, Write, Bash(npm *), Bash(npx *), Bash(pnpm *), Bash(ls *)
---

Scaffold a new UI component in this repo's shared design system (Finn: `packages/ui`, published as `@finn/ui`).

Before writing anything:
1. Read the repo's AGENTS.md/CLAUDE.md and study 2–3 sibling components in the UI package — copy their exports, props, types, and styling patterns exactly.
2. If a `components.json` exists, respect its config (Finn: new-york style, zinc base, CSS variables, lucide icons).

Steps:
1. Get the base primitive from the source of truth, not from memory: if a shadcn source is given (or ui.shadcn.com has the primitive), run `npx shadcn@latest add <component>` into the repo's component location or a temp dir, then adapt.
2. Adapt to the repo's design system:
   - No hardcoded colors, radii, or spacing — use existing tokens / CSS variables.
   - Match the package's export style exactly (Finn: per-file exports, no barrel).
   - Match sibling components' props/variants API — extend, don't reinvent.
3. Add a colocated Storybook story mirroring the existing stories: controls for every prop, one story per meaningful state.
4. Run the package's checks (typecheck, tests, lint) and fix what breaks before reporting done.

Name: $1
Shadcn source (optional): $2

Report: files created, token/prop decisions, check results.
