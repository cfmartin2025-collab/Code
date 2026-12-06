/**
 * Fake HMI overview tiles (generic, not modeled on any vendor's HMI).
 * Steps (cumulative): { show: n tiles, flag: [idx], truth: [idx], comm: 'OK'|'FAIL', banner }
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, revealStyle, stepState, useStep, useStepStarts } from '../engine/steps';
import { Panel, Chip, Note } from './ui';

interface Tile { tag: string; label: string; value: string; units: string; truth?: string; cause?: string }
interface Step { show: number; flag: number[]; truth: number[]; comm: string; banner: string; site: string }
export interface HmiTilesProps { site?: string; tiles: Tile[]; steps?: Partial<Step>[] }

const C = theme.color;

export const HmiTiles: React.FC<HmiTilesProps> = ({ site = 'SITE 01 — COMPRESSOR', tiles, steps }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const show = s.show ?? tiles.length;
  const firstIdx = (pred: (st: Partial<Step>) => boolean) => {
    for (let i = 0; i < (steps?.length ?? 0); i++) if (pred(stepState<Step>(steps, i))) return i;
    return Infinity;
  };
  const comm = s.comm ?? 'OK';
  return (
    <div style={{ position: 'absolute', inset: 0, padding: `${theme.safe.y + 20}px ${theme.safe.x}px`, display: 'flex', flexDirection: 'column', gap: 50, justifyContent: 'center' }}>
      <div style={{ position: 'absolute', top: theme.safe.y, left: theme.safe.x, right: theme.safe.x, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontFamily: theme.font.mono, fontSize: theme.size.h2, color: C.textDim, letterSpacing: 2 }}>{s.site ?? site}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontFamily: theme.font.mono, fontSize: theme.size.small, color: C.textDim }}>
          COMMS
          <Chip color={comm === 'OK' ? C.ok : C.bad} solid>{comm === 'OK' ? '● OK' : '● ' + comm}</Chip>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(tiles.length, 3)}, 1fr)`, gap: 40 }}>
        {tiles.map((t, i) => {
          const showStep = firstIdx((st) => (st.show ?? tiles.length) > i);
          const p = revealAt(frame, fps, i < show ? (starts[showStep] ?? 0) + i * 6 : Infinity);
          const flagged = (s.flag ?? []).includes(i);
          const truthed = (s.truth ?? []).includes(i);
          const tp = truthed ? revealAt(frame, fps, starts[firstIdx((st) => (st.truth ?? []).includes(i))]) : 0;
          return (
            <Panel key={i} edge={flagged ? C.bad : undefined} style={{ ...revealStyle(p, 30), padding: 40, minHeight: 420, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontFamily: theme.font.mono, fontSize: 24, color: C.textFaint }}>{t.tag}</div>
              <div style={{ fontFamily: theme.font.sans, fontSize: theme.size.small + 2, color: C.textDim, fontWeight: 600 }}>{t.label}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
                <span style={{ fontFamily: theme.font.mono, fontSize: 112, fontWeight: 700, color: flagged ? C.bad : C.data, textDecoration: truthed ? 'line-through' : 'none', opacity: truthed ? 0.55 : 1 }}>{t.value}</span>
                <span style={{ fontFamily: theme.font.mono, fontSize: 34, color: C.textDim }}>{t.units}</span>
              </div>
              {t.truth && (
                <div style={{ ...revealStyle(tp, 12), fontFamily: theme.font.mono, fontSize: 36, color: C.ok }}>
                  actual: {t.truth} {t.units}
                  {t.cause && <div style={{ fontFamily: theme.font.sans, fontSize: 26, color: C.accent, marginTop: 8 }}>{t.cause}</div>}
                </div>
              )}
              {flagged && !truthed && (
                <div style={{ fontFamily: theme.font.sans, fontSize: 30, color: C.bad, opacity: interpolate(Math.sin(frame / 5), [-1, 1], [0.4, 1]), fontWeight: 700 }}>? ? ?</div>
              )}
            </Panel>
          );
        })}
      </div>
      <Note text={s.banner} p={s.banner ? 1 : 0} style={{ textAlign: 'center', fontSize: theme.size.h2, fontWeight: 700 }} />
    </div>
  );
};
