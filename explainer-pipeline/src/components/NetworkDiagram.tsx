/**
 * Simple network / wiring drawing: devices as boxes at fractional (x,y), links as lines,
 * animated "packets" travelling along links.
 * Steps (cumulative): {
 *   show: n devices, dead: [ids], packets: [{ link: idx, color, label, back: bool }], note,
 *   highlight: [ids]
 * }
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { revealAt, stepState, useStep, useStepStarts } from '../engine/steps';
import { Note, col } from './ui';

type Kind = 'plc' | 'hmi' | 'rtu' | 'vfd' | 'gateway' | 'meter' | 'switch' | 'laptop';
interface Device { id: string; label: string; sub?: string; kind?: Kind; x: number; y: number }
interface Link { from: string; to: string; kind?: 'serial' | 'ethernet'; label?: string }
interface Packet { link?: number; to?: string; from?: string; color?: string; label?: string; back?: boolean; speed?: number }
interface Step { show: number; dead: string[]; packets: Packet[]; note: string; highlight: string[] }
export interface NetworkDiagramProps { devices: Device[]; links?: Link[]; bus?: { y: number; x1: number; x2: number; label?: string }; steps?: Partial<Step>[] }

const C = theme.color;
const ICON: Record<Kind, string> = { plc: 'PLC', hmi: 'HMI', rtu: 'RTU', vfd: 'VFD', gateway: 'GW', meter: 'MTR', switch: 'SW', laptop: 'PC' };

export const NetworkDiagram: React.FC<NetworkDiagramProps> = ({ devices, links = [], bus, steps }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useStep();
  const starts = useStepStarts();
  const s = stepState<Step>(steps, step);
  const show = s.show ?? devices.length;
  const X = (f: number) => 260 + f * 1400, Y = (f: number) => 330 + f * 520;
  const pos = Object.fromEntries(devices.map((d) => [d.id, { x: X(d.x), y: Y(d.y) }]));
  const appear = (i: number) => { for (let k = 0; k < (steps?.length ?? 1); k++) if ((stepState<Step>(steps, k).show ?? devices.length) > i) return starts[k] ?? Infinity; return Infinity; };
  const dead = s.dead ?? [];
  const hl = s.highlight ?? [];
  const since = frame - (starts[step] ?? 0);
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {bus && (
          <g>
            <line x1={X(bus.x1)} y1={Y(bus.y)} x2={X(bus.x2)} y2={Y(bus.y)} stroke={C.accent} strokeWidth={6} strokeDasharray="2 0" />
            {devices.map((d, i) => {
              const p = i < show ? revealAt(frame, fps, appear(i)) : 0;
              return <line key={d.id} x1={pos[d.id].x} y1={Y(bus.y)} x2={pos[d.id].x} y2={pos[d.id].y} stroke={C.accent} strokeWidth={4} strokeDasharray="12 8" opacity={p} />;
            })}
            {bus.label && <text x={X(bus.x1)} y={Y(bus.y) - 18} fill={C.accent} fontFamily={theme.font.mono} fontSize={26}>{bus.label}</text>}
          </g>
        )}
        {links.map((l, i) => {
          const a = pos[l.from], b = pos[l.to];
          if (!a || !b) return null;
          const p = Math.min(revealAt(frame, fps, appear(devices.findIndex((d) => d.id === l.from))), revealAt(frame, fps, appear(devices.findIndex((d) => d.id === l.to))));
          const c = l.kind === 'serial' ? C.accent : C.data;
          return (
            <g key={i} opacity={p}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c} strokeWidth={5} strokeDasharray={l.kind === 'serial' ? '14 8' : undefined} />
              {l.label && <text x={(a.x + b.x) / 2 + 14} y={(a.y + b.y) / 2 - 10} fill={c} fontFamily={theme.font.mono} fontSize={24} style={{ paintOrder: 'stroke', stroke: C.bg, strokeWidth: 8 }}>{l.label}</text>}
            </g>
          );
        })}
        {(s.packets ?? []).map((pk, i) => {
          // path: explicit link, or (bus mode) master -> bus -> target device
          let pts: { x: number; y: number }[] = [];
          if (pk.link !== undefined && links[pk.link]) pts = [pos[links[pk.link].from], pos[links[pk.link].to]];
          else if (bus && pk.to && pos[pk.to]) {
            const src = pos[pk.from ?? devices[0].id], dst = pos[pk.to], by = Y(bus.y);
            pts = [src, { x: src.x, y: by }, { x: dst.x, y: by }, dst];
          }
          if (pts.length < 2) return null;
          if (pk.back) pts = [...pts].reverse();
          const segLen = pts.slice(1).map((p, j) => Math.hypot(p.x - pts[j].x, p.y - pts[j].y));
          const total = segLen.reduce((a, b) => a + b, 0);
          const period = Math.round(fps * (pk.speed ?? 1.4));
          let d = (((since + i * 11) % period) / period) * total;
          let x = pts[0].x, y = pts[0].y;
          for (let j = 0; j < segLen.length; j++) {
            if (d <= segLen[j]) { const t = d / segLen[j]; x = pts[j].x + (pts[j + 1].x - pts[j].x) * t; y = pts[j].y + (pts[j + 1].y - pts[j].y) * t; break; }
            d -= segLen[j];
          }
          const c = col(pk.color, C.data);
          return (
            <g key={`p${i}`}>
              <circle cx={x} cy={y} r={13} fill={c} />
              <circle cx={x} cy={y} r={24} fill={c} opacity={0.25} />
              {pk.label && <text x={x + 34} y={y - 20} fill={c} fontFamily={theme.font.mono} fontSize={26} fontWeight={700} style={{ paintOrder: 'stroke', stroke: C.bg, strokeWidth: 8 }}>{pk.label}</text>}
            </g>
          );
        })}
      </svg>
      {devices.map((d, i) => {
        const p = i < show ? revealAt(frame, fps, appear(i)) : 0;
        const isDead = dead.includes(d.id);
        const on = hl.includes(d.id);
        const edge = isDead ? C.bad : on ? C.accent : C.panelEdge;
        return (
          <div key={d.id} style={{ position: 'absolute', left: pos[d.id].x - 130, top: pos[d.id].y - 70, width: 260, height: 140, opacity: p, transform: `scale(${0.8 + 0.2 * p})`,
            background: C.panel, border: `3px solid ${edge}`, borderRadius: 16, display: 'flex', alignItems: 'center', gap: 16, padding: '0 18px',
            boxShadow: on || isDead ? `0 0 36px ${edge}55` : '0 10px 30px rgba(0,0,0,0.45)' }}>
            <div style={{ width: 74, height: 74, borderRadius: 12, background: isDead ? `${C.bad}33` : `${C.data}1F`, border: `2px solid ${isDead ? C.bad : C.data}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: theme.font.mono, fontWeight: 800, fontSize: 24, color: isDead ? C.bad : C.data }}>
              {isDead ? '✗' : ICON[d.kind ?? 'rtu']}
            </div>
            <div>
              <div style={{ fontFamily: theme.font.sans, fontWeight: 800, fontSize: 28, color: C.text }}>{d.label}</div>
              {d.sub && <div style={{ fontFamily: theme.font.mono, fontSize: 21, color: isDead ? C.bad : C.textDim }}>{isDead ? 'NO RESPONSE' : d.sub}</div>}
            </div>
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: theme.safe.x, right: theme.safe.x, bottom: 110 }}>
        <Note text={s.note} style={{ textAlign: 'center' }} />
      </div>
    </div>
  );
};
