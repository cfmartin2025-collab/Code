/**
 * "Probe" — a small flat-vector multimeter. Eyes live on the LCD, mood changes the eyes/mouth.
 * Original design; intentionally not styled after any real meter brand.
 */
import React from 'react';
import { useCurrentFrame, interpolate } from 'remotion';
import { theme } from '../../theme/theme';
import type { Mood } from '../types';
import { RichText } from './ui';

const M = theme.mascot;

const Eyes: React.FC<{ mood: Mood; blink: boolean }> = ({ mood, blink }) => {
  const ink = M.lcdInk;
  if (blink && mood !== 'alarmed') return (<g stroke={ink} strokeWidth={5} strokeLinecap="round"><line x1={62} y1={70} x2={82} y2={70} /><line x1={118} y1={70} x2={138} y2={70} /></g>);
  switch (mood) {
    case 'alarmed':
      return (<g fill="none" stroke={ink} strokeWidth={5}><circle cx={72} cy={68} r={11} /><circle cx={128} cy={68} r={11} /><circle cx={72} cy={68} r={2} fill={ink} /><circle cx={128} cy={68} r={2} fill={ink} /></g>);
    case 'judging':
      return (<g stroke={ink} strokeWidth={5} strokeLinecap="round"><line x1={58} y1={64} x2={86} y2={70} /><line x1={142} y1={64} x2={114} y2={70} /><circle cx={74} cy={76} r={4} fill={ink} /><circle cx={126} cy={76} r={4} fill={ink} /></g>);
    case 'smug':
      return (<g fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round"><path d="M60 72 Q72 60 84 72" /><path d="M116 72 Q128 60 140 72" /></g>);
    case 'thinking':
      return (<g fill={ink}><circle cx={76} cy={64} r={6} /><circle cx={132} cy={64} r={6} /></g>);
    default:
      return (<g fill={ink}><circle cx={72} cy={68} r={7} /><circle cx={128} cy={68} r={7} /></g>);
  }
};

const Mouth: React.FC<{ mood: Mood }> = ({ mood }) => {
  const ink = M.lcdInk;
  const d = {
    neutral: 'M88 96 L112 96',
    judging: 'M86 98 L114 94',
    alarmed: 'M92 98 Q100 88 108 98 Q100 104 92 98',
    smug: 'M84 94 Q104 104 116 90',
    thinking: 'M90 98 Q100 94 110 98',
  }[mood];
  return <path d={d} stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />;
};

export const MascotFigure: React.FC<{ mood?: Mood; size?: number; frame?: number }> = ({ mood = 'neutral', size = 220, frame = 0 }) => {
  const bob = Math.sin(frame / 18) * 4;
  const blink = frame % 110 > 104;
  return (
    <svg width={size} height={size * 1.4} viewBox="0 0 200 280" style={{ overflow: 'visible', transform: `translateY(${bob}px)` }}>
      {/* test leads */}
      <path d="M70 250 C 60 275, 30 270, 20 240" stroke="#C83A3A" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M130 250 C 140 275, 170 270, 180 240" stroke="#1A1A1A" strokeWidth={8} fill="none" strokeLinecap="round" />
      <rect x={14} y={222} width={12} height={26} rx={4} fill="#C83A3A" />
      <rect x={174} y={222} width={12} height={26} rx={4} fill="#3A3A3A" />
      {/* bumper + body */}
      <rect x={20} y={10} width={160} height={250} rx={34} fill={M.bumper} />
      <rect x={32} y={22} width={136} height={226} rx={24} fill={M.body} />
      {/* LCD */}
      <rect x={46} y={36} width={108} height={84} rx={10} fill={M.lcd} />
      <Eyes mood={mood} blink={blink} />
      <Mouth mood={mood} />
      {/* dial */}
      <circle cx={100} cy={180} r={40} fill="#1B222C" stroke="#3A4656" strokeWidth={4} />
      <line x1={100} y1={180} x2={100 + 28 * Math.cos(-1.1)} y2={180 + 28 * Math.sin(-1.1)} stroke={theme.color.accent} strokeWidth={7} strokeLinecap="round" />
      {[...Array(7)].map((_, i) => { const a = Math.PI * (0.9 + i * 0.2); return <circle key={i} cx={100 + 52 * Math.cos(a)} cy={180 + 52 * Math.sin(a)} r={3} fill="#5B6878" />; })}
    </svg>
  );
};

export const MascotWithBubble: React.FC<{ mood: Mood; say?: string; position?: 'left' | 'right'; p: number; anchor?: 'top' | 'bottom' }> = ({ mood, say, position = 'right', p, anchor = 'bottom' }) => {
  const frame = useCurrentFrame();
  const x = interpolate(p, [0, 1], [position === 'right' ? 260 : -260, 0]);
  const side = position === 'right' ? { right: 40 } : { left: 40 };
  return (
    <div style={{ position: 'absolute', ...(anchor === 'top' ? { top: 18 } : { bottom: 24 }), ...side, transform: `translateX(${x}px)`, display: 'flex', flexDirection: position === 'right' ? 'row' : 'row-reverse', alignItems: 'flex-start', gap: 12 }}>
      {say && (
        <div style={{
          maxWidth: 440, marginTop: 10, padding: '16px 22px', background: theme.color.text, color: theme.color.bg,
          borderRadius: 18, fontFamily: theme.font.sans, fontWeight: 700, fontSize: 30, lineHeight: 1.25, opacity: p,
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
        }}><RichText text={say} accent="#B25E00" /></div>
      )}
      <MascotFigure mood={mood} size={anchor === 'top' ? 118 : 150} frame={frame} />
    </div>
  );
};
