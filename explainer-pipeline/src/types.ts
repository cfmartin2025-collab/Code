/** Types shared between the build pipeline (Node) and the Remotion scenes (browser). */

export type Mood = 'neutral' | 'judging' | 'alarmed' | 'smug' | 'thinking';

export interface MascotCue {
  step: number;          // visible from this step on (until the next cue)
  mood?: Mood;
  say?: string;          // speech bubble text (short!)
  hide?: boolean;
  position?: 'right' | 'left';
}

/** Caption cue, frames relative to the scene start. */
export interface CaptionCue {
  start: number;
  end: number;
  text: string;
}

/** Everything a single scene render needs. Built by the pipeline, passed as inputProps. */
export interface SceneTimeline {
  id: string;
  index: number;              // 1-based scene number
  title?: string;             // shown as small header + used for chapters
  kicker?: string;            // small label above title, e.g. "GOTCHA #2"
  component: string;          // key into the component registry
  props: Record<string, any>; // component props from the script
  mascot: MascotCue[];
  fps: number;
  durationInFrames: number;
  stepStarts: number[];       // stepStarts[n] = frame where step n begins (step 0 = frame 0)
  captions: CaptionCue[];
  burnCaptions: boolean;
}

export interface ThumbnailProps {
  headline: string;        // big text
  sub?: string;            // smaller line
  badge?: string;          // e.g. "EP 01"
  mood?: Mood;
  bgCode?: string[];       // faint background code/register lines
}
