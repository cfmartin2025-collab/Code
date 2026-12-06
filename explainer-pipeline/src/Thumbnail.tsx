/** 1280x720 thumbnail template. Big readable headline, mascot, faint register noise behind. */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { theme } from '../theme/theme';
import type { ThumbnailProps } from './types';
import { MascotFigure } from './components/Mascot';
import { useFonts } from './engine/fonts';

const C = theme.color;

export const Thumbnail: React.FC<ThumbnailProps> = ({ headline, sub, badge, mood = 'alarmed', bgCode = [] }) => {
  useFonts();
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: `linear-gradient(${C.bgGrid} 1px, transparent 1px), linear-gradient(90deg, ${C.bgGrid} 1px, transparent 1px)`, backgroundSize: '40px 40px' }} />
      <div style={{ position: 'absolute', right: -40, top: 20, fontFamily: theme.font.mono, fontSize: 30, lineHeight: 1.5, color: C.textFaint, opacity: 0.55, whiteSpace: 'pre', transform: 'rotate(-4deg)' }}>
        {bgCode.join('\n')}
      </div>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(11,15,20,0.97) 45%, rgba(11,15,20,0.4) 100%)' }} />
      <div style={{ position: 'absolute', left: 60, top: 50, display: 'flex', gap: 14 }}>
        <span style={{ padding: '6px 18px', borderRadius: 8, background: C.accent, color: C.bg, fontFamily: theme.font.sans, fontWeight: 800, fontSize: 30 }}>{theme.brand.series.toUpperCase()}</span>
        {badge && <span style={{ padding: '6px 18px', borderRadius: 8, border: `3px solid ${C.data}`, color: C.data, fontFamily: theme.font.mono, fontWeight: 800, fontSize: 28 }}>{badge}</span>}
      </div>
      <div style={{ position: 'absolute', left: 60, top: 150, width: 860, fontFamily: theme.font.sans, fontWeight: 800, fontSize: 150, lineHeight: 0.95, color: C.text, letterSpacing: -4, whiteSpace: 'pre-line' }}>
        {headline.split('|').map((part, i) => <span key={i} style={{ color: i % 2 ? C.accent : C.text }}>{part}</span>)}
      </div>
      {sub && <div style={{ position: 'absolute', left: 64, bottom: 60, fontFamily: theme.font.mono, fontSize: 44, fontWeight: 700, color: C.data }}>{sub}</div>}
      <div style={{ position: 'absolute', right: 70, bottom: 40 }}><MascotFigure mood={mood} size={300} /></div>
    </AbsoluteFill>
  );
};
