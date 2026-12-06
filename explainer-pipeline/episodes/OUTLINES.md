# "Why Won't It Talk?" — Series outline

Ep 01 is built. Episodes 02–05 are **outline only**: no scripts yet, nothing rendered.
Every vendor-specific claim marked ⚠ goes into that episode's VERIFY list.

| # | Working title | Length | Core components (reused) |
|---|---|---|---|
| 01 | Modbus Gotchas | ~11 min | built |
| 02 | Crimson 3.2 → Logix | 10–12 | NetworkDiagram, SplitCompare, DataTable, CodeBlock, Flowchart |
| 03 | Modbus RTU troubleshooting flowchart | 10–12 | Flowchart, NetworkDiagram, CalcSteps, FrameBytes |
| 04 | VFD control over Modbus | 9–11 | BitField, DataTable, CodeBlock, TimingBar |
| 05 | Works on the bench, fails in the field | 8–10 | HmiTiles, SplitCompare, Flowchart, ByteOrder (callback to Ep 01) |

---

## 02 — Crimson 3.2 to Allen-Bradley Logix
**Hook:** the gateway shows good data and the PLC shows zeros (or stale values).
1. Architecture: field RTU ↔ protocol converter ↔ Logix ↔ HMI/SCADA (NetworkDiagram, fictional IPs 10.10.1.x).
2. EtherNet/IP vs Modbus TCP between the converter and the PLC: trade-offs (SplitCompare). ⚠ supported modes depend on hardware and firmware
3. Tag mapping: one block, contiguous arrays, one UDT on the PLC side, no per-tag spaghetti (DataTable + CodeBlock).
4. Data types across the boundary: REAL/DINT/INT, word order revisited (ByteOrder callback).
5. Stale-data detection: heartbeat counter + watchdog timer in Logix (CodeBlock, ST state machine).
6. Commissioning checklist (BulletList).
- ⚠ All Crimson menu names, driver names, and Logix instruction behaviour need your confirmation.

## 03 — Modbus RTU troubleshooting flowchart
**Hook:** "It worked yesterday" on a 9-drop RS-485 trunk.
1. Physical layer first: termination at both ends only, bias, 2-wire vs 4-wire, A/B naming confusion. ⚠ A/B polarity labels vary by vendor
2. Ground reference and shield drain (one end) (NetworkDiagram).
3. Serial settings: baud/parity/stop must match on every drop; what a mismatch looks like (CRC errors vs silence).
4. Unit ID collisions and "two masters on one bus" (FrameBytes).
5. Turnaround and timeout math, revisited (CalcSteps).
6. The full flowchart, built step by step (Flowchart). Downloadable PDF later.

## 04 — VFD control over Modbus
**Hook:** the drive runs, but at the wrong speed and in the wrong direction.
1. Control word and status word as bit fields (BitField with labels). ⚠ bit assignments are drive-specific; use a fictional "generic drive" map
2. Speed reference scaling: Hz × 10, % × 100, 0–16384, and why it matters (CalcSteps).
3. Start/stop sequencing and edge-triggered bits (one-shot pitfalls, scan order) (CodeBlock, Logix ST state machine).
4. Comm-loss behaviour: drive-side timeout action vs PLC-side detection (TimingBar). ⚠ parameter names are vendor-specific
5. Fault reset handshakes and why "just hold reset high" bites you.

## 05 — Works on the bench, fails in the field
**Hook:** passed FAT, failed SAT. Same program.
1. Bench values hide byte-order bugs (callback to Ep 01, ByteOrder bench trap).
2. Cable length, termination and noise that the bench never sees.
3. Real device response times vs bench simulators (TimingBar).
4. Negative and out-of-range values that only appear in winter, at startup, or on trips.
5. IP/subnet/VLAN differences between the shop network and the site network.
6. A FAT test plan that actually catches these (BulletList / DataTable).
