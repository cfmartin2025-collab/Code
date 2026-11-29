# Vault: instructions for Claude

This repo is an Obsidian vault and the single source of truth for notes across
iPhone, iPad, home PC and work PC. Every Claude Code session (cloud or local)
reads this file first.

## About the owner
<!-- Fill this in after bootstrap. This repo is private; the kit it came from is not. -->
- Role:
- Platforms / stack:
- Response style:

## Layout
| Folder | Contents |
|---|---|
| `00-Inbox/` | Unsorted captures. Triage into the right folder when asked. |
| `10-Work/Clients/` | One note per client: contacts, sites, standards they enforce. |
| `10-Work/Projects/` | One folder per project: `YYYY-Client-Site-Short`. |
| `10-Work/Standards/` | Personal standards: naming, UDT/AOI conventions, state-machine patterns. |
| `10-Work/Field-Notes/` | Troubleshooting logs, commissioning notes, lessons learned. |
| `10-Work/Service-Reports/` | Drafts of client-facing reports. |
| `20-Personal/` | Aerion (D&D), Family, Gaming, Productivity. |
| `30-Reference/` | Vendor and protocol reference: Allen-Bradley, Red Lion, Ignition, Modbus/HART/EIP. |
| `40-Daily/` | Daily notes, `YYYY-MM-DD.md`. |
| `90-Templates/` | Obsidian templates. Use them when creating matching notes. |
| `99-Attachments/` | Images and PDFs. Keep under ~10 MB each; the phones sync this too. |

## Conventions
- Markdown only, Obsidian flavor. Link with `[[Note Name]]`, not relative paths.
- Every new note starts with YAML frontmatter: `type`, `tags`, `created` (YYYY-MM-DD), plus `client`/`project` for work notes.
- File names: human-readable, no `#^[]|` characters. Dates are ISO (`2026-11-29`).
- Prefer editing an existing note over creating a near-duplicate. Search first.
- When you create a work note, link it from its project or client note.
- Never write passwords, API keys, VPN details, or PLC/HMI passwords into the vault.

## Work / personal boundary
- Work content stays under `10-Work/`; personal under `20-Personal/`.
- Do not copy client data (P&IDs, PLC exports, IP schemes, customer names) into personal notes, and vice versa.

## Git behavior
- Local sessions: `.claude/settings.json` hooks pull on start and commit+push after each reply. Don't run extra git commands unless asked.
- Cloud sessions (phone/iPad/web): the owner authorizes pushing finished work straight to `main` in this repo. Commit, then `git pull --rebase origin main` and `git push origin main`. If the rebase conflicts, stop and report; don't force-push.
- Commit messages: short and plain, e.g. `notes: add Site 14 comms troubleshooting`.
- If `SYNC-CONFLICT.md` exists at the root, tell the owner before doing anything else.
