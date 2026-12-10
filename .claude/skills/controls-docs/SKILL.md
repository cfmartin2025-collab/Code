---
name: controls-docs
description: Client-ready controls documents — control narratives, cause & effect matrices, I/O lists, alarm lists, FAT/SAT checklists, field service reports, MOC notes. Use when asked to write any of these.
---
Produce client-ready output, minimal editing needed. Leave `[TBD: ...]` for unknowns — never invent tag numbers or setpoints.

## Control narrative
1 Purpose/Scope · 2 References (P&IDs, drawings) · 3 Equipment list · 4 Operating modes (Hand/Off/Auto, Local/Remote) · 5 Sequences (per state: entry conditions, actions, exit, timers) · 6 Interlocks & permissives · 7 Alarms (tag, desc, SP, delay, priority, action) · 8 Shutdown levels (ESD/PSD/unit) · 9 Comms & failure modes (what happens on comm loss, power loss, bad PV) · 10 Revision history.

## Cause & Effect
Matrix: rows = causes (tag, desc, SP, delay), columns = effects (final elements). Cells: X = trip, A = alarm only, P = permissive. Include voting (1oo1/2oo3) and reset type (auto/manual).

## I/O list
Tag | Desc | Panel | Slot | Ch | Signal (AI 4-20/DI 24VDC/...) | Range/EU | Fail state | Alarm SPs | P&ID | Notes. Output as CSV/XLSX if > 30 points.

## Service report
Customer · Site/Lease · Date · Tech · Arrival/Departure · Reason for call · Findings · Work performed · Parts used · Outstanding items/Recommendations · Customer sign-off line. Past tense, factual, no blame language.

Format: use the docs skill (exports to Word/PDF) unless a file format is named.
