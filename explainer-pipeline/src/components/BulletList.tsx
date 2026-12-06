/**
 * Numbered/bulleted list (roadmaps, checklists, recaps).
 * Steps (cumulative): { show: n, active: idx, done: [idx], note }
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, revealStyle, stepState, useStep, useStepStarts } from '../engine/steps';
import { Stage, RichText, Note } from './ui';

interface Item { text: string; sub?: string }
interface Step { show: number; active: number; done: number[]; note: string }
export interface BulletListProps { items: (Item | string)[]; numbered?: boolean; steps?: Partial<Step>[] }

const C = theme.color;

export const BulletList: React.FC<BulletListProps> = ({ items, numbered = true, steps }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const show = s.show ?? items.length;
  // find the step at which item i first became visible
  const appearStep = (i: number) => {
    for (let k = 0; k < (steps?.length ?? 1); k++) if ((stepState<Step>(steps, k).show ?? items.length) > i) return k;
    return Infinity;
  };
  return (
    <Stage style={{ alignItems: 'stretch' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 26, width: 1400, alignSelf: 'center' }}>
        {items.map((raw, i) => {
          const it = typeof raw === 'string' ? { text: raw } : raw;
          const vis = i < show;
          const k = appearStep(i);
          const p = vis ? revealAt(frame, fps, (starts[k] ?? 0) + (k === 0 ? i * 8 : 0)) : 0;
          const active = s.active === i;
          const done = (s.done ?? []).includes(i);
          const color = active ? C.accent : done ? C.textDim : C.text;
          return (
            <div key={i} style={{ ...revealStyle(p, 20), display: 'flex', gap: 30, alignItems: 'center', padding: '18px 28px', borderRadius: theme.radius, background: active ? 'rgba(255,176,0,0.08)' : 'transparent', border: `2px solid ${active ? C.accent : 'transparent'}` }}>
              <div style={{ width: 70, height: 70, borderRadius: 14, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: theme.font.mono, fontWeight: 800, fontSize: 34, background: done ? C.ok : active ? C.accent : C.panelEdge, color: done || active ? C.bg : C.text }}>
                {done ? '✓' : numbered ? i + 1 : '•'}
              </div>
              <div>
                <div style={{ fontFamily: theme.font.sans, fontSize: theme.size.h2, fontWeight: 700, color, textDecoration: done ? 'none' : 'none' }}><RichText text={it.text} /></div>
                {it.sub && <div style={{ fontFamily: theme.font.sans, fontSize: theme.size.small, color: C.textDim, marginTop: 4 }}><RichText text={it.sub} /></div>}
              </div>
            </div>
          );
        })}
      </div>
      <Note text={s.note} style={{ textAlign: 'center' }} />
    </Stage>
  );
};
