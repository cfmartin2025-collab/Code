/**
 * Grid-layout flowchart. Nodes are placed by (col,row); edges are straight/elbow SVG arrows.
 * Steps (cumulative): { show: n nodes (in array order), active: [ids], dim: bool, note }
 * Edges appear once both endpoints are visible.
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, stepState, useStep, useStepStarts } from '../engine/steps';
import { Note, RichText, col } from './ui';

interface Node { id: string; text: string; kind?: 'start' | 'decision' | 'action' | 'end'; col: number; row: number; color?: string }
interface Edge { from: string; to: string; label?: string }
interface Step { show: number; active: string[]; note: string }
export interface FlowchartProps { nodes: Node[]; edges: Edge[]; cols?: number; rows?: number; steps?: Partial<Step>[]; nodeW?: number; nodeH?: number }

const C = theme.color;

export const Flowchart: React.FC<FlowchartProps> = ({ nodes, edges, cols, rows, steps, nodeW = 380, nodeH = 120 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const show = s.show ?? nodes.length;
  const nc = cols ?? Math.max(...nodes.map((n) => n.col)) + 1;
  const nr = rows ?? Math.max(...nodes.map((n) => n.row)) + 1;
  const W = 1680, H = 740, x0 = (1920 - W) / 2, y0 = 210;
  const cx = (c: number) => x0 + (W / nc) * (c + 0.5);
  const cy = (r: number) => y0 + (H / nr) * (r + 0.5);
  const appear = (i: number) => { for (let k = 0; k < (steps?.length ?? 1); k++) if ((stepState<Step>(steps, k).show ?? nodes.length) > i) return starts[k] ?? Infinity; return Infinity; };
  const idx = Object.fromEntries(nodes.map((n, i) => [n.id, i]));
  const active = s.active ?? [];
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill={C.textDim} /></marker>
          <marker id="arrA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill={C.accent} /></marker>
        </defs>
        {edges.map((e, i) => {
          const a = nodes[idx[e.from]], b = nodes[idx[e.to]];
          if (!a || !b) return null;
          const p = Math.min(idx[e.from] < show ? revealAt(frame, fps, appear(idx[e.from])) : 0, idx[e.to] < show ? revealAt(frame, fps, appear(idx[e.to])) : 0);
          const hot = active.includes(e.from) && active.includes(e.to);
          // connect from edge of box to edge of box
          let x1 = cx(a.col), y1 = cy(a.row), x2 = cx(b.col), y2 = cy(b.row);
          let d: string;
          if (a.col === b.col) { y1 += Math.sign(y2 - y1) * nodeH / 2; y2 -= Math.sign(y2 - y1) * (nodeH / 2 + 4); d = `M${x1} ${y1} L${x2} ${y2}`; }
          else if (a.row === b.row) { x1 += Math.sign(x2 - x1) * nodeW / 2; x2 -= Math.sign(x2 - x1) * (nodeW / 2 + 4); d = `M${x1} ${y1} L${x2} ${y2}`; }
          else { x1 += Math.sign(x2 - x1) * nodeW / 2; y2 -= Math.sign(y2 - y1) * (nodeH / 2 + 4); d = `M${x1} ${y1} L${x2} ${y1} L${x2} ${y2}`; }
          const lx = a.row === b.row || a.col === b.col ? (x1 + x2) / 2 : (x1 + x2) / 2;
          const ly = a.row === b.row || a.col === b.col ? (y1 + y2) / 2 : y1;
          return (
            <g key={i} opacity={p}>
              <path d={d} stroke={hot ? C.accent : C.textDim} strokeWidth={hot ? 5 : 3} fill="none" markerEnd={`url(#${hot ? 'arrA' : 'arr'})`} />
              {e.label && <text x={lx} y={ly - 12} fill={hot ? C.accent : C.textDim} fontFamily={theme.font.sans} fontSize={26} fontWeight={700} textAnchor="middle" style={{ paintOrder: 'stroke', stroke: C.bg, strokeWidth: 8 }}>{e.label}</text>}
            </g>
          );
        })}
      </svg>
      {nodes.map((n, i) => {
        const p = i < show ? revealAt(frame, fps, appear(i)) : 0;
        const on = active.includes(n.id);
        const base = n.color ? col(n.color) : n.kind === 'decision' ? C.data : n.kind === 'end' ? C.ok : n.kind === 'start' ? C.accent : C.violet;
        const dimmed = active.length > 0 && !on;
        return (
          <div key={n.id} style={{
            position: 'absolute', left: cx(n.col) - nodeW / 2, top: cy(n.row) - nodeH / 2, width: nodeW, height: nodeH,
            opacity: p * (dimmed ? 0.4 : 1), transform: `scale(${0.85 + 0.15 * p + (on ? 0.05 : 0)})`,
            borderRadius: n.kind === 'decision' ? 60 : n.kind === 'start' || n.kind === 'end' ? nodeH / 2 : 14,
            border: `3px solid ${on ? C.accent : base}`, background: on ? `${C.accent}22` : C.panel,
            display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 22px',
            fontFamily: theme.font.sans, fontSize: 28, fontWeight: 700, color: C.text, lineHeight: 1.2,
            boxShadow: on ? `0 0 40px ${C.accent}55` : '0 10px 30px rgba(0,0,0,0.4)',
          }}><span><RichText text={n.text} /></span></div>
        );
      })}
      <div style={{ position: 'absolute', left: theme.safe.x, right: theme.safe.x, bottom: 120 }}>
        <Note text={s.note} style={{ textAlign: 'center' }} />
      </div>
    </div>
  );
};
