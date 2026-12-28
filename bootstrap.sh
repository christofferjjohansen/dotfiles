#!/usr/bin/env bash
set -euo pipefail

# ─── Dotfiles Bootstrap ──────────────────────────────────────────
# Single-command setup for a fresh macOS machine.
# Designed to be MDM-friendly — skips what's already installed,
# never overwrites without asking, works with managed Macs.
#
# Usage:
#   git clone <repo-url> ~/dotfiles
#   cd ~/dotfiles
#   ./bootstrap.sh
#
# Options:
#   --no-casks     Skip GUI app installation (useful if MDM handles apps)
#   --no-claude    Skip Claude Code configuration
#   --no-docker    Skip Docker image pulls
#   --link-only    Only symlink configs, skip installs
# ──────────────────────────────────────────────────────────────────

DOTFILES_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKIP_CASKS=false
SKIP_CLAUDE=false
SKIP_DOCKER=false
LINK_ONLY=false

for arg in "$@"; do
  case "$arg" in
    --no-casks)  SKIP_CASKS=true ;;
    --no-claude) SKIP_CLAUDE=true ;;
    --no-docker) SKIP_DOCKER=true ;;
    --link-only) LINK_ONLY=true ;;
  esac
done

# ─── Helpers ─────────────────────────────────────────────────────

info()    { printf "\033[1;34m[info]\033[0m  %s\n" "$1"; }
success() { printf "\033[1;32m[ok]\033[0m    %s\n" "$1"; }
warn()    { printf "\033[1;33m[warn]\033[0m  %s\n" "$1"; }
step()    { printf "\n\033[1;37m── %s ──\033[0m\n" "$1"; }

link_file() {
  local src="$1" dst="$2"
  if [ -L "$dst" ]; then
    # Already a symlink — update it (-n: don't descend into a linked directory)
    ln -sfn "$src" "$dst"
    success "linked $dst"
  elif [ -f "$dst" ]; then
    warn "$dst exists (not a symlink). Backing up to ${dst}.bak"
    mv "$dst" "${dst}.bak"
    ln -s "$src" "$dst"
    success "linked $dst (original backed up)"
  else
    mkdir -p "$(dirname "$dst")"
    ln -s "$src" "$dst"
    success "linked $dst"
  fi
}

# ─── 1. Homebrew ─────────────────────────────────────────────────

if [ "$LINK_ONLY" = false ]; then
  step "Homebrew"
  if ! command -v brew &>/dev/null; then
    info "Installing Homebrew..."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    # Add to path for this session
    eval "$(/opt/homebrew/bin/brew shellenv)"
    success "Homebrew installed"
  else
    success "Homebrew already installed"
  fi

  step "Packages"
  if [ "$SKIP_CASKS" = true ]; then
    info "Installing formulae only (--no-casks)..."
    brew bundle --file="$DOTFILES_DIR/Brewfile" --formula
  else
    info "Installing formulae + casks..."
    brew bundle --file="$DOTFILES_DIR/Brewfile"
  fi
  success "Packages installed"
fi

# ─── 2. Zinit ────────────────────────────────────────────────────

if [ "$LINK_ONLY" = false ]; then
  step "Zinit (zsh plugin manager)"
  ZINIT_HOME="${HOME}/.local/share/zinit/zinit.git"
  if [ ! -d "$ZINIT_HOME" ]; then
    info "Installing zinit..."
    bash -c "$(curl --fail --show-error --silent --location https://raw.githubusercontent.com/zdharma-continuum/zinit/HEAD/scripts/install.sh)" -- --no-modify-zshrc
    success "Zinit installed"
  else
    success "Zinit already installed"
  fi
fi

# ─── 3. Symlink shell configs ───────────────────────────────────

step "Shell configs"
link_file "$DOTFILES_DIR/shell/zshrc" "$HOME/.zshrc"

mkdir -p "$HOME/.config"
link_file "$DOTFILES_DIR/config/starship.toml" "$HOME/.config/starship.toml"

mkdir -p "$HOME/.config/ghostty"
link_file "$DOTFILES_DIR/config/ghostty/config" "$HOME/.config/ghostty/config"

# Local overrides for secrets / machine-specific env (untracked, private)
if [ ! -f "$HOME/.zshrc.local" ]; then
  cat > "$HOME/.zshrc.local" <<'EOF'
# ~/.zshrc.local — untracked machine-specific env (keep chmod 600)
# Sourced from ~/.zshrc at the end. Never commit or sync this file.

# Example: GLM (Z.AI) backend for Claude Code
# export ANTHROPIC_BASE_URL="https://api.z.ai/api/anthropic"
# export ANTHROPIC_AUTH_TOKEN="your-glm-api-key"
# export API_TIMEOUT_MS=3000000
EOF
  chmod 600 "$HOME/.zshrc.local"
  success "Created ~/.zshrc.local (600)"
else
  success "~/.zshrc.local already exists"
fi

# ─── 4. Git configs ─────────────────────────────────────────────

step "Git configs"
link_file "$DOTFILES_DIR/git/gitconfig" "$HOME/.gitconfig"
link_file "$DOTFILES_DIR/git/gitconfig-personal" "$HOME/.gitconfig-personal"
link_file "$DOTFILES_DIR/git/gitconfig-work" "$HOME/.gitconfig-work"

# ─── 5. Directory structure ─────────────────────────────────────

step "Directory structure"
mkdir -p "$HOME/Documents/Personal" "$HOME/Documents/DCWT"
success "Created ~/Documents/Personal and ~/Documents/DCWT"

# Create .envrc templates if they don't exist
for ctx in Personal DCWT; do
  envrc="$HOME/Documents/$ctx/.envrc"
  if [ ! -f "$envrc" ]; then
    cp "$DOTFILES_DIR/envrc.template" "$envrc"
    sed -i '' "s/{{CONTEXT}}/$ctx/g" "$envrc"
    success "Created $envrc from template"
  else
    warn "$envrc already exists, skipping"
  fi
done

# ─── 6. CLI shims ────────────────────────────────────────────────

step "CLI shims"
mkdir -p "$HOME/.local/bin"

# VS Code 'code' command (cask doesn't install it)
VSCODE_BIN="/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code"
if [ -e "$VSCODE_BIN" ]; then
  ln -sf "$VSCODE_BIN" "$HOME/.local/bin/code"
  success "linked code -> VS Code CLI"
else
  warn "VS Code not installed, skipping code shim"
fi

# ─── 7. Claude Code ─────────────────────────────────────────────

if [ "$SKIP_CLAUDE" = false ]; then
  step "Claude Code"

  # CLI itself — npm global, lands in /opt/homebrew/bin alongside brew node
  if [ "$LINK_ONLY" = false ]; then
    if command -v claude &>/dev/null; then
      success "claude already installed"
    elif command -v npm &>/dev/null; then
      info "Installing Claude Code..."
      npm install -g @anthropic-ai/claude-code
      success "Claude Code installed"
    else
      warn "npm not found, skipping Claude Code install"
    fi
  fi

  # Settings
  mkdir -p "$HOME/.claude"
  # Copied, not linked: each machine adds its own project context (autoMode.environment)
  if [ -e "$HOME/.claude/settings.json" ]; then
    success "$HOME/.claude/settings.json exists, leaving it alone"
  else
    cp "$DOTFILES_DIR/claude/settings.json" "$HOME/.claude/settings.json"
    success "copied $HOME/.claude/settings.json"
  fi
  link_file "$DOTFILES_DIR/claude/settings.local.json" "$HOME/.claude/settings.local.json"

  # Global agent instructions — one canonical AGENTS.md, symlinked under both conventions
  link_file "$DOTFILES_DIR/claude/AGENTS.md" "$HOME/.claude/CLAUDE.md"
  link_file "$DOTFILES_DIR/claude/AGENTS.md" "$HOME/AGENTS.md"

  # Hooks
  mkdir -p "$HOME/.claude/hooks"
  for hook in "$DOTFILES_DIR"/claude/hooks/*.js; do
    [ -f "$hook" ] && link_file "$hook" "$HOME/.claude/hooks/$(basename "$hook")"
  done

  # Custom commands
  mkdir -p "$HOME/.claude/commands"
  for cmd in "$DOTFILES_DIR"/claude/commands/*.md; do
    [ -f "$cmd" ] && link_file "$cmd" "$HOME/.claude/commands/$(basename "$cmd")"
  done

  # Skills (UI UX Pro Max)
  if command -v uipro &>/dev/null; then
    success "uipro-cli already installed"
  elif command -v npm &>/dev/null; then
    info "Installing uipro-cli..."
    npm install -g uipro-cli
    success "uipro-cli installed"
  else
    warn "npm not found, skipping uipro-cli"
  fi

  # Agent skills — installed from GitHub via the skills CLI (lock: ~/.agents/.skill-lock.json)
  if command -v npx &>/dev/null; then
    info "Installing agent skills..."
    SKILL_AGENTS=(claude-code opencode kimi-code-cli)
    npx -y skills@latest add mattpocock/skills -g -y -a "${SKILL_AGENTS[@]}" -s \
      codebase-design domain-modeling grill-with-docs grilling improve-codebase-architecture \
      prototype retro tdd to-spec to-tickets triage wait-what wayfinder writing-for-agents \
      || warn "mattpocock/skills install failed"
    npx -y skills@latest add vercel-labs/skills -g -y -a "${SKILL_AGENTS[@]}" -s find-skills \
      || warn "vercel-labs/skills install failed"
    success "Agent skills installed"
  else
    warn "npx not found, skipping agent skills"
  fi

  # hunk ships its own review skill
  if command -v brew &>/dev/null && [ -d "$(brew --prefix)/opt/hunk/libexec/skills/hunk-review" ]; then
    mkdir -p "$HOME/.claude/skills"
    link_file "$(brew --prefix)/opt/hunk/libexec/skills/hunk-review" "$HOME/.claude/skills/hunk-review"
  fi

  success "Claude Code configured"
fi

# ─── 8. Docker images ─────────────────────────────────────────────

if [ "$SKIP_DOCKER" = false ] && command -v docker &>/dev/null; then
  step "Docker images"
  info "Pulling MCP server images..."
  docker pull crystaldba/postgres-mcp &
  docker pull ghcr.io/github/github-mcp-server &
  wait
  success "Docker images pulled"
elif [ "$SKIP_DOCKER" = false ]; then
  warn "Docker not found. Install OrbStack and re-run, or run: docker pull crystaldba/postgres-mcp && docker pull ghcr.io/github/github-mcp-server"
fi

# ─── 9. direnv allow ────────────────────────────────────────────

step "direnv"
if command -v direnv &>/dev/null; then
  for ctx in Personal DCWT; do
    envrc="$HOME/Documents/$ctx/.envrc"
    if [ -f "$envrc" ]; then
      direnv allow "$HOME/Documents/$ctx"
      success "Allowed $envrc"
    fi
  done
else
  warn "direnv not found. Restart your shell and run: direnv allow ~/Documents/Personal && direnv allow ~/Documents/DCWT"
fi

# ─── Done ────────────────────────────────────────────────────────

step "Setup complete"
echo ""
info "Remaining manual steps:"
echo "  1. Fill in API keys in ~/Documents/Personal/.envrc and ~/Documents/DCWT/.envrc"
echo "  2. Update work email in ~/.gitconfig-work"
echo "  3. Run: gh auth login"
echo "  4. Open a new terminal to activate everything"
echo ""
echo "  Optional:"
echo "  5. Set up SSH commit signing (personal + work keys)"
echo "  6. Create a global ~/.claude/CLAUDE.md with your preferences"
echo ""
success "Done! Open a new terminal to get started."
