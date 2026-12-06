/**
 * Script loading + narration markup.
 *
 * Narration markup (inside any narration line):
 *   {shown|spoken}   captions show "shown", TTS speaks "spoken".   e.g. {40001|four zero zero zero one}
 *   [[n]]            switch the visual to step n at this point in the sentence (timed by position)
 *   **x** / `x`      ignored by TTS & captions (kept only for on-screen notes)
 */
import fs from 'node:fs';
import YAML from 'yaml';

export interface NarrationLine { text: string; step?: number; pause?: number }
export interface ScriptScene {
  id: string;
  title?: string;
  kicker?: string;
  chapter?: string | false;
  component: string;
  props?: Record<string, any>;
  mascot?: any[];
  narration: (string | NarrationLine)[];
  minDuration?: number;   // seconds
  leadIn?: number;        // seconds of silence before first line
  tail?: number;          // seconds after last line
}
export interface VerifyItem { id: string; claim: string; where?: string; status?: 'open' | 'confirmed' | 'changed'; note?: string }
export interface EpisodeScript {
  episode: { id: string; series: string; number: number; title: string; subtitle?: string };
  voice: { engine: 'kokoro'; voice: string; speed?: number; lang?: string };
  timing?: { gap?: number; leadIn?: number; tail?: number };
  verify: VerifyItem[];
  thumbnail: { headline: string; sub?: string; badge?: string; mood?: string; bgCode?: string[] };
  youtube: { title: string; description: string; tags?: string[] };
  scenes: ScriptScene[];
}

export function loadScript(file: string): EpisodeScript {
  const doc = YAML.parse(fs.readFileSync(file, 'utf8')) as EpisodeScript;
  const errs: string[] = [];
  if (!doc.episode?.id) errs.push('episode.id missing');
  if (!doc.voice?.voice) errs.push('voice.voice missing');
  if (!Array.isArray(doc.scenes) || !doc.scenes.length) errs.push('no scenes');
  const ids = new Set<string>();
  doc.scenes?.forEach((s, i) => {
    if (!s.id) errs.push(`scene #${i + 1}: id missing`);
    if (ids.has(s.id)) errs.push(`duplicate scene id ${s.id}`);
    ids.add(s.id);
    if (!s.component) errs.push(`scene ${s.id}: component missing`);
    if (!Array.isArray(s.narration)) errs.push(`scene ${s.id}: narration must be a list`);
  });
  doc.verify ??= [];
  if (errs.length) throw new Error('Script errors:\n  ' + errs.join('\n  '));
  return doc;
}

export const normLine = (l: string | NarrationLine): NarrationLine => (typeof l === 'string' ? { text: l } : l);

/** Parse markup -> spoken text, caption text, and step markers as fractions of the spoken text. */
export function parseLine(text: string): { spoken: string; shown: string; markers: { step: number; frac: number }[] } {
  const clean = text.replace(/\s+/g, ' ').trim();
  // spoken: walk tokens so marker positions are measured in spoken characters
  let spoken = '';
  const markers: { step: number; pos: number }[] = [];
  const re = /\{([^|}]*)\|([^}]*)\}|\[\[(\d+)\]\]|\*\*|`/g;
  let last = 0; let m: RegExpExecArray | null;
  while ((m = re.exec(clean))) {
    spoken += clean.slice(last, m.index);
    if (m[3] !== undefined) markers.push({ step: Number(m[3]), pos: spoken.length });
    else if (m[1] !== undefined) spoken += m[2];
    last = m.index + m[0].length;
  }
  spoken += clean.slice(last);
  const shown = clean.replace(/\{([^|}]*)\|[^}]*\}/g, '$1').replace(/\[\[\d+\]\]\s?/g, '').replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();
  spoken = spoken.replace(/\s+/g, ' ').trim();
  const len = Math.max(spoken.length, 1);
  return { spoken, shown, markers: markers.map((x) => ({ step: x.step, frac: Math.min(x.pos / len, 1) })) };
}

/** Split caption text into readable cues (<= maxLines x maxChars), breaking at punctuation where possible. */
export function chunkCaption(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(' ');
  const limit = maxChars * maxLines;
  const chunks: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (next.length > limit && cur) { chunks.push(cur); cur = w; }
    else cur = next;
    // prefer to end a chunk at sentence punctuation once it's reasonably long
    if (/[.?!;:]$/.test(w) && cur.length > limit * 0.45) { chunks.push(cur); cur = ''; }
  }
  if (cur) chunks.push(cur);
  return chunks.map((c) => wrap(c, maxChars));
}

function wrap(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  // balanced 2-line break nearest the middle
  const mid = text.length / 2;
  let best = -1;
  for (let i = 0; i < text.length; i++) if (text[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? text : text.slice(0, best) + '\n' + text.slice(best + 1);
}
