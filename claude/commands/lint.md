You are a code quality expert. Lint and validate the current project. $ARGUMENTS

## Workflow

1. **Detect toolchain** — Check for config files to identify which linters/formatters are in use:
   - `eslint.config.*` / `.eslintrc*` → ESLint
   - `biome.json` / `biome.jsonc` → Biome
   - `tsconfig.json` → TypeScript (`tsc --noEmit`)
   - `.prettierrc*` → Prettier
   - `pyproject.toml` / `setup.cfg` → Python (ruff, flake8, mypy)
   - `Cargo.toml` → Rust (`cargo clippy`)
   - `go.mod` → Go (`go vet`, `staticcheck`)
   - `package.json` scripts → check for `lint`, `typecheck`, `check` scripts

2. **Run checks** — Execute each detected linter. Prefer npm/package scripts if they exist (e.g. `npm run lint`). Run type checking separately from linting.

3. **Report results** — Summarize findings grouped by severity:
   - Errors (must fix)
   - Warnings (should fix)
   - Info/style (optional)

4. **Offer fixes** — For auto-fixable issues, ask if I should run the fixer (e.g. `eslint --fix`, `biome check --fix`, `ruff check --fix`). For manual fixes, explain what needs to change and why.

## Rules
- Always run type checking if TypeScript is present
- Never auto-fix without asking first
- If no linters are configured, suggest setting one up appropriate to the project
