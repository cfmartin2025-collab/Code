#!/usr/bin/env bash
# Rebuilds one zip per skill for upload at claude.ai → Settings → Capabilities → Skills.
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
out="$repo/kit/skill-zips"; rm -f "$out"/*.zip; mkdir -p "$out"
cd "$repo/.claude/skills"
for d in */; do d="${d%/}"; zip -qr "$out/$d.zip" "$d"; echo "  + $d.zip"; done
