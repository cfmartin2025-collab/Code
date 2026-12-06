/**
 * Gantt-style timing rows on a shared ms axis (poll cycles, timeouts, retries).
 * Steps (cumulative): { show: n rows, segs: { "<row>": n segments visible }, note, budget: bool }
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, revealStyle, stepState, useStep, useStepStarts } from '../engine/steps';
import { Stage, Note, col } from './ui';

interface Seg { ms: number; label?: string; color?: string }
interface Row { label: string; segments: Seg[]; total?: string }
interface Step { show: number; segs: Record<string, number>; note: string; budget: boolean }
export interface TimingBarProps { rows: Row[]; axisMs: number; tickMs?: number; budgetMs?: number; budgetLabel?: string; steps?: Partial<Step>[] }

const C = theme.color;

export const TimingBar: React.FC<TimingBarProps> = ({ rows, axisMs, tickMs = 1000, budgetMs, budgetLabel, steps }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const show = s.show ?? rows.length;
  const W = 1350;
  const px = (ms: number) => (ms / axisMs) * W;
  const rowAppear = (i: number) => { for (let k = 0; k < (steps?.length ?? 1); k++) if ((stepState<Step>(steps, k).show ?? rows.length) > i) return starts[k] ?? Infinity; return Infinity; };
  const segAppear = (r: number, j: number) => { for (let k = 0; k < (steps?.length ?? 1); k++) { const st = stepState<Step>(steps, k); if ((st.show ?? rows.length) > r && (st.segs?.[String(r)] ?? rows[r].segments.length) > j) return starts[k] ?? Infinity; } return Infinity; };
  const pBudget = revealAt(frame, fps, (() => { for (let k = 0; k < (steps?.length ?? 1); k++) if (stepState<Step>(steps, k).budget) return starts[k] ?? Infinity; return Infinity; })());
  return (
    <Stage style={{ gap: 30 }}>
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 34, paddingLeft: 300 }}>
        {rows.map((r, i) => {
          const p = i < show ? revealAt(frame, fps, rowAppear(i)) : 0;
          let acc = 0;
          return (
            <div key={i} style={{ ...revealStyle(p, 14), position: 'relative', height: 96, width: W }}>
              <div style={{ position: 'absolute', left: -300, width: 280, top: 0, height: 96, display: 'flex', alignItems: 'center', fontFamily: theme.font.sans, fontSize: 30, fontWeight: 700, color: C.text }}>{r.label}</div>
              <div style={{ position: 'absolute', inset: 0, background: C.panel, borderRadius: 10, border: `2px solid ${C.panelEdge}` }} />
              {r.segments.map((sg, j) => {
                const left = px(acc); acc += sg.ms;
                const sp = revealAt(frame, fps, segAppear(i, j) + j * 2);
                const w = px(sg.ms) * sp;
                const c = col(sg.color, C.data);
                return (
                  <div key={j} style={{ position: 'absolute', left, top: 6, height: 84, width: Math.max(w - 3, 0), background: `${c}33`, borderLeft: `3px solid ${c}`, borderRadius: 6, overflow: 'hidden', display: 'flex', alignItems: 'center', paddingLeft: 10 }}>
                    {sg.label && px(sg.ms) > 70 && <span style={{ fontFamily: theme.font.mono, fontSize: 22, color: c, whiteSpace: 'nowrap', opacity: sp }}>{sg.label}</span>}
                  </div>
                );
              })}
              {r.total && <div style={{ position: 'absolute', left: Math.min(px(acc), W) + 16, top: 0, height: 96, display: 'flex', alignItems: 'center', fontFamily: theme.font.mono, fontSize: 30, fontWeight: 800, color: C.accent, opacity: interpolate(p, [0.6, 1], [0, 1], { extrapolateLeft: 'clamp' }), whiteSpace: 'nowrap' }}>{r.total}</div>}
            </div>
          );
        })}
        {/* axis */}
        <div style={{ position: 'relative', height: 40, width: W }}>
          {[...Array(Math.floor(axisMs / tickMs) + 1)].map((_, t) => (
            <div key={t} style={{ position: 'absolute', left: px(t * tickMs) - 30, width: 60, textAlign: 'center', fontFamily: theme.font.mono, fontSize: 22, color: C.textDim }}>{(t * tickMs) / 1000}s</div>
          ))}
        </div>
        {budgetMs !== undefined && (
          <div style={{ position: 'absolute', left: 300 + px(budgetMs), top: -20, bottom: 30, borderLeft: `4px dashed ${C.bad}`, opacity: pBudget }}>
            <div style={{ position: 'absolute', top: -38, left: -160, width: 320, whiteSpace: 'nowrap', textAlign: 'center', fontFamily: theme.font.mono, fontSize: 24, fontWeight: 800, color: C.bad }}>{budgetLabel}</div>
          </div>
        )}
      </div>
      <Note text={s.note} style={{ textAlign: 'center', maxWidth: 1500 }} />
    </Stage>
  );
};
