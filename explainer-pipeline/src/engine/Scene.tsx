/** Renders one scene: background, header, the registered component, mascot, optional captions. */
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { theme } from '../../theme/theme';
import type { SceneTimeline, MascotCue } from '../types';
import { StepProvider, revealAt, revealStyle } from './steps';
import { registry } from '../components/registry';
import { Background } from '../components/ui';
import { MascotWithBubble } from '../components/Mascot';
import { useFonts } from './fonts';

const C = theme.color;

const Header: React.FC<{ kicker?: string; title?: string }> = ({ kicker, title }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = revealAt(frame, fps, 0);
  if (!title && !kicker) return null;
  return (
    <div style={{ position: 'absolute', left: theme.safe.x, top: theme.safe.y - 10, ...revealStyle(p, -16) }}>
      {kicker && <div style={{ fontFamily: theme.font.mono, fontSize: 26, fontWeight: 800, color: C.accent, letterSpacing: 3 }}>{kicker}</div>}
      {title && <div style={{ fontFamily: theme.font.sans, fontSize: theme.size.h1, fontWeight: 800, color: C.text, letterSpacing: -1 }}>{title}</div>}
    </div>
  );
};

const Mascot: React.FC<{ cues: MascotCue[]; stepStarts: number[]; anchor: 'top' | 'bottom' }> = ({ cues, stepStarts, anchor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // active cue = last cue whose step has started
  let active: MascotCue | undefined; let activeStart = 0;
  for (const c of cues) { const st = stepStarts[c.step] ?? Infinity; if (frame >= st) { active = c; activeStart = st; } }
  if (!active || active.hide) return null;
  const p = revealAt(frame, fps, activeStart);
  return <MascotWithBubble key={activeStart} mood={active.mood ?? 'neutral'} say={active.say} position={active.position} p={p} anchor={anchor} />;
};

const Captions: React.FC<{ cues: SceneTimeline['captions'] }> = ({ cues }) => {
  const frame = useCurrentFrame();
  const cue = cues.find((c) => frame >= c.start && frame < c.end);
  if (!cue) return null;
  const o = interpolate(frame, [cue.start, cue.start + 4, cue.end - 4, cue.end], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: theme.caption.bottom, display: 'flex', justifyContent: 'center', opacity: o }}>
      <div style={{ maxWidth: 1400, padding: '10px 24px', background: theme.caption.bg, borderRadius: 10, fontFamily: theme.font.sans, fontWeight: 600, fontSize: theme.size.caption, color: theme.caption.color, textAlign: 'center', whiteSpace: 'pre-line', lineHeight: 1.3 }}>{cue.text}</div>
    </div>
  );
};

export const Scene: React.FC<SceneTimeline> = (tl) => {
  useFonts();
  const Comp = registry[tl.component];
  const hasHeader = tl.component !== 'TitleCard' && tl.component !== 'HmiTiles' && !!(tl.title || tl.kicker);
  const frame = useCurrentFrame();
  // short fade in/out at scene boundaries so hard cuts don't feel abrupt
  const fade = interpolate(frame, [0, 8, tl.durationInFrames - 8, tl.durationInFrames], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill style={{ opacity: fade }}>
        <Background />
        <StepProvider stepStarts={tl.stepStarts}>
          {hasHeader && <Header kicker={tl.kicker} title={tl.title} />}
          {Comp ? <Comp {...tl.props} /> : <div style={{ color: C.bad, fontSize: 60, padding: 200 }}>Unknown component: {tl.component}</div>}
          <Mascot cues={tl.mascot} stepStarts={tl.stepStarts} anchor={hasHeader ? 'top' : 'bottom'} />
        </StepProvider>
        {tl.burnCaptions && <Captions cues={tl.captions} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
