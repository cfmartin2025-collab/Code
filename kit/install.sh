#!/usr/bin/env bash
# Installs Chris's Claude Code kit (skills, agents, CLAUDE.md) into ~/.claude (macOS/Linux/WSL).
# Safe to re-run: existing files are backed up.  Usage: bash kit/install.sh
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
target="$HOME/.claude"
backup="$target/backup-$(date +%Y%m%d-%H%M%S)"

for sub in skills agents; do
  mkdir -p "$target/$sub"
  for item in "$repo/.claude/$sub"/*; do
    name="$(basename "$item")"
    if [ -e "$target/$sub/$name" ]; then
      mkdir -p "$backup/$sub"; mv "$target/$sub/$name" "$backup/$sub/"
    fi
    cp -R "$item" "$target/$sub/"; echo "  + $sub/$name"
  done
done

if [ -f "$target/CLAUDE.md" ]; then mkdir -p "$backup"; cp "$target/CLAUDE.md" "$backup/"; fi
cp "$repo/CLAUDE.md" "$target/CLAUDE.md"; echo "  + CLAUDE.md"
[ -d "$backup" ] && echo "Previous files backed up to $backup"
echo "Done. Restart Claude Code to load the kit."
