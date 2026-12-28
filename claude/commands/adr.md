---
description: Record a new Architecture Decision Record in the repo's ADR format
argument-hint: <decision-title>
allowed-tools: Read, Grep, Glob, Edit, Write, Bash(ls *), Bash(date *)
---

Record a new ADR following this repo's existing house style.

1. Find the ADR directory (commonly `docs/adr/` or `docs/adrs/`) and read one recent ADR to copy the format. Finn and brand use:
   - `# NNNN — Title`
   - `**Status:** accepted · YYYY-MM-DD`
   - `## Decision` / `## Why` / `## Consequences`
2. Pick the next number: highest existing number + 1, zero-padded to 4 digits.
3. Write `NNNN-<slug>.md`:
   - **Decision** — what was decided, at code level (mechanism, not intention).
   - **Why** — the constraint or trade-off that forced it. Name the alternatives considered and why they lost.
   - **Consequences** — what this makes easy, and what it makes hard, going forward.
4. If the ADR directory has an index/README, add the new entry in the same format.
5. Keep it under ~60 lines. If the reasoning doesn't fit, it's probably more than one decision — split it.

Title: $ARGUMENTS
