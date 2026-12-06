#!/usr/bin/env python3
"""
Local TTS + audio assembly helper, driven by pipeline/build.ts. Two modes:

  tts.py synth    <jobs.json>   jobs: [{ "text":..., "voice":..., "speed":..., "out": "x.wav" }]
                                writes each wav (24 kHz mono) + "<out>.json" with {"duration": s}
  tts.py assemble <plan.json>   plan: { "sr":24000, "total": seconds, "out": "ep.wav",
                                        "clips": [{ "file": "x.wav", "at": seconds }] }
                                sample-accurate placement of clips into one track

Engine: Kokoro-82M via kokoro-onnx (Apache-2.0), fully offline once models are downloaded.
"""
import json, os, sys, time
import numpy as np
import soundfile as sf

def synth(jobs_path):
    jobs = json.load(open(jobs_path))
    if not jobs:
        return
    from kokoro_onnx import Kokoro
    model_dir = os.environ.get("KOKORO_MODEL_DIR", os.path.join(os.path.dirname(__file__), "..", "models"))
    k = Kokoro(os.path.join(model_dir, "kokoro-v1.0.onnx"), os.path.join(model_dir, "voices-v1.0.bin"))
    t0 = time.time()
    for i, j in enumerate(jobs):
        audio, sr = k.create(j["text"], voice=j["voice"], speed=float(j.get("speed", 1.0)), lang=j.get("lang", "en-us"))
        audio = trim_silence(np.asarray(audio, dtype=np.float32), sr)
        tmp = j["out"] + ".tmp.wav"
        sf.write(tmp, audio, sr, subtype="PCM_16")
        os.replace(tmp, j["out"])  # atomic: a killed run never leaves a half-written cache entry
        json.dump({"duration": len(audio) / sr, "sr": sr}, open(j["out"] + ".json", "w"))
        print(f"  tts {i+1}/{len(jobs)}  {len(audio)/sr:5.2f}s  {j['text'][:60]!r}", flush=True)
    print(f"  tts done in {time.time()-t0:.1f}s", flush=True)

def trim_silence(a, sr, thresh=0.004, keep=0.04):
    """Trim leading/trailing near-silence so pause timing is controlled by the script, not the model."""
    idx = np.where(np.abs(a) > thresh)[0]
    if len(idx) == 0:
        return a
    pad = int(keep * sr)
    return a[max(idx[0] - pad, 0): min(idx[-1] + pad, len(a))]

def assemble(plan_path):
    p = json.load(open(plan_path))
    sr = p["sr"]
    out = np.zeros(int(round(p["total"] * sr)) + 1, dtype=np.float32)
    for c in p["clips"]:
        a, csr = sf.read(c["file"], dtype="float32")
        if csr != sr:
            raise SystemExit(f"sample rate mismatch in {c['file']}: {csr} != {sr}")
        s = int(round(c["at"] * sr))
        e = min(s + len(a), len(out))
        out[s:e] += a[: e - s]
    np.clip(out, -1, 1, out=out)
    sf.write(p["out"], out, sr, subtype="PCM_16")

if __name__ == "__main__":
    mode, arg = sys.argv[1], sys.argv[2]
    {"synth": synth, "assemble": assemble}[mode](arg)
