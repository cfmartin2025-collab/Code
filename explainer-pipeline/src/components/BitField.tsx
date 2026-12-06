/**
 * 16-bit register as bits, with unsigned vs signed (two's complement) interpretation.
 * Values are COMPUTED from `raw`, never typed by hand.
 * Steps (cumulative): { bits: bool, unsigned: bool, signed: bool, signBit: bool, scaled: bool, note }
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, revealStyle, stepState, useStep, useStepStarts } from '../engine/steps';
import { Stage, Note, Panel } from './ui';
import { hex4, toSigned16 } from '../lib/float';

interface Step { bits: boolean; unsigned: boolean; signed: boolean; signBit: boolean; scaled: boolean; note: string }
export interface BitFieldProps { raw: number; scale?: number; units?: string; label?: string; steps?: Partial<Step>[] }

const C = theme.color;

export const BitField: React.FC<BitFieldProps> = ({ raw, scale = 1, units = '', label = 'Register', steps }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const first = (key: keyof Step) => { for (let k = 0; k < (steps?.length ?? 1); k++) if (stepState<Step>(steps, k)[key]) return starts[k] ?? Infinity; return Infinity; };
  const u = raw & 0xffff;
  const sg = toSigned16(u);
  const bits = [...Array(16)].map((_, i) => (u >> (15 - i)) & 1);
  const pBits = revealAt(frame, fps, first('bits'));
  const pU = revealAt(frame, fps, first('unsigned'));
  const pS = revealAt(frame, fps, first('signed'));
  const pSign = revealAt(frame, fps, first('signBit'));
  const pScaled = revealAt(frame, fps, first('scaled'));
  const fmt = (n: number) => (scale === 1 ? n.toLocaleString('en-US') : (n / scale).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  const Interp: React.FC<{ title: string; value: number; color: string; p: number; good?: boolean }> = ({ title, value, color, p, good }) => (
    <Panel edge={color} style={{ ...revealStyle(p), padding: '24px 40px', minWidth: 560 }}>
      <div style={{ fontFamily: theme.font.sans, fontSize: 28, color: C.textDim, fontWeight: 700, letterSpacing: 1 }}>{title}</div>
      <div style={{ fontFamily: theme.font.mono, fontSize: 64, fontWeight: 800, color }}>{value.toLocaleString('en-US')}</div>
      {scale !== 1 && <div style={{ ...revealStyle(pScaled, 10), fontFamily: theme.font.mono, fontSize: 40, color: C.text }}>÷ {scale} = <span style={{ color, fontWeight: 800 }}>{fmt(value)} {units}</span> {good === undefined ? '' : good ? '✓' : '✗'}</div>}
    </Panel>
  );
  return (
    <Stage style={{ gap: 40 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
        <div style={{ fontFamily: theme.font.sans, fontSize: 32, color: C.textDim }}>{label}</div>
        <div style={{ fontFamily: theme.font.mono, fontSize: 72, fontWeight: 800, color: C.data }}>16#{hex4(u)}</div>
      </div>
      <div style={{ ...revealStyle(pBits), display: 'flex', gap: 8 }}>
        {bits.map((b, i) => {
          const isSign = i === 0;
          const glow = isSign ? pSign : 0;
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginRight: i % 4 === 3 && i < 15 ? 16 : 0 }}>
              <div style={{ width: 70, height: 86, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: theme.font.mono, fontSize: 46, fontWeight: 800,
                background: b ? `${C.data}22` : C.panel, color: b ? C.data : C.textFaint,
                border: `3px solid ${glow > 0.1 ? C.accent : b ? C.data : C.panelEdge}`, transform: `scale(${1 + glow * 0.12})` }}>{b}</div>
              <div style={{ fontFamily: theme.font.mono, fontSize: 18, color: isSign && glow > 0.1 ? C.accent : C.textFaint }}>{isSign && glow > 0.1 ? 'SIGN' : 15 - i}</div>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 50 }}>
        <Interp title="READ AS UNSIGNED (UINT)" value={u} color={sg < 0 ? C.bad : C.ok} p={pU} good={sg >= 0} />
        <Interp title="READ AS SIGNED (INT)" value={sg} color={C.ok} p={pS} good={true} />
      </div>
      <Note text={s.note} style={{ textAlign: 'center', maxWidth: 1500 }} />
    </Stage>
  );
};
