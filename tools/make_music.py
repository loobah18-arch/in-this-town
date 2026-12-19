"""Generate an original eerie piano loop in the mood of the 'In This Town'
background music (a slow, hypnotic, minor-key piano figure under the voice).

This is our own motif, composed and synthesised here — not a copy of any
recording. Runs in GitHub Actions; the stitch job mixes it quietly (-18 dB
under the narrator) and fades it out at the end.

Usage: make_music.py --seconds 65 --out music.wav
"""
import argparse

import numpy as np
import soundfile as sf

SR = 44100
# A minor-ish progression, one chord per bar: Am(add9) - Fmaj7 - Dm9 - E7sus
# (MIDI notes per bar, arpeggiated as 8 eighth-notes, root on the beat)
BARS = [
    [45, 57, 60, 64, 69, 64, 60, 57],   # Am(add9): A2 E3 C4 E4 A4 ...
    [41, 53, 57, 60, 64, 60, 57, 53],   # Fmaj7
    [38, 50, 53, 57, 62, 57, 53, 50],   # Dm9
    [40, 52, 57, 59, 64, 59, 57, 52],   # E7sus -> resolves back to Am
]
BPM = 66
STEP = 60.0 / BPM / 2  # eighth notes


def midi_hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def note(freq, dur, vel):
    n = int(dur * SR)
    t = np.arange(n) / SR
    # piano-ish: fundamental + decaying harmonics, fast attack
    sig = (
        np.sin(2 * np.pi * freq * t)
        + 0.45 * np.sin(2 * np.pi * 2 * freq * t)
        + 0.18 * np.sin(2 * np.pi * 3 * freq * t)
        + 0.07 * np.sin(2 * np.pi * 4 * freq * t)
    )
    env = (1 - np.exp(-t * 60)) * np.exp(-t * 2.2)
    return (sig * env * vel).astype(np.float32)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seconds", type=float, required=True)
    ap.add_argument("--sr", type=int, default=44100)
    ap.add_argument("--out", default="music.wav")
    a = ap.parse_args()
    global SR
    SR = a.sr

    total = int(a.seconds * SR)
    out = np.zeros(total + SR * 2, dtype=np.float32)  # tail room for decays
    beat = 0
    bar_i = 0
    while beat * STEP < a.seconds:
        bar = BARS[bar_i % len(BARS)]
        for s_i, m in enumerate(bar):
            at = int((beat * STEP + s_i * STEP) * SR)
            vel = 0.5 if s_i == 0 else 0.30 + 0.10 * ((bar_i + s_i) % 3 == 0)
            if at >= len(out):
                continue
            seg = note(midi_hz(m), 1.6, vel)
            end = min(at + len(seg), len(out))
            out[at:end] += seg[: end - at]
        beat += len(bar)
        bar_i += 1

    # gentle echo for space (two quiet repeats), then trim + fade out
    echo = np.zeros_like(out)
    for delay_s, gain in ((0.34, 0.20), (0.67, 0.10)):
        d = int(delay_s * SR)
        echo[d:] += out[:-d] * gain
    out = (out + echo)[:total]
    peak = float(np.max(np.abs(out))) or 1.0
    out *= 0.5 / peak
    fade = int(min(3.0, a.seconds * 0.1) * SR)
    out[-fade:] *= np.linspace(1, 0, fade).astype(np.float32)
    out[: int(1.5 * SR)] *= np.linspace(0, 1, int(1.5 * SR)).astype(np.float32)
    sf.write(a.out, out, SR, subtype="PCM_16")
    print(f"music {a.seconds}s -> {a.out}")


if __name__ == "__main__":
    main()
