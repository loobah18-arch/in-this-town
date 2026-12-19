"""Generate the narrator voice with Kokoro (expressive, human-sounding),
one script line at a time, with real pauses between lines.

Runs in GitHub Actions. Writes mix.wav (24 kHz narration) and segments.json
[{start, end, text}] so word/caption timings can follow the actual voice.

Usage: make_narration.py --script script.txt --out mix.wav --segments segments.json
"""
import argparse
import json

import numpy as np
import soundfile as sf
from kokoro import KPipeline

SR = 24000
VOICE = "am_adam"
SPEED = 0.95
# pause after each line index (last line gets none): beats land harder
PAUSES = {3: 0.85, 4: 0.75, 6: 0.7, 9: 0.8}
DEFAULT_PAUSE = 0.45


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--script", default="script.txt")
    ap.add_argument("--out", default="mix.wav")
    ap.add_argument("--segments", default="segments.json")
    a = ap.parse_args()

    lines = [ln.strip() for ln in open(a.script) if ln.strip()]
    pipe = KPipeline(lang_code="a")
    chunks, segments, t = [], [], 0.0
    for i, line in enumerate(lines):
        parts = []
        for _gs, _ps, audio in pipe(line, voice=VOICE, speed=SPEED):
            if audio is not None and len(audio):
                parts.append(np.asarray(audio, dtype=np.float32))
        seg = np.concatenate(parts) if parts else np.zeros(int(SR * 0.2), dtype=np.float32)
        dur = len(seg) / SR
        segments.append({"start": round(t, 3), "end": round(t + dur, 3), "text": line})
        chunks.append(seg)
        t += dur
        if i < len(lines) - 1:
            pause = PAUSES.get(i, DEFAULT_PAUSE)
            chunks.append(np.zeros(int(SR * pause), dtype=np.float32))
            t += pause

    audio = np.concatenate(chunks)
    peak = float(np.max(np.abs(audio))) or 1.0
    if peak > 0.89:
        audio = audio * (0.89 / peak)
    sf.write(a.out, audio, SR, subtype="PCM_16")
    json.dump(segments, open(a.segments, "w"), indent=1)
    print(f"narration {t:.1f}s -> {a.out}, segments -> {a.segments}")


if __name__ == "__main__":
    main()
