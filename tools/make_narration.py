"""Generate the narrator voice with Kokoro (expressive, human-sounding),
one SENTENCE at a time, with human pacing: the voice speeds up for the
rush of events, slows down for the ending, and pauses between sentences
the way a person telling the story would.

Runs in GitHub Actions. Writes mix.wav (24 kHz narration) and segments.json
[{start, end, text}] with one entry per sentence, so word/caption timings
can follow the actual voice (tools/prepare_words.py).

Usage: make_narration.py --script script.txt --out mix.wav --segments segments.json
"""
import argparse
import json
import re

import numpy as np
import soundfile as sf
from kokoro import KPipeline

SR = 24000
VOICE = "am_adam"
# speaking speed per script line (shot): faster in the rush, slower at the end
SPEEDS = [1.02, 0.98, 1.06, 1.10, 1.06, 1.00, 0.97, 1.06, 0.95, 0.93, 0.90]
DEFAULT_SPEED = 0.97
# pause after each LINE index (shots): the punch/fires beats get room to land
LINE_PAUSES = {3: 0.85, 4: 0.75, 6: 0.7, 9: 0.8}
DEFAULT_LINE_PAUSE = 0.45
SENTENCE_PAUSE = 0.22
BIG_SENTENCE_PAUSE = 0.55  # after "punches..." / "fires." sentences


def sentences_of(line):
    parts = re.split(r"(?<=[.!?])\s+", line.strip())
    return [x.strip() for x in parts if x.strip()]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--script", default="script.txt")
    ap.add_argument("--out", default="mix.wav")
    ap.add_argument("--segments", default="segments.json")
    a = ap.parse_args()

    lines = [ln.strip() for ln in open(a.script) if ln.strip()]
    pipe = KPipeline(lang_code="a")
    chunks, segments, t = [], [], 0.0

    def add_silence(sec):
        nonlocal t
        chunks.append(np.zeros(int(SR * sec), dtype=np.float32))
        t += sec

    def speak(text, speed):
        parts = []
        for _gs, _ps, audio in pipe(text, voice=VOICE, speed=speed):
            if audio is not None and len(audio):
                parts.append(np.asarray(audio, dtype=np.float32))
        return np.concatenate(parts) if parts else np.zeros(int(SR * 0.2), dtype=np.float32)

    for li, line in enumerate(lines):
        speed = SPEEDS[li] if li < len(SPEEDS) else DEFAULT_SPEED
        sents = sentences_of(line)
        for si, sent in enumerate(sents):
            seg = speak(sent, speed)
            dur = len(seg) / SR
            segments.append({"start": round(t, 3), "end": round(t + dur, 3), "text": sent})
            chunks.append(seg)
            t += dur
            if si < len(sents) - 1:
                big = ("punches" in sent) or sent.rstrip().endswith("fires.")
                add_silence(BIG_SENTENCE_PAUSE if big else SENTENCE_PAUSE)
        if li < len(lines) - 1:
            add_silence(LINE_PAUSES.get(li, DEFAULT_LINE_PAUSE))

    audio = np.concatenate(chunks)
    peak = float(np.max(np.abs(audio))) or 1.0
    if peak > 0.89:
        audio = audio * (0.89 / peak)
    sf.write(a.out, audio, SR, subtype="PCM_16")
    json.dump(segments, open(a.segments, "w"), indent=1)
    print(f"narration {t:.1f}s ({len(segments)} sentences) -> {a.out}")


if __name__ == "__main__":
    main()
