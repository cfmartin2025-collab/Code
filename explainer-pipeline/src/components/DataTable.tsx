/**
 * Generic table — register maps, function-code tables, comparison grids.
 * Exported twice: DataTable and RegisterTable (same thing, register-flavored defaults).
 * Steps (cumulative): {
 *   show: n rows visible, highlight: { "<row>": "accent"|"bad"|"ok"|... },
 *   cells: { "<row>,<col>": "<color>" }, strike: [rows], note, cols: n visible columns
 * }
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, revealStyle, stepState, useStep, useStepStarts } from '../engine/steps';
import { Panel, Stage, Note, RichText, col } from './ui';

interface Step { show: number; cols: number; highlight: Record<string, string>; cells: Record<string, string>; strike: number[]; note: string; tag: Record<string, string> }
export interface DataTableProps {
  caption?: string;
  columns: string[];
  rows: (string | number)[][];
  mono?: number[];            // monospace column indices (default: all but last)
  widths?: number[];          // column widths in px
  steps?: Partial<Step>[];
  fontSize?: number;
}

const C = theme.color;

export const DataTable: React.FC<DataTableProps> = ({ caption, columns, rows, mono, widths, steps, fontSize = 36 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const show = s.show ?? rows.length;
  const ncols = s.cols ?? columns.length;
  const monoCols = mono ?? columns.map((_, i) => i).slice(0, -1);
  const appearStep = (i: number) => {
    for (let k = 0; k < (steps?.length ?? 1); k++) if ((stepState<Step>(steps, k).show ?? rows.length) > i) return k;
    return Infinity;
  };
  const colAppear = (c: number) => {
    for (let k = 0; k < (steps?.length ?? 1); k++) if ((stepState<Step>(steps, k).cols ?? columns.length) > c) return k;
    return Infinity;
  };
  const w = (i: number) => (widths?.[i] ? `${widths[i]}px` : '1fr');
  const grid = columns.map((_, i) => w(i)).join(' ');
  const cell: React.CSSProperties = { padding: '16px 26px', fontSize, display: 'flex', alignItems: 'center' };
  return (
    <Stage>
      {caption && <div style={{ fontFamily: theme.font.sans, fontSize: theme.size.small, color: C.textDim, letterSpacing: 2, textTransform: 'uppercase' }}>{caption}</div>}
      <Panel style={{ minWidth: 1200 }}>
        <div style={{ display: 'grid', gridTemplateColumns: grid, background: C.panelHi, borderBottom: `2px solid ${C.panelEdge}` }}>
          {columns.map((h, c) => {
            const p = revealAt(frame, fps, starts[colAppear(c)] ?? Infinity);
            return <div key={c} style={{ ...cell, opacity: c < ncols ? p : 0, fontFamily: theme.font.sans, fontWeight: 700, color: C.textDim, fontSize: fontSize * 0.75, letterSpacing: 1, textTransform: 'uppercase' }}>{h}</div>;
          })}
        </div>
        {rows.map((r, ri) => {
          const vis = ri < show;
          const k = appearStep(ri);
          const p = vis ? revealAt(frame, fps, (starts[k] ?? 0) + (k === 0 ? ri * 5 : 0)) : 0;
          const hl = s.highlight?.[String(ri)];
          const struck = (s.strike ?? []).includes(ri);
          const tag = s.tag?.[String(ri)];
          return (
            <div key={ri} style={{ ...revealStyle(p, 12), position: 'relative', display: 'grid', gridTemplateColumns: grid, background: hl ? `${col(hl)}22` : ri % 2 ? 'rgba(255,255,255,0.015)' : 'transparent', boxShadow: hl ? `inset 6px 0 0 ${col(hl)}` : 'none', opacity: vis ? p * (struck ? 0.35 : 1) : 0 }}>
              {r.map((v, ci) => {
                const cc = s.cells?.[`${ri},${ci}`];
                const cp = revealAt(frame, fps, starts[colAppear(ci)] ?? Infinity);
                return (
                  <div key={ci} style={{ ...cell, opacity: ci < ncols ? cp : 0, fontFamily: monoCols.includes(ci) ? theme.font.mono : theme.font.sans, color: cc ? col(cc) : hl ? C.text : C.text, fontWeight: cc ? 800 : 500, textDecoration: struck ? 'line-through' : 'none' }}>
                    <RichText text={String(v)} />
                  </div>
                );
              })}
              {tag && <div style={{ position: 'absolute', right: -16, top: '50%', transform: 'translate(100%,-50%)', fontFamily: theme.font.sans, fontWeight: 800, fontSize: 30, color: col(hl ?? 'accent') }}>◀ {tag}</div>}
            </div>
          );
        })}
      </Panel>
      <Note text={s.note} style={{ textAlign: 'center', maxWidth: 1500 }} />
    </Stage>
  );
};

export const RegisterTable = DataTable;
