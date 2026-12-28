# Dotfiles

Dev environment setup for macOS. One command to go from a fresh machine to a fully configured dev environment with modern CLI tools, Claude Code, and Personal/Work separation.

## Install

```sh
git clone <repo-url> ~/dotfiles
cd ~/dotfiles
./bootstrap.sh
```

## MDM Deployment

If GUI apps are managed by MDM, skip cask installation:

```sh
./bootstrap.sh --no-casks
```

Other flags:

| Flag | What it skips |
|------|--------------|
| `--no-casks` | GUI app installation (OrbStack, VS Code, Raycast, Ghostty) |
| `--no-claude` | Claude Code settings, hooks, skills, commands |
| `--no-docker` | Docker image pulls |
| `--link-only` | Only symlink configs — no installs at all |

## What's Included

**Shell**: zsh + zinit + starship (Catppuccin Mocha theme)

**CLI tools**: bat, btop, dap, direnv, eza, fd, fzf, gh, git-delta, herdr, httpie, hunk, lazygit, mise, ripgrep, zoxide

**Git**: delta diffs, Personal/Work identity via `includeIf`, worktree helpers (`wt`, `wta`, `wtcd`, `wtrm`) using sibling `<repo>-<branch>` dirs

**Claude Code**: 9 MCP servers, safety hooks, custom slash commands (/lint, /architecture, /nextjs), UI UX Pro Max skill, agent skills from mattpocock/skills + vercel-labs/skills (also linked for opencode and kimi-code)

## Structure

```
dotfiles/
  bootstrap.sh          # Main install script
  Brewfile              # Homebrew packages + casks
  envrc.template        # Template for .envrc files
  shell/
    zshrc               # -> ~/.zshrc
  config/
    starship.toml       # -> ~/.config/starship.toml
  git/
    gitconfig           # -> ~/.gitconfig
    gitconfig-personal  # -> ~/.gitconfig-personal
    gitconfig-work      # -> ~/.gitconfig-work
  claude/
    settings.json       # copied to ~/.claude/settings.json (add per-machine context there)
    settings.local.json # -> ~/.claude/settings.local.json
    AGENTS.md           # -> ~/.claude/CLAUDE.md + ~/AGENTS.md (global agent instructions)
    hooks/              # -> ~/.claude/hooks/
    commands/           # -> ~/.claude/commands/
```

All configs are symlinked — edit them in this repo, changes apply immediately.

## After Install

1. Fill in API keys: global/machine secrets in `~/.zshrc.local` (created by bootstrap, never committed), per-context ones in `~/Documents/Personal/.envrc` and `~/Documents/DCWT/.envrc`
2. Update work email in `~/.gitconfig-work`
3. Run `gh auth login`
4. Open a new terminal
