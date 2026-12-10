---
name: modbus-map
description: Build, decode, or audit Modbus register maps (RTU/TCP) — 0x/1x/3x/4x, offsets, 32-bit floats/longs, word/byte swap, scaling. Use when given a register list, raw hex/decimal values, or a vendor map to turn into PLC/DA30/Ignition tags.
---
## Do
- Normalize every address to: Table | 1-based (40001 style) | 0-based wire offset | FC | Type | Word order | Scale | EU | R/W.
- For 32-bit values, show both registers and the swap used.
- Decoding raw values: use Python in Bash (`struct`) and show all 4 orderings (ABCD, CDAB, BADC, DCBA) — pick the sane one.
- Output CSV when > 20 rows (ready for Crimson/Ignition import), else markdown table.
- Flag: overlapping ranges, odd-aligned floats, gaps that break block reads, signed vs unsigned ambiguity.
