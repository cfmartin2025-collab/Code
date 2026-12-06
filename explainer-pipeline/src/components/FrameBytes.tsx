/**
 * Modbus (or any) frame drawn as labeled byte boxes, one row per frame.
 * Steps (cumulative): { show: n frames, highlight: { "<frame>": [byteIdx...] }, color, note }
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, revealStyle, stepState, useStep, useStepStarts } from '../engine/steps';
import { Stage, Note, col } from './ui';

interface Byte { v: string; label?: string; color?: string; span?: number }
interface Frame { label: string; dir?: 'req' | 'resp'; bytes: Byte[]; tone?: string }
interface Step { show: number; highlight: Record<string, number[]>; color: string; note: string }
export interface FrameBytesProps { frames: Frame[]; steps?: Partial<Step>[] }

const C = theme.color;

export const FrameBytes: React.FC<FrameBytesProps> = ({ frames, steps }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const show = s.show ?? frames.length;
  const appearStep = (i: number) => {
    for (let k = 0; k < (steps?.length ?? 1); k++) if ((stepState<Step>(steps, k).show ?? frames.length) > i) return k;
    return Infinity;
  };
  return (
    <Stage style={{ gap: 50 }}>
      {frames.map((f, fi) => {
        const p = fi < show ? revealAt(frame, fps, starts[appearStep(fi)] ?? 0) : 0;
        const hl = s.highlight?.[String(fi)] ?? [];
        const tone = col(f.tone, f.dir === 'resp' ? C.ok : C.data);
        return (
          <div key={fi} style={{ ...revealStyle(p, 20), display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
            <div style={{ fontFamily: theme.font.sans, fontSize: theme.size.small, color: tone, fontWeight: 700, letterSpacing: 1 }}>
              {f.dir === 'resp' ? '◀ ' : f.dir === 'req' ? '▶ ' : ''}{f.label}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {f.bytes.map((b, bi) => {
                const on = hl.includes(bi);
                const bp = revealAt(frame, fps, (starts[appearStep(fi)] ?? 0) + bi * 3);
                const bc = b.color ? col(b.color) : on ? col(s.color ?? 'accent') : C.panelEdge;
                return (
                  <div key={bi} style={{ opacity: bp, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      minWidth: 96 * (b.span ?? 1), height: 96, padding: '0 14px', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: theme.font.mono, fontSize: 42, fontWeight: 700,
                      background: on ? `${col(s.color ?? 'accent')}26` : C.panel, border: `3px solid ${bc}`,
                      color: on ? col(s.color ?? 'accent') : C.text, transform: `scale(${on ? 1.06 : 1})`,
                    }}>{b.v}</div>
                    {b.label && <div style={{ fontFamily: theme.font.sans, fontSize: 22, color: on ? C.text : C.textDim, textAlign: 'center', maxWidth: 96 * (b.span ?? 1) + 20 }}>{b.label}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      <Note text={s.note} style={{ textAlign: 'center', maxWidth: 1500 }} />
    </Stage>
  );
};
