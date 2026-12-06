/** IEEE-754 helpers. Computed live so on-screen numbers can never drift from the math. */

export type WordOrder = 'ABCD' | 'CDAB' | 'BADC' | 'DCBA';

/** Big-endian bytes of a float32: [A,B,C,D] */
export function floatToBytes(x: number): number[] {
  const dv = new DataView(new ArrayBuffer(4));
  dv.setFloat32(0, x, false);
  return [0, 1, 2, 3].map((i) => dv.getUint8(i));
}

export function bytesToFloat(b: number[]): number {
  const dv = new DataView(new ArrayBuffer(4));
  b.forEach((v, i) => dv.setUint8(i, v));
  return dv.getFloat32(0, false);
}

/** Rearrange [A,B,C,D] into the given order label. */
export function reorder(b: number[], order: WordOrder): number[] {
  const [A, B, C, D] = b;
  switch (order) {
    case 'ABCD': return [A, B, C, D];
    case 'CDAB': return [C, D, A, B];
    case 'BADC': return [B, A, D, C];
    case 'DCBA': return [D, C, B, A];
  }
}

export const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0');
export const hex4 = (n: number) => (n & 0xffff).toString(16).toUpperCase().padStart(4, '0');

/** Human-friendly float formatting: plain for sane magnitudes, scientific otherwise. */
export function fmtFloat(x: number, digits = 2): string {
  if (x === 0) return '0.0';
  if (!isFinite(x)) return String(x);
  const a = Math.abs(x);
  if (a >= 1e6 || a < 1e-3) {
    const [m, e] = x.toExponential(2).split('e');
    return `${m} × 10^${Number(e)}`;
  }
  return x.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export const toSigned16 = (u: number) => (u & 0x8000 ? (u & 0xffff) - 0x10000 : u & 0xffff);
export const toUnsigned16 = (s: number) => s & 0xffff;
