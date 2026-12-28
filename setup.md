# Dev Environment Setup — What, Why, and How

This document summarizes the complete development environment built across a single session. It explains every decision, what was added, why it matters, and how it all fits together.

---

## The Problem

Starting from a clean macOS machine with no standardized tooling, no separation between personal and work projects, and a blank Claude Code setup. The goal was to build a professional, reproducible dev environment that:

- Works identically on any new machine (one-command install)
- Cleanly separates personal and work contexts (credentials, git identity, prompt indicators)
- Gives Claude Code full access to infrastructure (databases, cloud, GitHub, error tracking)
- Enforces code quality and safety automatically
- Can be shared across a team via MDM

---

## 1. CLI Tooling (Brewfile)

**Why:** Modern CLI tools are faster, more ergonomic, and give better output than their Unix defaults. A Brewfile makes the full set reproducible.

**What was added:**

| Tool | Replaces | Why it matters |
|------|----------|---------------|
| bat | cat | Syntax highlighting makes reading code in the terminal actually useful |
| eza | ls | Git status, icons, and tree view at a glance |
| fd | find | 5x faster, sane defaults, regex support |
| ripgrep | grep | Searches entire codebases in milliseconds. Also used by Claude Code internally |
| fzf | — | Fuzzy finding for history (Ctrl+R), files (Ctrl+T), and directories (Alt+C) |
| zoxide | cd | Learns your most-used directories. `z proj` jumps to ~/Documents/Work/project |
| git-delta | diff | Side-by-side diffs with syntax highlighting. Makes code review in terminal viable |
| lazygit | — | Full git workflow without leaving the terminal |
| httpie | curl | Human-readable HTTP requests for API testing |
| btop | top/htop | Rich process monitor with CPU, memory, disk, network in one view |
| gh | — | GitHub CLI. Claude Code uses this for PRs, issues, and CI checks |
| dap | — | Debug Adapter Protocol CLI. Step-through debugging for Python, Node, Go, Rust |
| direnv | — | Auto-loads environment variables per directory. Powers the Personal/Work split |
| mise | nvm/pyenv | Single tool to manage Node, Python, and other runtime versions |
| starship | — | Fast, customizable prompt with git, language, and context information |

**Casks (GUI apps):** OrbStack (Docker), Ghostty (terminal), Raycast (launcher), VS Code

**Outcome:** `brew bundle --file=Brewfile` installs everything. `brew.md` documents every tool with usage examples.

---

## 2. Personal / Work Separation

**Why:** Using the same machine for personal and work projects creates risk — wrong git email on a commit, wrong API key hitting production, personal credentials leaking into work repos. The separation needs to be automatic, not something you remember to switch.

**What was built:**

### direnv (.envrc files)
Two `.envrc` files — one in `~/Documents/Personal/`, one in `~/Documents/Work/`. When you `cd` into either directory, direnv automatically loads the right environment variables (API keys, database URIs, tokens). When you leave, they unload.

This means every tool that reads env vars (Claude Code, MCP servers, CLIs) automatically uses the right credentials for the context you're in.

### Git identity (includeIf)
`~/.gitconfig` uses `includeIf` to load different configs based on directory:
- Repos under `~/Documents/Personal/` → personal name and email
- Repos under `~/Documents/Work/` → work name and email

No more accidentally committing with the wrong identity.

### Starship prompt (context badge)
The prompt shows a visual badge — `personal` or `work` — so you always know which context you're in at a glance. The directory path also substitutes `Documents/Personal` → `personal` and `Documents/Work` → `work` for cleaner display.

**Outcome:** Zero-effort context switching. `cd` into a directory and everything adapts — credentials, git identity, and visual indicator.

---

## 3. Shell Configuration (.zshrc)

**Why:** A well-configured shell eliminates repetitive typing and surfaces useful information automatically.

**What's configured:**

- **Zinit** plugin manager with turbo-loading for fast startup
- **Plugins:** syntax highlighting, autosuggestions, completions, history substring search
- **50k line history** with deduplication, timestamps, and cross-session sharing
- **Aliases:** 40+ shortcuts for git, npm, navigation, and file operations
- **fzf** integration with Catppuccin Mocha colors and fd as the default search backend
- **zoxide** replacing cd with smart directory jumping
- **SSH agent** auto-start with Apple Keychain integration
- **Delta** auto-configured as git pager with side-by-side diffs
- **direnv** hook for automatic env var loading
- **Starship** context function that sets Personal/Work badge on directory change
- **`code` aliased to `zed`** for editor opening

**Outcome:** Fast shell startup, consistent theming (Catppuccin Mocha everywhere), and minimal typing for common operations.

---

## 4. Starship Prompt (starship.toml)

**Why:** Your prompt is the most-seen piece of UI in your workflow. It should tell you what you need without clutter.

**What it shows:**

- Context badge (Personal / Work) in mauve
- Directory with smart substitutions
- Git branch + detailed status (ahead/behind/modified/staged/untracked counts)
- Language versions (Node, Python, Rust, Go) — only when relevant files are present
- Docker context and Terraform workspace
- Command duration (for commands over 2 seconds)

**Theme:** Full Catppuccin Mocha color palette matching bat, fzf, and delta.

**Outcome:** At a glance you know: where you are, which context, what branch, what's changed, and what's running.

---

## 5. MCP Servers (Claude Code)

**Why:** MCP servers give Claude Code direct access to your infrastructure. Instead of copy-pasting database queries, error logs, or API responses, Claude can query them directly and act on the results.

**9 servers configured:**

| Server | What it does | Why it matters |
|--------|-------------|---------------|
| **Postgres** (CrystalDBA) | Query databases, analyze health, suggest indexes, explain query plans | Debug data issues and optimize queries without leaving Claude |
| **Redis** | Inspect keys, run commands, monitor cache | Diagnose caching issues directly |
| **GitHub** | PRs, issues, actions, repo operations | Full GitHub workflow from Claude — create PRs, check CI, comment on issues |
| **Sentry** | Pull errors, stack traces, breadcrumbs | Paste an error, Claude pulls full context from Sentry and fixes it |
| **Cloudflare** | Workers, DNS, Pages management | Deploy and configure edge infrastructure |
| **DigitalOcean** | Droplets, Spaces, databases, App Platform | Manage cloud infrastructure (chosen over AWS — matches existing stack) |
| **Docker** | Container management via MCP gateway | Manage running containers through Claude |
| **Exa** | AI-native web search | Search for docs, libraries, and solutions without leaving Claude |
| **Firecrawl** | Web scraping and site crawling | Extract structured data from documentation sites and web pages |

**Architecture:** All credentials are env vars in `.envrc` files. direnv loads the right ones per directory. MCP servers pick them up automatically. Personal projects hit personal infrastructure, work projects hit work infrastructure.

**Postgres is read-only by default** (`--access-mode=restricted`). Override per-project with `--access-mode=unrestricted` when needed.

**Outcome:** Claude Code can see and interact with your full infrastructure stack, with credentials that automatically match the context you're working in.

---

## 6. Skills (Claude Code)

**Why:** Skills teach Claude specialized knowledge and workflows. Without them, Claude starts generic. With them, it has opinionated, validated approaches for common tasks.

### Global Skills (`~/.claude/skills/`)

| Skill | What it does |
|-------|-------------|
| **UI UX Pro Max** | Design intelligence — 67 UI styles, 161 color palettes, 57 font pairings. Auto-activates when you ask for UI/UX work. Prevents generic "AI slop" aesthetics. |
| **Planning with Files** | Creates persistent planning files (task_plan.md, findings.md, progress.md) for complex tasks. Plans survive across sessions. Anyone can see what was planned and why. |
| **Clean Architecture** | Enforces SOLID principles, dependency direction, layer separation. Flags anti-patterns (god objects, circular deps, leaky abstractions). Includes Next.js-specific guidance. |

### Custom Slash Commands (`~/.claude/commands/`)

| Command | What it does |
|---------|-------------|
| `/plan` | Start file-based planning for a complex task |
| `/start` | Resume work from an existing plan |
| `/status` | Check planning progress at a glance |
| `/lint` | Auto-detect project linters, run them, report issues, offer fixes |
| `/architecture` | Review or design system architecture, generate Mermaid diagrams |
| `/nextjs` | Vercel best practices — App Router, Server Components, caching, ISR, metadata |

### Per-Project Template
A customizable architecture template (`project-architecture-template.md`) that you drop into any repo's `.claude/skills/` to define that project's specific conventions, boundaries, and patterns.

**Outcome:** Claude has specialized knowledge for design, planning, architecture, and your tech stack. The planning skill creates visible artifacts so team members can see and continue each other's work.

---

## 7. Safety Hooks (Claude Code)

**Why:** Claude Code can execute arbitrary shell commands. Broad permissions are ergonomic but need guardrails. Safety hooks run before every tool use and block dangerous operations automatically.

### block-dangerous-commands.js (level: high)
Blocks before execution:
- `rm -rf ~/`, `rm /`, system directories, fork bombs
- `curl | sh` (piped script execution — RCE risk)
- `git push --force` to main/master (data loss)
- `git reset --hard`, `git clean -f` (uncommitted work loss)
- `chmod 777` (insecure permissions)
- Docker volume deletion (data loss)
- Reading `.env` files, echoing secret variables

### protect-secrets.js (level: high)
Blocks reading, editing, writing, or exfiltrating:
- `.env` and `.envrc` files (secrets)
- SSH keys, AWS/GCP/Azure credentials, `.pem`/`.key` files
- `.pgpass`, `.npmrc`, `.netrc` (credential stores)
- Exfiltration via curl, scp, rsync, netcat
- Copying or moving secret files

Allowlists `.env.example` and `.env.template` so scaffolding still works.

Both hooks log blocked attempts to `~/.claude/hooks-logs/` as daily JSONL files for auditing.

**Outcome:** Broad permissions for speed, with automatic protection against destructive commands and secret exposure. Logs everything that gets blocked.

---

## 8. Permissions (Claude Code)

**Why:** Claude Code prompts for approval on every tool use by default. For common, safe operations this creates unnecessary friction. With safety hooks as a backstop, most dev commands can be pre-approved.

**What's allowed:**
- All file operations (Read, Edit, Write, Glob, Grep)
- Git, GitHub CLI, npm/npx/pnpm/yarn/bun, Node, mise, Docker, Brew
- Shell basics (ls, cat, find, mkdir, cp, mv, head, tail, diff, sort, curl, jq)
- Python, pip, pipx, uvx
- Linters (tsc, eslint, biome, prettier)
- Debugging (dap)

**What still requires approval:**
- `rm` (intentionally excluded — extra click for deletion is cheap insurance)
- `sudo` anything
- `ssh`, `scp`, `rsync`
- `kill`, `pkill`
- Any command not in the list

**Outcome:** Smooth workflow for 95% of operations. Manual approval only for destructive or sensitive commands. Safety hooks catch anything that slips through.

---

## 9. Dotfiles Repository

**Why:** All of this configuration is useless if it lives on one machine. A dotfiles repo makes it reproducible and shareable.

**Structure:**
```
~/Documents/dotfiles/
  bootstrap.sh                    # One-command install
  Brewfile                        # All packages
  envrc.template                  # .envrc template (no real secrets)
  README.md                       # Setup docs
  shell/zshrc                     # -> ~/.zshrc
  config/starship.toml            # -> ~/.config/starship.toml
  git/gitconfig                   # -> ~/.gitconfig
  git/gitconfig-personal          # -> ~/.gitconfig-personal
  git/gitconfig-work              # -> ~/.gitconfig-work
  claude/settings.json            # copied to ~/.claude/settings.json (per-machine context added there)
  claude/settings.local.json      # -> ~/.claude/settings.local.json
  claude/hooks/                   # -> ~/.claude/hooks/
  claude/commands/                # -> ~/.claude/commands/
  claude/project-architecture-template.md
```

**bootstrap.sh** handles everything:
1. Installs Homebrew (if needed)
2. Runs `brew bundle` for all packages + casks
3. Installs zinit
4. Symlinks all config files (backs up existing ones)
5. Creates directory structure + .envrc templates
6. Configures Claude Code (settings, hooks, commands, skills)
7. Pulls Docker images
8. Runs direnv allow

**MDM-friendly flags:**
- `--no-casks` — skip GUI apps (MDM handles those)
- `--no-claude` — skip Claude Code configuration
- `--no-docker` — skip Docker image pulls
- `--link-only` — only symlink configs, no installs

**All configs are symlinked**, not copied. Edit them in the dotfiles repo, changes apply immediately everywhere.

**Outcome:** Clone the repo, run one command, fill in API keys. Full environment in minutes. Share with the team — everyone gets the same baseline.

---

## 10. Memory (Claude Code)

**Why:** Without memory, every Claude Code session starts from scratch. Memory persists context across conversations so Claude already knows your setup, preferences, and stack.

**4 memories saved:**
- **User profile** — dev experience, work style, Personal/Work separation
- **Tech stack** — Next.js, Vercel, DigitalOcean, Postgres, Redis, OrbStack, Catppuccin Mocha
- **CLI and tooling** — zsh/starship/direnv setup, modern CLI tools, git identity split
- **Claude Code config** — MCP servers, skills, safety hooks, permissions

Stored globally so they apply in both Personal and Work contexts.

**Outcome:** Future sessions start with full context about who you are and how your environment is configured.

---

## Still TODO

- [ ] Global CLAUDE.md — define communication and coding preferences
- [ ] SSH commit signing — separate keys for Personal and Work
- [ ] PostToolUse hooks — auto-format code after edits
- [ ] Project templates — starter `.claude/` directory for new repos
- [ ] Git init the dotfiles repo and push to GitHub

---

## File Map

| File | Location | Purpose |
|------|----------|---------|
| Brewfile | ~/Documents/Personal/ | Package manifest |
| brew.md | ~/Documents/Personal/ | Tool documentation |
| .envrc | ~/Documents/Personal/ | Personal API keys |
| .envrc | ~/Documents/Work/ | Work API keys |
| .zshrc | ~/ | Shell configuration |
| starship.toml | ~/.config/ | Prompt theme |
| .gitconfig | ~/ | Git config with includeIf |
| .gitconfig-personal | ~/ | Personal git identity |
| .gitconfig-work | ~/ | Work git identity |
| settings.json | ~/.claude/ | MCP server configuration |
| settings.local.json | ~/.claude/ | Permissions and hooks |
| block-dangerous-commands.js | ~/.claude/hooks/ | Safety hook — destructive commands |
| protect-secrets.js | ~/.claude/hooks/ | Safety hook — secret protection |
| ui-ux-pro-max/ | ~/.claude/skills/ | Design intelligence skill |
| planning-with-files/ | ~/.claude/skills/ | File-based planning skill |
| clean-architecture/ | ~/.claude/skills/ | Architecture enforcement skill |
| architecture.md | ~/.claude/commands/ | /architecture slash command |
| lint.md | ~/.claude/commands/ | /lint slash command |
| nextjs.md | ~/.claude/commands/ | /nextjs slash command |
| plan.md | ~/.claude/commands/ | /plan slash command |
| start.md | ~/.claude/commands/ | /start slash command |
| status.md | ~/.claude/commands/ | /status slash command |
| bootstrap.sh | ~/Documents/dotfiles/ | One-command install script |
| envrc.template | ~/Documents/dotfiles/ | .envrc template for new setups |
| project-architecture-template.md | ~/Documents/dotfiles/claude/ | Per-project architecture template |
| MEMORY.md | ~/.claude/projects/.../ | Memory index |
