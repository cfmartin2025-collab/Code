# Claude kit install

**PC (work/personal), Claude Code:** clone this repo, then from its root:
- Windows: `powershell -ExecutionPolicy Bypass -File kit\install.ps1`
- Mac/Linux/WSL: `bash kit/install.sh`

It copies skills, agents, and CLAUDE.md into `~/.claude`. Re-running it backs up the old files.

**Phone/iPad/web Claude chat:** download each zip in `kit/skill-zips/`, then upload it at claude.ai → Settings → Capabilities → Skills. The upload syncs to every device on your account. Agents and CLAUDE.md don't apply in chat; your profile preferences cover the tone there.

**After editing a skill:** run `bash kit/build-zips.sh`, commit, and re-upload the changed zip.
