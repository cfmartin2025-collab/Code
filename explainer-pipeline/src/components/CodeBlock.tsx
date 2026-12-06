/**
 * Code / config block with lightweight syntax highlighting (ST-ish, generic).
 * Steps (cumulative): { show: n lines, highlight: [line idx], note, type: bool (typewriter on new lines) }
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, revealStyle, stepState, useStep, useStepStarts } from '../engine/steps';
import { Stage, Note, Panel, Chip } from './ui';

interface Step { show: number; highlight: number[]; note: string }
export interface CodeBlockProps { title?: string; tag?: string; lines: string[]; steps?: Partial<Step>[]; fontSize?: number; width?: number }

const C = theme.color;
const KW = /\b(IF|THEN|ELSE|ELSIF|END_IF|FOR|TO|DO|END_FOR|CASE|OF|END_CASE|AND|OR|NOT|XOR|WHILE|END_WHILE|RETURN|TRUE|FALSE|COP|CPS|SWPB|MOV|function|const|let|return|read|write)\b/g;
const TYPES = /\b(INT|UINT|DINT|UDINT|REAL|BOOL|WORD|DWORD|SINT|float32|int16|uint16)\b/g;

/** Tokenize one line into colored spans. Order: comment > string > number/hex > keyword > type. */
function highlight(line: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const cIdx = line.search(/\/\/|\(\*|#(?!\w*#)/);
  let code = line, comment = '';
  if (line.includes('//')) { const i = line.indexOf('//'); code = line.slice(0, i); comment = line.slice(i); }
  else if (cIdx >= 0 && line.slice(cIdx).startsWith('(*')) { code = line.slice(0, cIdx); comment = line.slice(cIdx); }
  const re = /("[^"]*"|'[^']*'|16#[0-9A-Fa-f_]+|0x[0-9A-Fa-f]+|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b|[^\w\s]+|\s+)/g;
  let m: RegExpExecArray | null; let k = 0;
  while ((m = re.exec(code))) {
    const t = m[0];
    let color: string = C.syn.plain;
    if (/^["']/.test(t)) color = C.syn.string;
    else if (/^(16#|0x|\d)/.test(t)) color = C.syn.number;
    else if (t.match(KW) && t.match(KW)![0] === t) color = C.syn.keyword;
    else if (t.match(TYPES) && t.match(TYPES)![0] === t) color = C.syn.type;
    else if (/^[^\w\s]+$/.test(t)) color = C.textDim;
    KW.lastIndex = 0; TYPES.lastIndex = 0;
    out.push(<span key={k++} style={{ color }}>{t}</span>);
  }
  if (comment) out.push(<span key={k++} style={{ color: C.syn.comment, fontStyle: 'italic' }}>{comment}</span>);
  return out;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ title, tag, lines, steps, fontSize = theme.size.code, width = 1500 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const show = s.show ?? lines.length;
  const hl = s.highlight ?? [];
  const appearStep = (i: number) => { for (let k = 0; k < (steps?.length ?? 1); k++) if ((stepState<Step>(steps, k).show ?? lines.length) > i) return k; return Infinity; };
  return (
    <Stage>
      <Panel style={{ width, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 28px', background: C.panelHi, borderBottom: `2px solid ${C.panelEdge}` }}>
          {['#FF5C5C', '#FFB000', '#3DDC84'].map((c) => <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c, opacity: 0.7 }} />)}
          <div style={{ fontFamily: theme.font.mono, fontSize: 24, color: C.textDim, marginLeft: 10 }}>{title}</div>
          {tag && <Chip color={C.warn} style={{ marginLeft: 'auto', fontSize: 20 }}>{tag}</Chip>}
        </div>
        <div style={{ padding: '22px 0' }}>
          {lines.map((ln, i) => {
            const k = appearStep(i);
            const p = i < show ? revealAt(frame, fps, (starts[k] ?? 0) + (i - firstLineOfStep(k)) * 4) : 0;
            const on = hl.includes(i);
            return (
              <div key={i} style={{ ...revealStyle(p, 8), display: 'flex', fontFamily: theme.font.mono, fontSize, lineHeight: 1.55, whiteSpace: 'pre', background: on ? 'rgba(255,176,0,0.12)' : 'transparent', boxShadow: on ? `inset 6px 0 0 ${C.accent}` : 'none', opacity: i < show ? p * (hl.length && !on ? 0.55 : 1) : 0 }}>
                <span style={{ width: 80, textAlign: 'right', paddingRight: 24, color: C.textFaint }}>{i + 1}</span>
                <span>{highlight(ln)}</span>
              </div>
            );
          })}
        </div>
      </Panel>
      <Note text={s.note} style={{ textAlign: 'center', maxWidth: 1500 }} />
    </Stage>
  );

  function firstLineOfStep(k: number) {
    const prev = k > 0 ? stepState<Step>(steps, k - 1).show ?? 0 : 0;
    return Math.min(prev, lines.length);
  }
};
