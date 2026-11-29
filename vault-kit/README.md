# vault-kit: one Obsidian vault and one Claude context on every device

```
                    GitHub private repo "vault"   <- single source of truth
                 /        |            |          \
       iPhone / iPad   Home PC      Work PC      Claude Code cloud
       Obsidian +      Obsidian     Obsidian     (Claude app on any device,
       Obsidian Git    + VaultSync  + VaultSync   claude.ai/code): clones the
       plugin          task + hooks task + hooks  repo straight from GitHub
```

**Why GitHub and not iCloud/OneDrive/Obsidian Sync:** Claude Code on the iPhone and
iPad runs in the cloud. It can only see GitHub repos, not iCloud, OneDrive or
Obsidian Sync. A git repo is the only store that every Claude surface and every
Obsidian install can all reach. You also get full history for free.

This folder sits in a **public** repo and contains no personal data. Your notes go
in a separate **private** repo.

---

## 0. Before you start: work data

Check Crimson's IT/data policy before putting client material in a personal GitHub repo.
Safe by default: your own notes, standards, templates, troubleshooting logs with
client names and IPs left out. Risky: P&IDs, PLC/HMI exports, customer IP schemes,
anything under NDA. If policy says no, keep `10-Work/` generic, or run a second vault
on company-approved storage.

## 1. Create the repo (once, ~2 min)

1. github.com -> New repository -> name `vault` -> **Private** -> **no** README -> Create.
2. Populate it, either way:
   - **Easiest:** in any Claude Code session, say *"populate my vault repo from vault-kit"*. Claude attaches the repo and pushes the template to `main`.
   - **Manual (PC):** `powershell -ep Bypass -f .\vault-kit\bootstrap-vault.ps1 -RepoUrl https://github.com/<you>/vault.git`
3. Edit the "About the owner" section in `CLAUDE.md`. That section is what gives every Claude session your context.

## 2. Each Windows PC (home and work, ~5 min)

```powershell
winget install --id Git.Git -e            # skip if git is installed
irm https://claude.ai/install.ps1 | iex   # Claude Code, skip if installed
git clone https://github.com/<you>/vault.git $HOME\Vault   # Git Credential Manager pops a browser login
powershell -ExecutionPolicy Bypass -File $HOME\Vault\.vault\setup-pc.ps1
```

The setup script:
- installs Obsidian (per-user, no admin needed),
- registers a hidden **VaultSync** scheduled task (every 10 min and at logon),
- adds `~\Vault` to Claude Code's `additionalDirectories`, so a Claude session in any project folder can read and write your notes.

Open Obsidian -> **Open folder as vault** -> `~\Vault`. **Don't** install the Obsidian Git plugin on the PCs; the scheduled task does that job and also catches edits made outside Obsidian.

Work with Claude: `cd ~\Vault; claude`. The repo's hooks pull when the session starts and commit+push after every reply.

**Work PC caveats:** IT may block winget, scheduled tasks, or github.com. If the task is blocked, run `bash .vault/sync.sh sync` from Git Bash by hand, or rely on the Claude hooks alone.

## 3. iPhone and iPad (~10 min each)

1. GitHub -> Settings -> Developer settings -> **Fine-grained token** -> only the `vault` repo -> Contents: Read and write -> 1-year expiry. Save it in your password manager.
2. Install **Obsidian** -> Create new vault `Vault` (**not** in iCloud) -> Settings -> Community plugins -> turn on -> Browse -> install and enable **Git**.
3. Git plugin settings -> Authentication: username = your GitHub username, password = the token.
4. Command palette -> **Git: Clone an existing remote repo** -> `https://github.com/<you>/vault.git` -> directory: `.` (vault root) -> depth: blank. Restart Obsidian when it finishes.
5. The synced plugin settings already pull at launch and commit/pull/push every 5 min. Before you close the app, run **Git: Commit-and-sync** from the command palette, because iOS suspends background apps.

**Claude Code on phone/iPad:** Claude app -> Code -> pick the `vault` repo. Ask for what you want ("draft a service report from today's field note for Site 14"). Per `CLAUDE.md`, Claude commits and pushes to `main`; the phones and PCs pick it up on their next pull. If a session ends up on a `claude/...` branch instead, say *"merge this to main"*.

## How sync conflicts are handled

- Pulls use rebase with autostash, so Markdown edits to *different* parts of the vault merge cleanly. Tested with two simulated devices.
- If two devices edit the **same lines** between syncs, the sync stops instead of guessing. Local commits are kept, and `SYNC-CONFLICT.md` appears at the vault root (visible in Obsidian, never committed). Claude reports it at the start of the next session. To fix it, open Git Bash in the vault, run `git pull --rebase`, fix the marked file, run `git add`, then `git rebase --continue`. Or ask Claude to do it.
- Syncing every 5-10 minutes keeps these rare. The usual trigger is editing the same daily note on the phone and the PC within the same few minutes.

## Rules that keep it fast

- Keep attachments small: no 200 MB PDFs or videos. The iOS plugin runs JavaScript git and slows down as the repo grows. Link to big files on OneDrive/SharePoint instead.
- No secrets in notes. History keeps them forever, even after you delete them.
- `workspace.json` is gitignored on purpose, because it changes every time you click.

## Files

| Path | Purpose |
|---|---|
| `bootstrap-vault.ps1` | One-time: push the template into the empty private repo |
| `template/CLAUDE.md` | Layout, conventions and git rules that every Claude session reads |
| `template/.vault/sync.sh` | Commit -> pull --rebase -> push; skips in cloud sessions, on lock files and on non-main branches |
| `template/.vault/setup-pc.ps1` | Per-PC setup (Obsidian, scheduled task, Claude Code dirs) |
| `template/.claude/settings.json` | Claude Code hooks: pull on SessionStart, sync on Stop |
| `template/.obsidian/` | Shared Obsidian config: folders, templates, daily notes, Git plugin settings |
| `template/90-Templates/` | Daily, Project, Client, Field Note, Service Report, Meeting, Aerion Session |
