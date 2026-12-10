---
name: logix
description: Generate or fix Allen-Bradley Studio 5000 Logix code (Structured Text or Ladder), AOIs, UDTs, state machines for oil & gas well sites, tank batteries, compressors, LACT, SWD. Use for any Logix/ControlLogix/CompactLogix code request.
---
Assume Studio 5000 v33+, CompactLogix 5380 unless told otherwise. State it in one line.

## Output contract
1. UDT definitions (member, type, comment) — table.
2. AOI or routine in full. No fragments, no "...".
3. Tag list (scope, type, initial value).
4. "Gotchas" — max 5 bullets: scan-order, one-shots, timer edge cases, uninitialized states, operator abuse cases.

## Mandatory patterns
- State machine: `Current_State` DINT + named constants (ST_INIT=0, ST_IDLE=10, ST_RUN=20 … ST_ABORT=90, ST_FAULT=99). `Next_State` computed, committed once at end of routine. `State_Timer` reset on transition via `State_Changed := Current_State <> Last_State`.
- First-scan: `S:FS` forces ST_INIT. INIT validates config (setpoints in range, devices not in fault) before IDLE.
- Abort reachable from every state. Fault latches; requires explicit operator reset AND cause cleared.
- One-shots: use `ONS`/`OSR` or explicit `X AND NOT X_Last` with `X_Last := X` at end — never inside a conditional branch.
- Timers in ST: call TONR unconditionally every scan; drive `.TimerEnable`. Never call conditionally.
- Analog: raw→EU scaling in AOI with bad-quality (out of 4–20 range ±3.5%) → alarm + hold-last-good or fail-safe (state which).
- Commands from HMI: `Cmd_*` bits, PLC clears them after acting (pulse handshake). Never let HMI hold a bit.
- Multi-site: `Well[0..N]` array of UDT, FOR loop calling AOI per index. No per-well tag copies.
- Interlocks: permissive bits (`Perm_*`) and trip bits (`Trip_*`) separated; first-out capture.

## Naming
`Area_Equip_Signal` style, e.g. `Well[i].Pump.Cmd_Start`. Comments on every rung/block — what and why, not restating code.

## Ladder requests
Give rung-by-rung neutral text (XIC/XIO/OTE/ONS etc.) importable via L5X paste, plus a one-line comment per rung.
