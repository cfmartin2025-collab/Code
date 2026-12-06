/**
 * One-command episode build.
 *
 *   npm run build <episode> [-- options]
 *
 *   --only <scene>      build just one scene (id or number) -> output/preview-<id>.mp4 (with audio)
 *   --force <scene>     ignore the render cache for that scene (repeatable, or "all")
 *   --burn-captions     burn captions into the video (SRT is always written)
 *   --final             refuse to build if any VERIFY item is still "open"
 *   --tts-only          stop after voiceover + timing (fast check of lengths)
 *   --stills            render one PNG per visual step per scene -> output/stills/ (fast layout check)
 *   --concurrency <n>   Remotion render threads (default: CPU count)
 *
 * Pipeline: script.yaml -> TTS (cached per line) -> scene timing from audio length ->
 *           render each scene (cached by content hash) -> concat + mixed/normalized audio ->
 *           MP4 + SRT + thumbnail.png + description.txt
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { loadScript, normLine, parseLine, chunkCaption, EpisodeScript } from './script';
import { theme } from '../theme/theme';
import type { SceneTimeline, CaptionCue } from '../src/types';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, '.cache');
const FPS = theme.video.fps;
const TTS_VERSION = 'kokoro-onnx-v1.0-trim1';   // bump to invalidate the TTS cache

// ---------- args ----------
const argv = process.argv.slice(2);
const epName = argv.find((a) => !a.startsWith('--') && !isOptValue(a));
function isOptValue(a: string) { const i = argv.indexOf(a); return i > 0 && ['--only', '--force', '--concurrency'].includes(argv[i - 1]); }
const opt = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const flag = (k: string) => argv.includes(k);
const forced = argv.flatMap((a, i) => (argv[i - 1] === '--force' ? [a] : []));
if (!epName) { console.error('usage: npm run build <episode-name> [-- --only 05 --force 05 --burn-captions --final --tts-only]'); process.exit(1); }

const EP_DIR = path.join(ROOT, 'episodes', epName);
const OUT = path.join(EP_DIR, 'output');
const PY = process.env.TTS_PYTHON ?? path.join(ROOT, '.venv', 'bin', 'python');
const BROWSER = process.env.REMOTION_BROWSER_EXECUTABLE || null;

const sha = (s: string | Buffer) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
const log = (s: string) => console.log(s);
const fmtT = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function run(cmd: string, args: string[], quiet = true) {
  const r = spawnSync(cmd, args, { stdio: quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit', encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')}\n${r.stderr ?? ''}`);
  return (r.stderr ?? '') + (r.stdout ?? '');
}

function hashDir(dirs: string[], exclude: string[] = []): string {
  const h = crypto.createHash('sha1');
  const walk = (d: string) => {
    for (const f of fs.readdirSync(d).sort()) {
      const p = path.join(d, f);
      if (exclude.some((x) => p.endsWith(x))) continue;
      if (fs.statSync(p).isDirectory()) walk(p); else { h.update(p.replace(ROOT, '')); h.update(fs.readFileSync(p)); }
    }
  };
  dirs.forEach((d) => walk(path.join(ROOT, d)));
  h.update(fs.readFileSync(path.join(ROOT, 'package-lock.json')));
  return h.digest('hex').slice(0, 16);
}

async function main() {
  const t0 = Date.now();
  const script: EpisodeScript = loadScript(path.join(EP_DIR, 'script.yaml'));
  fs.mkdirSync(OUT, { recursive: true });
  for (const d of ['tts', 'render', 'bundle', 'work']) fs.mkdirSync(path.join(CACHE, d), { recursive: true });

  // ---------- VERIFY gate ----------
  const open = script.verify.filter((v) => (v.status ?? 'open') === 'open');
  if (open.length) {
    log(`\n⚠  ${open.length} VERIFY item(s) still open:`);
    open.forEach((v) => log(`   [${v.id}] ${v.claim}`));
    if (flag('--final')) { log('\n--final: refusing to build until every VERIFY item is confirmed/changed.'); process.exit(2); }
    log('   -> building as DRAFT (watermarked). Confirm items in script.yaml and rebuild with --final.\n');
  }
  const draft = open.length > 0;
  const burn = flag('--burn-captions');

  // ---------- 1. TTS (cached per line) ----------
  const voice = script.voice;
  type LineInfo = { spoken: string; shown: string; markers: { step: number; frac: number }[]; step?: number; pause?: number; wav: string; dur: number };
  const scenes = script.scenes.map((s, i) => ({
    s, index: i + 1,
    lines: s.narration.map(normLine).map((l) => {
      const p = parseLine(l.text);
      const key = sha(JSON.stringify([TTS_VERSION, voice.voice, voice.speed ?? 1, voice.lang ?? 'en-us', p.spoken]));
      return { ...p, step: l.step, pause: l.pause, wav: path.join(CACHE, 'tts', key + '.wav'), dur: 0 } as LineInfo;
    }),
  }));
  const onlySel = opt('--only');
  const matches = (sel: string, sc: { s: { id: string }; index: number }) => sc.s.id === sel || sc.s.id.startsWith(sel + '-') || String(sc.index) === String(Number(sel));
  const selected = onlySel ? scenes.filter((sc) => matches(onlySel, sc)) : scenes;
  if (onlySel && !selected.length) throw new Error(`--only ${onlySel}: no such scene`);

  const jobs = selected.flatMap((sc) => sc.lines).filter((l) => !fs.existsSync(l.wav + '.json'))
    .map((l) => ({ text: l.spoken, voice: voice.voice, speed: voice.speed ?? 1, lang: voice.lang ?? 'en-us', out: l.wav }));
  const uniqueJobs = [...new Map(jobs.map((j) => [j.out, j])).values()];
  log(`[1/5] Voiceover: ${uniqueJobs.length} new line(s), ${selected.flatMap((s) => s.lines).length - uniqueJobs.length} cached`);
  if (uniqueJobs.length) {
    const jf = path.join(CACHE, 'work', 'tts-jobs.json');
    fs.writeFileSync(jf, JSON.stringify(uniqueJobs));
    const r = spawnSync(PY, [path.join(ROOT, 'pipeline', 'tts.py'), 'synth', jf], { stdio: 'inherit', env: { ...process.env, KOKORO_MODEL_DIR: process.env.KOKORO_MODEL_DIR ?? path.join(ROOT, 'models') } });
    if (r.status !== 0) throw new Error('TTS failed (see output above). Is the venv set up? See README.');
  }
  const SR = 24000;
  for (const sc of selected) for (const l of sc.lines) l.dur = JSON.parse(fs.readFileSync(l.wav + '.json', 'utf8')).duration;

  // ---------- 2. Timing ----------
  const gapDefault = script.timing?.gap ?? 0.45;
  const timelines: { tl: SceneTimeline; clips: { file: string; at: number }[]; startSec: number }[] = [];
  let cursor = 0; // seconds, episode-relative
  for (const sc of selected) {
    const s = sc.s;
    let t = s.leadIn ?? script.timing?.leadIn ?? 0.6;
    const stepStarts: number[] = [0];
    const captions: CaptionCue[] = [];
    const clips: { file: string; at: number }[] = [];
    let currentStep = 0;
    const setStep = (n: number, sec: number) => {
      // step n starts at sec; fill skipped steps so stepStarts stays monotonic
      for (let k = currentStep + 1; k <= n; k++) stepStarts[k] = Math.round(sec * FPS);
      if (n > currentStep) currentStep = n;
    };
    for (const l of sc.lines) {
      if (l.step !== undefined) setStep(l.step, Math.max(t - 0.15, 0));
      for (const m of l.markers) setStep(m.step, t + m.frac * l.dur);
      clips.push({ file: l.wav, at: t });
      // captions: chunk the shown text, time chunks proportionally by character count
      const chunks = chunkCaption(l.shown, theme.caption.maxCharsPerLine, theme.caption.maxLines);
      const total = chunks.reduce((a, c) => a + c.length, 0) || 1;
      let ct = t;
      for (const c of chunks) {
        const d = (c.length / total) * l.dur;
        captions.push({ start: Math.round(ct * FPS), end: Math.round((ct + d) * FPS), text: c });
        ct += d;
      }
      t += l.dur + (l.pause ?? gapDefault);
    }
    t = t - (sc.lines.length ? (sc.lines[sc.lines.length - 1].pause ?? gapDefault) : 0) + (s.tail ?? script.timing?.tail ?? 1.0);
    t = Math.max(t, s.minDuration ?? 0);
    const durationInFrames = Math.ceil(t * FPS);
    const tl: SceneTimeline = {
      id: s.id, index: sc.index, title: s.title ?? '', kicker: s.kicker ?? '', component: s.component, props: s.props ?? {},
      mascot: s.mascot ?? [], fps: FPS, durationInFrames, stepStarts, captions, burnCaptions: burn,
    };
    timelines.push({ tl, clips, startSec: cursor });
    cursor += durationInFrames / FPS;
  }
  const totalSec = cursor;
  log(`[2/5] Timing: ${timelines.length} scene(s), total ${fmtT(totalSec)}`);
  for (const { tl, startSec } of timelines) log(`      ${fmtT(startSec)}  ${String(tl.index).padStart(2, '0')} ${tl.id.padEnd(28)} ${(tl.durationInFrames / FPS).toFixed(1)}s  steps:${tl.stepStarts.length}`);
  if (flag('--tts-only')) return;

  // ---------- 3. Render scenes (cached) ----------
  // scene cache key ignores files that never affect scene pixels (thumbnail / draft badge)
  const codeHash = hashDir(['src', 'theme'], ['Thumbnail.tsx', 'DraftBadge.tsx']);
  const bundleDir = path.join(CACHE, 'bundle', hashDir(['src', 'theme']));
  let serveUrl = bundleDir;
  if (!fs.existsSync(path.join(bundleDir, 'index.html'))) {
    log('[3/5] Bundling Remotion project…');
    serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src', 'index.ts'), outDir: bundleDir });
  }
  const concurrency = Number(opt('--concurrency') ?? os.cpus().length);
  if (flag('--stills')) {
    const dir = path.join(OUT, 'stills');
    fs.mkdirSync(dir, { recursive: true });
    for (const { tl } of timelines) {
      const inputProps = tl as unknown as Record<string, unknown>;
      const composition = await selectComposition({ serveUrl, id: 'Scene', inputProps, browserExecutable: BROWSER, logLevel: 'error' });
      // a frame just before the next step starts = the "settled" look of each step
      const ends = tl.stepStarts.map((st, k) => Math.min((tl.stepStarts[k + 1] ?? tl.durationInFrames) - 2, st + 75));
      for (let k = 0; k < ends.length; k++) {
        const out = path.join(dir, `${tl.id}-step${k}.png`);
        await renderStill({ composition, serveUrl, output: out, frame: Math.max(ends[k], 0), inputProps, imageFormat: 'jpeg', jpegQuality: 80, browserExecutable: BROWSER, scale: 0.5, logLevel: 'error' });
      }
      log(`  stills: ${tl.id} (${ends.length})`);
    }
    return;
  }
  const sceneFiles: string[] = [];
  for (const { tl } of timelines) {
    // captions only affect pixels when burned in; keep them out of the key otherwise
    const keyObj = { ...tl, captions: tl.burnCaptions ? tl.captions : [] };
    const key = sha(JSON.stringify([codeHash, keyObj]));
    const file = path.join(CACHE, 'render', `${tl.id}-${key}.mp4`);
    const force = forced.includes('all') || forced.some((f) => f === tl.id || String(Number(f)) === String(tl.index));
    if (fs.existsSync(file) && !force) { log(`[3/5] ${tl.id}: cached`); sceneFiles.push(file); continue; }
    const st = Date.now();
    const inputProps = keyObj as unknown as Record<string, unknown>;
    const composition = await selectComposition({ serveUrl, id: 'Scene', inputProps, browserExecutable: BROWSER, logLevel: 'error' });
    let lastPct = -1;
    await renderMedia({
      composition, serveUrl, codec: 'h264', outputLocation: file + '.tmp.mp4', inputProps, muted: true,
      concurrency, browserExecutable: BROWSER, logLevel: 'error', crf: 18, x264Preset: 'medium', pixelFormat: 'yuv420p', imageFormat: 'jpeg', jpegQuality: 92,
      onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== lastPct) { lastPct = p; process.stdout.write(`\r[3/5] ${tl.id}: ${p * 10}%   `); } },
    });
    fs.renameSync(file + '.tmp.mp4', file);
    log(`\r[3/5] ${tl.id}: rendered ${(tl.durationInFrames / FPS).toFixed(1)}s in ${((Date.now() - st) / 1000).toFixed(0)}s`);
    sceneFiles.push(file);
  }

  // ---------- 4. Audio + assembly ----------
  log('[4/5] Assembling audio + video');
  const work = path.join(CACHE, 'work');
  const plan = { sr: SR, total: totalSec, out: path.join(work, 'voice.wav'), clips: timelines.flatMap(({ clips, startSec }) => clips.map((c) => ({ file: c.file, at: startSec + c.at }))) };
  fs.writeFileSync(path.join(work, 'plan.json'), JSON.stringify(plan));
  run(PY, [path.join(ROOT, 'pipeline', 'tts.py'), 'assemble', path.join(work, 'plan.json')]);
  // two-pass loudness normalization to YouTube's -14 LUFS
  const pass1 = run('ffmpeg', ['-hide_banner', '-i', plan.out, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
  const meas = JSON.parse(pass1.slice(pass1.lastIndexOf('{'), pass1.lastIndexOf('}') + 1));
  const normWav = path.join(work, 'voice-norm.wav');
  run('ffmpeg', ['-y', '-hide_banner', '-i', plan.out, '-af',
    `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${meas.input_i}:measured_TP=${meas.input_tp}:measured_LRA=${meas.input_lra}:measured_thresh=${meas.input_thresh}:offset=${meas.target_offset}:linear=true,aresample=48000`,
    normWav]);
  const listFile = path.join(work, 'concat.txt');
  fs.writeFileSync(listFile, sceneFiles.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'));
  const base = onlySel ? `preview-${timelines[0].tl.id}` : script.episode.id;
  const mp4 = path.join(OUT, `${base}.mp4`);
  const vArgs: string[] = [];
  if (draft) {
    const badge = path.join(work, 'draft-badge.png');
    const thumbComp = await selectComposition({ serveUrl, id: 'DraftBadge', inputProps: { count: open.length }, browserExecutable: BROWSER });
    await renderStill({ composition: thumbComp, serveUrl, output: badge, inputProps: { count: open.length }, imageFormat: 'png', browserExecutable: BROWSER });
    vArgs.push('-i', badge, '-filter_complex', '[0:v][2:v]overlay=0:0[v]', '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p');
  } else {
    vArgs.push('-map', '0:v', '-map', '1:a', '-c:v', 'copy');
  }
  run('ffmpeg', ['-y', '-hide_banner', '-f', 'concat', '-safe', '0', '-i', listFile, '-i', normWav, ...vArgs, '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', mp4]);

  // ---------- 5. SRT, thumbnail, description ----------
  log('[5/5] SRT, thumbnail, description');
  const srtTime = (fr: number) => { const ms = Math.round((fr / FPS) * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
  let n = 0;
  const srt = timelines.flatMap(({ tl, startSec }) => tl.captions.map((c) => {
    const off = Math.round(startSec * FPS);
    return `${++n}\n${srtTime(c.start + off)} --> ${srtTime(c.end + off)}\n${c.text}\n`;
  })).join('\n');
  fs.writeFileSync(path.join(OUT, `${base}.srt`), srt);

  if (!onlySel) {
    const th = script.thumbnail;
    const tProps = { headline: th.headline, sub: th.sub, badge: th.badge, mood: th.mood, bgCode: th.bgCode };
    const tComp = await selectComposition({ serveUrl, id: 'Thumbnail', inputProps: tProps, browserExecutable: BROWSER });
    await renderStill({ composition: tComp, serveUrl, output: path.join(OUT, 'thumbnail.png'), inputProps: tProps, imageFormat: 'png', browserExecutable: BROWSER });

    // chapters: scenes with `chapter: false` fold into the previous chapter
    const chapters: string[] = [];
    for (const { tl, startSec } of timelines) {
      const s = script.scenes.find((x) => x.id === tl.id)!;
      if (s.chapter === false) continue;
      chapters.push(`${fmtT(startSec)} ${s.chapter ?? tl.title ?? tl.id}`);
    }
    if (chapters.length && !chapters[0].startsWith('0:00')) chapters[0] = chapters[0].replace(/^\S+/, '0:00');
    const desc = [
      script.youtube.title, '',
      script.youtube.description.trim(), '',
      'CHAPTERS', ...chapters, '',
      'All examples (sites, tags, IPs, devices) are fictional and for training only.',
      script.youtube.tags?.length ? '\nTags: ' + script.youtube.tags.join(', ') : '',
    ].join('\n');
    fs.writeFileSync(path.join(OUT, 'description.txt'), desc);
  }
  const dur = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4], { encoding: 'utf8' }).trim();
  log(`\nDone in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${path.relative(ROOT, mp4)} (${fmtT(Number(dur))})${draft ? '  [DRAFT]' : ''}`);
}

main().catch((e) => { console.error('\nBUILD FAILED:', e.message ?? e); process.exit(1); });
