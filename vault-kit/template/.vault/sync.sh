#!/usr/bin/env bash
# Vault sync for local machines (Git Bash on Windows, or any Unix shell).
# Called by Claude Code hooks: "pull" on SessionStart, "sync" after each reply.
# Always exits 0 so a sync problem never blocks Claude.
set -u
MODE="${1:-sync}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 0
LOG=".vault/sync.log"
log(){ echo "$(date '+%F %T') [$MODE] $*" >> "$LOG"; }

# Cloud sessions handle git themselves (see CLAUDE.md). Skip.
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] && exit 0
# Another git process (scheduled task, Obsidian) is mid-operation. Next run catches up.
[ -f .git/index.lock ] && { log "index.lock present, skipped"; exit 0; }

BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null)"
[ "$BRANCH" = "main" ] || { log "not on main ($BRANCH), skipped"; exit 0; }

if [ "$MODE" = "sync" ]; then
  git add -A
  git diff --cached --quiet || git commit -q -m "sync: $(hostname) $(date '+%F %H:%M')" >/dev/null
fi

if ! git pull -q --rebase --autostash origin main >>"$LOG" 2>&1; then
  git rebase --abort >/dev/null 2>&1
  log "CONFLICT: rebase aborted"
  printf "# Sync conflict\n\n%s: \`%s\` could not rebase onto origin/main.\nLocal commits are safe. Resolve with \`git pull --rebase\` in the vault, then delete this file.\n" \
    "$(date '+%F %T')" "$(hostname)" > SYNC-CONFLICT.md
  echo "VAULT SYNC CONFLICT: see SYNC-CONFLICT.md in the vault root. Tell the user before editing notes."
  exit 0
fi
rm -f SYNC-CONFLICT.md

if [ "$MODE" = "sync" ] && [ -n "$(git log origin/main..HEAD --oneline 2>/dev/null)" ]; then
  git push -q origin main 2>>"$LOG" || log "push failed (offline?)"
fi
exit 0
