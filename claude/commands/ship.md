---
description: Run checks, then commit and push the current branch
argument-hint: [commit-message]
allowed-tools: Read, Grep, Glob, Bash(git *), Bash(npm *), Bash(npx *), Bash(pnpm *)
---

Ship the current branch: checks → commit → push.

1. Read the repo's AGENTS.md first — if it defines a ship/review workflow, follow that instead of this generic one.
2. Review what's changing: `git status` and `git diff` (staged and unstaged). If anything looks like a secret (.env contents, keys, tokens), STOP and flag it — do not commit.
3. Run the repo's checks and fix failures before committing:
   - Root scripts named check / lint / typecheck / test, using the repo's own package manager (Finn = npm, brand = pnpm — never mix).
   - In Finn, also run `npm run check:diff` (semantic-lint review-gate, docs-drift, copy checks).
4. Stage intentionally (`git add` with specific paths) and commit with a short imperative subject. No AI co-author trailers unless I ask.
5. Push with `git push` (or `-u origin <branch>` for a new branch). Never force-push main/master; anywhere else only `--force-with-lease`, and only if I explicitly asked.
6. If a pre-push hook fails, fix the cause and retry — never bypass with `--no-verify`.

Report: checks run (pass/fail), commit hash, push result.

Commit message (if given): $ARGUMENTS
