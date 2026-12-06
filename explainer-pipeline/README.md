# Explainer Video Pipeline — "Why Won't It Talk?"

You write one script file per episode and run one command. Out comes a 1080p MP4, an SRT caption file, a 1280×720 thumbnail, and a YouTube description with chapters.

```
episodes/<name>/script.yaml  ──►  npm run build <name>  ──►  episodes/<name>/output/
                                                              ├─ <id>.mp4          1080p30, h264, -14 LUFS audio
                                                              ├─ <id>.srt          captions (timed from the voiceover)
                                                              ├─ thumbnail.png     1280×720
                                                              └─ description.txt   title, blurb, chapters, tags
```

**Stack:**
- **Remotion** (React) renders the visuals.
- **Kokoro-82M** (local, offline, Apache-2.0) generates the voiceover through `kokoro-onnx`.
- **ffmpeg** handles assembly and loudness normalization.

No paid services and no API keys.

---

## Setup (macOS, one time)

```bash
# 1. Tools
brew install node@22 python@3.12 ffmpeg

# 2. JS deps
cd explainer-pipeline
npm install

# 3. Python venv for TTS
python3 -m venv .venv
.venv/bin/pip install kokoro-onnx soundfile

# 4. Voice model (~350 MB, one time, goes in ./models — gitignored)
mkdir -p models && cd models
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
cd ..
```

On the first render, Remotion downloads its own headless Chrome automatically. To use a Chrome binary you already have, set `REMOTION_BROWSER_EXECUTABLE=/path/to/chrome`.

## Build an episode

```bash
npm run build modbus-gotchas                       # full build
npm run build modbus-gotchas -- --tts-only         # voiceover + timing table only (~seconds once cached)
npm run build modbus-gotchas -- --stills           # one PNG per visual step -> output/stills/ (fast layout check)
npm run build modbus-gotchas -- --only 07          # just scene 07 -> output/preview-07-float-order.mp4 (with audio)
npm run build modbus-gotchas -- --force 07         # ignore cache for scene 07 (or --force all)
npm run build modbus-gotchas -- --burn-captions    # burn captions into the video (SRT is always written)
npm run build modbus-gotchas -- --final            # refuse to build while any VERIFY item is open
npm run studio                                     # Remotion Studio: live preview while editing components
```

**Recommended loop:** edit `script.yaml`, run `--stills` and look at the PNGs, fix anything, then run the full build.

### Caching

Everything lives in `.cache/`, which is safe to delete.

| What | Cache key | Re-runs when |
|---|---|---|
| Voiceover | each narration line: spoken text + voice + speed | you edit that line |
| Scene video | scene timeline + props + hash of `src/` and `theme/` | you edit that scene, its narration timing, or any component/theme code |
| Assembly | — | always (seconds; draft builds re-encode, ~1–3 min) |

- Editing one scene re-renders one scene.
- Editing `theme/theme.ts` re-renders everything. That's intentional, since the theme affects every frame.

### Render time

A full 11-minute episode takes about 25–45 min on a 4-core Linux box. An Apple Silicon Mac should be noticeably faster. Re-renders with only a few scenes changed take a few minutes.

---

## Writing a script

Each episode is one file: `episodes/<name>/script.yaml`. Copy the pilot and edit it.

```yaml
verify:            # claims to confirm before --final. Any "open" item = DRAFT watermark
  - { id: V1, where: "Scene 04", claim: "...", status: open }   # open | confirmed | changed

voice: { engine: kokoro, voice: am_michael, speed: 1.0 }

scenes:
  - id: 07-float-order          # unique; the number prefix is just for sorting
    chapter: "2. Float word order"   # YouTube chapter (false = fold into previous)
    kicker: "GOTCHA 2 / 5"
    title: "32-bit floats: which word first?"
    component: ByteOrder        # any component from the table below
    props: { value: 1250.0, units: PSI, steps: [ {}, { bytes: true }, { orders: 4 } ] }
    mascot:
      - { step: 2, mood: alarmed, say: "2.004 PSI. Totally fine." }
    narration:
      - "Plain line. One line = one TTS clip."
      - text: "This line switches the visual to step 1 when it starts."
        step: 1
      - "Mid-sentence switch: here comes the reveal [[2]] right now."
      - "Captions show {40001|but the voice says forty thousand one}."
```

### Narration markup

| Markup | Effect |
|---|---|
| `{shown\|spoken}` | Captions show `shown`, TTS speaks `spoken`. Use it for numbers, acronyms and hex, e.g. `{PSI\|P S I}`, `{RS-485\|R S four eighty-five}`. |
| `[[n]]` | Switch the visual to step `n` at that point in the sentence. Timing is proportional to position in the text. |
| `step: n` on a line | Switch to step `n` as that line starts. |
| `pause: 1.2` on a line | Silence after the line, in seconds (default `timing.gap`). |

### Steps

Every component reads `props.steps`, a list of **deltas**: step 3's state is steps 0 through 3 merged together. Narration moves the visual between steps, and scene duration always comes from the audio.

### Mascot

"Probe" the multimeter. Moods: `neutral | judging | alarmed | smug | thinking`.
- It sits top-right on scenes with a header, bottom-right otherwise.
- Keep `say` under ~40 characters.

---

## Reusable components (`src/components/`)

| Component | Use for | Key props / step fields |
|---|---|---|
| `TitleCard` | title / end cards | `series, episode, title, subtitle, lines[]` |
| `HmiTiles` | fake HMI overview (cold opens, payoffs) | `tiles[{tag,label,value,units,truth,cause}]` · steps: `show, flag[], truth[], comm, banner` |
| `BulletList` | roadmaps, checklists | `items[{text,sub}]` · steps: `show, active, done[], note` |
| `RegisterTable` / `DataTable` | register maps, code tables | `columns, rows, widths, mono[]` · steps: `show, cols, highlight{row:color}, cells{"r,c":color}, tag{row:text}, strike[], note` |
| `FrameBytes` | Modbus/serial frames as byte boxes | `frames[{label,dir,bytes[{v,label,span}]}]` · steps: `show, highlight{frame:[idx]}, color, note` |
| `ByteOrder` | 32-bit float word/byte order (**values computed live**) | `value, units, regLabels, orderNames` · steps: `bytes, registers, orders, pick, correct, note` |
| `BitField` | 16-bit signed/unsigned (**computed live**) | `raw, scale, units, label` · steps: `bits, unsigned, scaled, signBit, signed, note` |
| `CodeBlock` | code / config with highlighting | `title, tag, lines[]` · steps: `show, highlight[], note` |
| `SplitCompare` | A vs B split screen | `left/right{title,sub,tone,items[]}` · steps: `left, right, winner, note` |
| `Flowchart` | troubleshooting trees | `nodes[{id,text,kind,col,row}], edges[{from,to,label}]` · steps: `show, active[], note` |
| `NetworkDiagram` | buses, networks, packets | `devices[{id,label,sub,kind,x,y}], links[], bus{y,x1,x2,label}` · steps: `show, dead[], highlight[], packets[{to\|link,color,label,back}], note` |
| `TimingBar` | poll cycles, timeouts (Gantt) | `rows[{label,total,segments[{ms,color,label}]}], axisMs, budgetMs` · steps: `show, segs, budget, note` |
| `CalcSteps` | worked math | `lines[{label,expr,result}]` · steps: `show, highlight[], note` |

Colors in props accept theme names (`accent, data, ok, bad, warn, violet, dim`) or hex.
Notes and list text support `**accent**` and `` `mono` ``.

**Adding a component:** create it in `src/components/` and register it in `src/components/registry.ts`. Every episode can then use it.

## Theme

`theme/theme.ts` holds all colors, fonts, sizes, caption style, mascot colors, and branding. Fonts (Inter, JetBrains Mono) are bundled through `@fontsource`, so renders look the same on every machine.

## Voices

Set `voice.voice` in the script. Good male options: `am_michael` (default), `am_fenrir`, `am_puck`, `bm_george`, `bm_lewis`.

Changing the voice re-synthesizes every line. TTS for a full episode takes about 3 min on CPU.

## Rules baked in

- **SYNTHETIC ONLY.** Fictional sites, tags, IPs and devices. No real client data or screenshots.
- **VERIFY gate.** Open items produce a red `DRAFT · N UNVERIFIED` badge; `--final` refuses to build until all items are confirmed.
- Numbers in `ByteOrder` and `BitField` are computed from the input value, never hand-typed. Hand-typed values in tables and `CalcSteps` still need your review.
- Nothing is uploaded or published. Output is files only.

## Layout

```
theme/            theme.ts — single source for the look
src/components/   reusable scene components + registry
src/engine/       step engine, scene wrapper, fonts
src/              Root (compositions), Thumbnail, DraftBadge
pipeline/         build.ts (orchestrator), script.ts (parser), tts.py (Kokoro + audio mix)
episodes/<name>/  script.yaml, assets/, output/ (gitignored)
```
