/** Shared building blocks: background, panels, chips, notes. */
import React from 'react';
import { theme } from '../../theme/theme';
import { revealStyle } from '../engine/steps';

const C = theme.color;

/** Resolve a color name from the script ("accent", "bad", "data"...) or pass through a hex. */
export function col(name?: string, fallback: string = C.text): string {
  if (!name) return fallback;
  const map: Record<string, string> = {
    accent: C.accent, data: C.data, ok: C.ok, bad: C.bad, warn: C.warn, violet: C.violet,
    dim: C.textDim, text: C.text, faint: C.textFaint,
  };
  return map[name] ?? name;
}

export const Background: React.FC = () => (
  <div style={{
    position: 'absolute', inset: 0, background: C.bg,
    backgroundImage: `linear-gradient(${C.bgGrid} 1px, transparent 1px), linear-gradient(90deg, ${C.bgGrid} 1px, transparent 1px)`,
    backgroundSize: '60px 60px',
  }}>
    {/* vignette so the grid doesn't fight the content */}
    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, rgba(11,15,20,0) 30%, rgba(11,15,20,0.85) 100%)' }} />
  </div>
);

export const Panel: React.FC<{ style?: React.CSSProperties; children: React.ReactNode; edge?: string }> = ({ style, children, edge }) => (
  <div style={{
    background: C.panel, border: `2px solid ${edge ?? C.panelEdge}`, borderRadius: theme.radius,
    boxShadow: '0 20px 60px rgba(0,0,0,0.45)', ...style,
  }}>{children}</div>
);

/** Small rounded label. */
export const Chip: React.FC<{ color?: string; children: React.ReactNode; style?: React.CSSProperties; solid?: boolean }> = ({ color = C.accent, children, style, solid }) => (
  <span style={{
    display: 'inline-block', padding: '6px 16px', borderRadius: 999,
    border: `2px solid ${color}`, color: solid ? C.bg : color, background: solid ? color : 'transparent',
    fontFamily: theme.font.mono, fontSize: theme.size.small, fontWeight: 700, letterSpacing: 1, ...style,
  }}>{children}</span>
);

/** Note line under a diagram. Supports **bold** -> accent color. */
export const Note: React.FC<{ text?: string; p?: number; color?: string; style?: React.CSSProperties }> = ({ text, p = 1, color, style }) => {
  if (!text) return <div style={{ minHeight: 50, ...style }} />;
  return (
    <div style={{ ...revealStyle(p, 16), fontFamily: theme.font.sans, fontSize: theme.size.body, color: color ?? C.text, lineHeight: 1.35, ...style }}>
      <RichText text={text} />
    </div>
  );
};

/** Minimal inline markup: **accent**, `mono`. */
export const RichText: React.FC<{ text: string; accent?: string }> = ({ text, accent = C.accent }) => {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith('**')) return <span key={i} style={{ color: accent, fontWeight: 700 }}>{p.slice(2, -2)}</span>;
        if (p.startsWith('`')) return <span key={i} style={{ fontFamily: theme.font.mono, color: C.data }}>{p.slice(1, -1)}</span>;
        return <span key={i}>{p}</span>;
      })}
    </>
  );
};

/** Content area below the scene header. */
export const Stage: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{
    position: 'absolute', left: theme.safe.x, right: theme.safe.x, top: 210, bottom: 110,
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 36, ...style,
  }}>{children}</div>
);
