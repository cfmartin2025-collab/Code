/**
 * 32-bit float byte/word order explainer. All decoded values are COMPUTED here from `value`,
 * so the numbers on screen are always mathematically correct.
 * Steps (cumulative): {
 *   bytes: bool (show A B C D), registers: bool (split into 2 registers),
 *   orders: n (how many order rows), pick: 'CDAB' (highlight as "what the device sent"),
 *   correct: 'ABCD' (mark green), note
 * }
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, revealStyle, stepState, useStep, useStepStarts } from '../engine/steps';
import { Stage, Note, Panel } from './ui';
import { floatToBytes, reorder, bytesToFloat, hex2, fmtFloat, WordOrder } from '../lib/float';

interface Step { bytes: boolean; registers: boolean; orders: number; pick: WordOrder; correct: WordOrder; note: string }
export interface ByteOrderProps {
  value: number; units?: string;
  orders?: WordOrder[];
  regLabels?: [string, string];   // e.g. ["40101", "40102"]
  orderNames?: Partial<Record<WordOrder, string>>; // friendly names
  steps?: Partial<Step>[];
}

const C = theme.color;
const LETTERS = ['A', 'B', 'C', 'D'];

const ByteBox: React.FC<{ idx: number; byte: number; size?: number; dim?: boolean }> = ({ idx, byte, size = 110, dim }) => (
  <div style={{ width: size, height: size, borderRadius: 14, border: `4px solid ${C.byte[idx]}`, background: `${C.byte[idx]}1F`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: dim ? 0.5 : 1 }}>
    <div style={{ fontFamily: theme.font.sans, fontWeight: 800, fontSize: size * 0.22, color: C.byte[idx] }}>{LETTERS[idx]}</div>
    <div style={{ fontFamily: theme.font.mono, fontWeight: 700, fontSize: size * 0.36, color: C.text }}>{hex2(byte)}</div>
  </div>
);

export const ByteOrder: React.FC<ByteOrderProps> = ({ value, units = '', orders = ['ABCD', 'CDAB', 'BADC', 'DCBA'], regLabels = ['Reg N', 'Reg N+1'], orderNames = {}, steps }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const first = (pred: (x: Partial<Step>) => boolean) => { for (let k = 0; k < (steps?.length ?? 1); k++) if (pred(stepState<Step>(steps, k))) return starts[k] ?? Infinity; return Infinity; };
  const bytes = floatToBytes(value);
  const pBytes = revealAt(frame, fps, first((x) => !!x.bytes));
  const pRegs = revealAt(frame, fps, first((x) => !!x.registers));
  const nOrders = s.orders ?? 0;
  return (
    <Stage style={{ gap: 34 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 50 }}>
        <div style={{ fontFamily: theme.font.mono, fontSize: 80, fontWeight: 800, color: C.data }}>{fmtFloat(value, 1)}<span style={{ fontSize: 40, color: C.textDim }}> {units}</span></div>
        <div style={{ ...revealStyle(pBytes), fontSize: 56, color: C.textDim }}>→</div>
        <div style={{ ...revealStyle(pBytes), display: 'flex', gap: 14 }}>{bytes.map((b, i) => <ByteBox key={i} idx={i} byte={b} />)}</div>
        <div style={{ ...revealStyle(pBytes), fontFamily: theme.font.mono, fontSize: 30, color: C.textDim }}>IEEE-754<br />float32</div>
      </div>
      <div style={{ ...revealStyle(pRegs), display: 'flex', gap: 40 }}>
        {[0, 1].map((r) => (
          <Panel key={r} style={{ padding: '14px 28px', display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ fontFamily: theme.font.mono, fontSize: 30, color: C.textDim }}>{regLabels[r]}</div>
            <ByteBox idx={r * 2} byte={bytes[r * 2]} size={74} />
            <ByteBox idx={r * 2 + 1} byte={bytes[r * 2 + 1]} size={74} />
          </Panel>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {orders.slice(0, Math.max(nOrders, 0)).map((o, i) => {
          const p = revealAt(frame, fps, first((x) => (x.orders ?? 0) > i));
          const rb = reorder(bytes, o);
          const idxs = reorder([0, 1, 2, 3], o);
          const decoded = bytesToFloat(rb);
          const isPick = s.pick === o;
          const isCorrect = s.correct === o;
          const color = isCorrect ? C.ok : isPick ? C.bad : C.text;
          return (
            <div key={o} style={{ ...revealStyle(p, 14), display: 'flex', alignItems: 'center', gap: 26, padding: '6px 22px', borderRadius: 12, border: `2px solid ${isPick || isCorrect ? color : 'transparent'}`, background: isPick || isCorrect ? `${color}14` : 'transparent' }}>
              <div style={{ width: 120, fontFamily: theme.font.mono, fontSize: 38, fontWeight: 800, color: C.textDim }}>{o}</div>
              <div style={{ display: 'flex', gap: 8 }}>{idxs.map((bi, j) => <ByteBox key={j} idx={bi} byte={rb[j]} size={64} />)}</div>
              <div style={{ width: 60, fontSize: 40, color: C.textDim, textAlign: 'center' }}>→</div>
              <div style={{ width: 520, fontFamily: theme.font.mono, fontSize: 42, fontWeight: 700, color }}>{fmtFloat(decoded, 2)}</div>
              <div style={{ width: 300, fontFamily: theme.font.sans, fontSize: 26, color: C.textDim }}>{orderNames[o] ?? ''}</div>
            </div>
          );
        })}
      </div>
      <Note text={s.note} style={{ textAlign: 'center', maxWidth: 1500 }} />
    </Stage>
  );
};
