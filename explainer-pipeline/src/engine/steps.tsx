/**
 * Step engine. A scene is a sequence of visual "steps" (0..N). The script ties steps to
 * narration (per line, or mid-line with [[n]] markers); the pipeline converts that into
 * frame numbers (stepStarts). Components only ever ask: "what step are we on?" and
 * "how far into revealing step k are we?"
 */
import React, { createContext, useContext } from 'react';
import { spring, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { theme } from '../../theme/theme';

interface StepCtx { stepStarts: number[] }
const Ctx = createContext<StepCtx>({ stepStarts: [0] });

export const StepProvider: React.FC<{ stepStarts: number[]; children: React.ReactNode }> = ({ stepStarts, children }) => (
  <Ctx.Provider value={{ stepStarts }}>{children}</Ctx.Provider>
);

/** Current step index (highest step whose start frame has passed). */
export function useStep(): number {
  const frame = useCurrentFrame();
  const { stepStarts } = useContext(Ctx);
  let s = 0;
  for (let i = 0; i < stepStarts.length; i++) if (stepStarts[i] !== undefined && frame >= stepStarts[i]) s = i;
  return s;
}

/** Frame at which step k starts (Infinity if the script never reaches it). */
export function useStepStart(k: number): number {
  const { stepStarts } = useContext(Ctx);
  return stepStarts[k] ?? Infinity;
}

/** 0..1 spring progress of the reveal for step k (0 before step k starts). */
export function useReveal(k: number, delayFrames = 0): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = useStepStart(k) + delayFrames;
  if (frame < start) return 0;
  return spring({ frame: frame - start, fps, config: theme.motion.spring });
}

/** Non-hook version for use inside loops: reveal progress given an explicit start frame. */
export function revealAt(frame: number, fps: number, start: number): number {
  if (!isFinite(start) || frame < start) return 0;
  return spring({ frame: frame - start, fps, config: theme.motion.spring });
}

/** Steps from context, for components that loop over many items. */
export function useStepStarts(): number[] {
  return useContext(Ctx).stepStarts;
}

/**
 * Cumulative step state: scripts describe each step as a *delta*.
 * stepState(steps, 3) = merge(steps[0], steps[1], steps[2], steps[3]).
 */
export function stepState<T extends object>(steps: Partial<T>[] | undefined, step: number): Partial<T> {
  const out: any = {};
  if (!steps) return out;
  for (let i = 0; i <= step && i < steps.length; i++) Object.assign(out, steps[i] ?? {});
  return out;
}

/** Fade + slide-up style for a reveal progress value. */
export function revealStyle(p: number, dy = 24): React.CSSProperties {
  return { opacity: p, transform: `translateY(${interpolate(p, [0, 1], [dy, 0])}px)` };
}
