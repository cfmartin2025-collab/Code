/**
 * Two-column comparison (A vs B). Each side: title, tone color, bullet items or code lines.
 * Steps (cumulative): { left: n items, right: n items, verdict: string, winner: 'left'|'right'|'none' }
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, revealStyle, stepState, useStep, useStepStarts } from '../engine/steps';
import { Panel, Stage, Note, RichText, col } from './ui';

interface Side { title: string; sub?: string; tone?: string; items: string[]; mono?: boolean }
interface Step { left: number; right: number; note: string; winner: 'left' | 'right' | 'none' }
export interface SplitCompareProps { left: Side; right: Side; vs?: string; steps?: Partial<Step>[] }

const C = theme.color;

export const SplitCompare: React.FC<SplitCompareProps> = ({ left, right, vs = 'vs', steps }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const firstK = (pred: (x: Partial<Step>) => boolean) => { for (let k = 0; k < (steps?.length ?? 1); k++) if (pred(stepState<Step>(steps, k))) return starts[k] ?? Infinity; return Infinity; };
  const side = (sd: Side, key: 'left' | 'right') => {
    const n = s[key] ?? sd.items.length;
    const tone = col(sd.tone, key === 'left' ? C.data : C.violet);
    const pHead = revealAt(frame, fps, (starts[0] ?? 0) + (key === 'right' ? 8 : 0));
    const win = s.winner === key;
    return (
      <Panel edge={win ? C.ok : tone} style={{ ...revealStyle(pHead), flex: 1, padding: '34px 40px', display: 'flex', flexDirection: 'column', gap: 20, minHeight: 560 }}>
        <div style={{ fontFamily: theme.font.sans, fontSize: theme.size.h2, fontWeight: 800, color: tone }}>{sd.title}</div>
        {sd.sub && <div style={{ fontFamily: theme.font.mono, fontSize: 26, color: C.textDim, marginTop: -10 }}>{sd.sub}</div>}
        {sd.items.map((it, i) => {
          const p = i < n ? revealAt(frame, fps, firstK((x) => (x[key] ?? sd.items.length) > i)) : 0;
          return (
            <div key={i} style={{ ...revealStyle(p, 12), display: 'flex', gap: 16, fontFamily: sd.mono ? theme.font.mono : theme.font.sans, fontSize: 32, color: C.text, lineHeight: 1.3 }}>
              <span style={{ color: tone }}>▸</span><span><RichText text={it} /></span>
            </div>
          );
        })}
      </Panel>
    );
  };
  return (
    <Stage>
      <div style={{ display: 'flex', gap: 40, width: '100%', alignItems: 'stretch' }}>
        {side(left, 'left')}
        <div style={{ alignSelf: 'center', fontFamily: theme.font.sans, fontWeight: 800, fontSize: 40, color: C.textFaint }}>{vs}</div>
        {side(right, 'right')}
      </div>
      <Note text={s.note} style={{ textAlign: 'center', maxWidth: 1500 }} />
    </Stage>
  );
};
