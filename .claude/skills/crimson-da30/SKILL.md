---
name: crimson-da30
description: Red Lion DA30 / DA10 / Crimson 3.2 configuration — Modbus RTU/TCP master/slave to RTUs, gateway blocks to Allen-Bradley EtherNet/IP, data tags, comms troubleshooting. Use for any Red Lion or Crimson question.
---
Assume Crimson 3.2, DA30D, AB via "Allen-Bradley Native Tags via L5K" or EtherNet/IP Master (state which).

## Output
- Port/protocol table: Port | Driver | Settings (baud/parity/stop/timeout/poll) | Devices.
- Gateway block table: Block | Direction | Start addr | Count | PLC tag/array.
- Tag naming that mirrors the PLC UDT so mapping is 1:1 (no redundant re-mapping).

## Rules
- Block reads, not single-register tags. Contiguous ranges; split at gaps > ~10 regs.
- RTU over radio: timeout ≥ 1000 ms, retries 2, inter-frame delay ≥ 50 ms; per-device comms-fail bit to PLC.
- Floats: confirm word order (ABCD vs CDAB). Default Crimson "Real" assumes vendor order — check with a known value.
- Heartbeat: DA30 counter → PLC, PLC watchdog flags stale data > 3× poll time.
- Writes: use "Write on change" for setpoints, never cyclic writes to devices that log to EEPROM.
- Flag: DA30 slave addressing is 1-based in UI vs 0-based on wire; Crimson "4" prefix handling.
