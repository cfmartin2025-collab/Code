/**
 * Worked calculation, one line per row: label | expression | result.
 * Steps (cumulative): { show: n rows, highlight: [rows], note }
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, revealStyle, stepState, useStep, useStepStarts } from '../engine/steps';
import { Stage, Note, Panel, RichText } from './ui';

interface Line { label: string; expr: string; result: string }
interface Step { show: number; highlight: number[]; note: string }
export interface CalcStepsProps { title?: string; lines: Line[]; steps?: Partial<Step>[] }

const C = theme.color;

export const CalcSteps: React.FC<CalcStepsProps> = ({ title, lines, steps }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const show = s.show ?? lines.length;
  const appear = (i: number) => { for (let k = 0; k < (steps?.length ?? 1); k++) if ((stepState<Step>(steps, k).show ?? lines.length) > i) return starts[k] ?? Infinity; return Infinity; };
  const hl = s.highlight ?? [];
  return (
    <Stage>
      {title && <div style={{ fontFamily: theme.font.sans, fontSize: theme.size.small, color: C.textDim, letterSpacing: 2, textTransform: 'uppercase' }}>{title}</div>}
      <Panel style={{ padding: '12px 0', width: 1560 }}>
        {lines.map((l, i) => {
          const p = i < show ? revealAt(frame, fps, appear(i)) : 0;
          const on = hl.includes(i);
          return (
            <div key={i} style={{ ...revealStyle(p, 10), display: 'grid', gridTemplateColumns: '440px 1fr 340px', alignItems: 'center', padding: '9px 36px', background: on ? 'rgba(255,176,0,0.10)' : 'transparent', boxShadow: on ? `inset 6px 0 0 ${C.accent}` : 'none' }}>
              <div style={{ fontFamily: theme.font.sans, fontSize: 30, color: C.textDim, fontWeight: 600 }}><RichText text={l.label} /></div>
              <div style={{ fontFamily: theme.font.mono, fontSize: 34, color: C.text }}>{l.expr}</div>
              <div style={{ fontFamily: theme.font.mono, fontSize: 38, fontWeight: 800, color: on ? C.accent : C.data, textAlign: 'right' }}>{l.result}</div>
            </div>
          );
        })}
      </Panel>
      <Note text={s.note} style={{ textAlign: 'center', maxWidth: 1500 }} />
    </Stage>
  );
};
