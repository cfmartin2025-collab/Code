/** Series title card / end card. Steps: 0 = title, 1 = subtitle line(s). */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, revealStyle, useStepStarts } from '../engine/steps';
import { Chip, RichText } from './ui';

export interface TitleCardProps {
  series?: string;
  episode?: string;          // "EPISODE 01"
  title: string;
  subtitle?: string;
  lines?: string[];          // optional list revealed one per step starting at step 1
}

export const TitleCard: React.FC<TitleCardProps> = ({ series, episode, title, subtitle, lines }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const starts = useStepStarts();
  const p0 = revealAt(frame, fps, starts[0]);
  const pSub = revealAt(frame, fps, starts[0] + 10);
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: `0 ${theme.safe.x + 40}px` }}>
      <div style={{ ...revealStyle(p0), display: 'flex', gap: 18, marginBottom: 30 }}>
        {series && <Chip>{series.toUpperCase()}</Chip>}
        {episode && <Chip color={theme.color.data}>{episode}</Chip>}
      </div>
      <div style={{ ...revealStyle(p0, 40), fontFamily: theme.font.sans, fontWeight: 800, fontSize: theme.size.title * 1.25, color: theme.color.text, lineHeight: 1.02, letterSpacing: -2 }}>
        {title}
      </div>
      <div style={{ height: 8, width: 260 * p0, background: theme.color.accent, margin: '34px 0', borderRadius: 4 }} />
      {subtitle && <div style={{ ...revealStyle(pSub), fontFamily: theme.font.sans, fontSize: theme.size.h2, color: theme.color.textDim }}><RichText text={subtitle} /></div>}
      {lines && (
        <div style={{ marginTop: 40, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {lines.map((l, i) => (
            <div key={i} style={{ ...revealStyle(revealAt(frame, fps, starts[i + 1] ?? Infinity)), fontFamily: theme.font.sans, fontSize: theme.size.body, color: theme.color.text }}>
              <RichText text={l} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
