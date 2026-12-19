"""Mix the final sound bed in GitHub: narration + ducked piano music +
synthesised impact sounds (stamp boom, riser, footstep thud).

Timings come from segments.json (the per-sentence voice timings): the boom
lands on the word "stamps", a riser builds into the word "booms", and the
music dips quiet just before the final footstep so the twist lands.

Usage: make_bed.py --narration mix.wav --music music.wav --segments segments.json --out bed.wav
"""
import argparse
import json

import numpy as np
import soundfile as sf


def resample(x, sr_from, sr_to):
    if sr_from == sr_to:
        return x
    n = int(round(len(x) * sr_to / sr_from))
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)


def boom(dur, f0, f1, gain):
    n = int(dur * 24000)
    t = np.arange(n) / 24000
    freq = f0 * (f1 / f0) ** (t / dur)
    phase = np.cumsum(2 * np.pi * freq / 24000)
    env = np.exp(-t * 4.5) * (1 - np.exp(-t * 90))
    return (np.sin(phase) * env * gain).astype(np.float32)


def riser(dur, gain):
    n = int(dur * 24000)
    t = np.arange(n) / 24000
    noise = np.random.default_rng(7).normal(0, 1, n).astype(np.float32)
    # crude low-pass feel: moving average grows shorter as it rises
    env = (t / dur) ** 2 * gain
    return (noise * env).astype(np.float32)


def word_time(seg, word):
    text = seg["text"]
    i = text.lower().find(word)
    if i < 0:
        return seg["start"]
    frac = i / max(len(text), 1)
    return seg["start"] + frac * (seg["end"] - seg["start"])


def add_at(track, sig, at_sec, sr=24000):
    s = int(at_sec * sr)
    end = min(s + len(sig), len(track))
    if s < len(track) and end > s:
        track[s:end] += sig[: end - s]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--narration", default="mix.wav")
    ap.add_argument("--music", default="music.wav")
    ap.add_argument("--segments", default="segments.json")
    ap.add_argument("--out", default="bed.wav")
    a = ap.parse_args()

    voice, sr = sf.read(a.narration, dtype="float32")
    if voice.ndim > 1:
        voice = voice.mean(axis=1)
    music, msr = sf.read(a.music, dtype="float32")
    if music.ndim > 1:
        music = music.mean(axis=1)
    music = resample(music, msr, sr)
    segs = json.load(open(a.segments))

    stamp_t = next((word_time(s, "stamps") for s in segs if "stamps" in s["text"]), None)
    boom_t = next((word_time(s, "booms") for s in segs if "booms" in s["text"]), None)

    n = len(voice)
    if len(music) < n:
        music = np.pad(music, (0, n - len(music)))
    music = music[:n]

    # duck the music just before the final footstep so the twist lands clean
    gain = np.full(n, 0.13, dtype=np.float32)
    if boom_t is not None:
        s0, s1 = int(max(0, boom_t - 2.2) * sr), int(min(n / sr, boom_t + 0.5) * sr)
        dip = np.linspace(0.13, 0.035, max(s1 - s0, 1), dtype=np.float32)
        gain[s0:s1] = np.minimum(gain[s0:s1], dip)

    bed = voice + music * gain
    if stamp_t is not None:
        add_at(bed, boom(0.9, 130, 34, 0.85), stamp_t)
    if boom_t is not None:
        add_at(bed, riser(1.8, 0.20), max(0.0, boom_t - 1.8))
        add_at(bed, boom(0.55, 95, 38, 0.9), boom_t)

    peak = float(np.max(np.abs(bed))) or 1.0
    if peak > 0.89:
        bed *= 0.89 / peak
    sf.write(a.out, bed, sr, subtype="PCM_16")
    print(f"bed {len(bed)/sr:.1f}s stamp={stamp_t} boom={boom_t} -> {a.out}")


if __name__ == "__main__":
    main()
