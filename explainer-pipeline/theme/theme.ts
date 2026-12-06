/**
 * THEME — single source of truth for the channel look.
 * Every component reads from here. Change a color here, every episode follows.
 * (Changing this file invalidates the render cache for all scenes, by design.)
 */
export const theme = {
  video: { width: 1920, height: 1080, fps: 30 },

  color: {
    bg: '#0B0F14',          // page background
    bgGrid: '#141B23',      // faint engineering grid
    panel: '#121821',       // cards / tables
    panelEdge: '#243042',   // card borders
    panelHi: '#1A2330',     // zebra / hover rows
    text: '#E6EDF3',
    textDim: '#8B98A8',
    textFaint: '#55636F',

    accent: '#FFB000',      // primary accent (amber / alarm yellow)
    data: '#39C5F0',        // values, wire traffic
    ok: '#3DDC84',
    bad: '#FF5C5C',
    warn: '#FF8A3D',
    violet: '#B48CFF',

    // Byte colors for byte-order diagrams (A,B,C,D) — keep consistent across episodes
    byte: ['#FFB000', '#39C5F0', '#B48CFF', '#3DDC84'],

    // Syntax highlighting (code blocks)
    syn: {
      keyword: '#FF8A3D',
      number: '#39C5F0',
      string: '#3DDC84',
      comment: '#55636F',
      type: '#B48CFF',
      plain: '#E6EDF3',
    },
  },

  font: {
    sans: "'Inter', 'Helvetica Neue', Arial, sans-serif",
    mono: "'JetBrains Mono', 'SF Mono', Menlo, monospace",
  },

  size: {
    title: 96,
    h1: 64,
    h2: 44,
    body: 36,
    small: 28,
    code: 34,
    caption: 40,
  },

  radius: 14,
  safe: { x: 120, y: 90 },   // keep content inside YouTube-safe margins

  caption: {
    bg: 'rgba(5,8,12,0.82)',
    color: '#FFFFFF',
    maxCharsPerLine: 42,
    maxLines: 2,
    bottom: 70,
  },

  mascot: {
    name: 'Probe',
    body: '#2A3442',
    bumper: '#39C5F0',
    lcd: '#B9F5C8',
    lcdInk: '#0B2A14',
  },

  brand: {
    channel: "Why Won't It Talk?",   // placeholder until a channel name exists
    series: "Why Won't It Talk?",
  },

  motion: {
    // spring config used for reveals
    spring: { damping: 200, stiffness: 120, mass: 0.6 },
    revealFrames: 14,
  },
} as const;

export type Theme = typeof theme;
