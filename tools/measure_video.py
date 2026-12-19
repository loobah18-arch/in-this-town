"""Measure a finished video's numbers: duration, cut count, loudness.

Run locally or in GitHub Actions (the stitch job runs it on every film).
This is the measuring half of the fix loop: compare these numbers with the
reference reel (REVISIONS.md) and fix the biggest gap next round.

Usage: measure_video.py path/to/final.mp4
"""
import json
import re
import subprocess
import sys


def measure(path):
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", path],
        capture_output=True, text=True)
    dur = float(json.loads(probe.stdout)["format"]["duration"])

    cuts = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", path,
         "-filter:v", "select='gt(scene,0.35)',metadata=print:direct=1", "-f", "null", "-"],
        capture_output=True, text=True)
    cut_count = cuts.stderr.count("lavfi.scene_score")

    loud = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", path,
         "-af", "loudnorm=print_format=json", "-f", "null", "-"],
        capture_output=True, text=True)
    m = re.search(r'"input_i"\s*:\s*"(-?[\d.]+)"', loud.stderr)
    tp = re.search(r'"input_tp"\s*:\s*"(-?[\d.]+)"', loud.stderr)
    lra = re.search(r'"input_lra"\s*:\s*"(-?[\d.]+)"', loud.stderr)
    return {
        "file": path,
        "duration_s": round(dur, 1),
        "cuts": cut_count,
        "cuts_per_sec": round(cut_count / dur, 2) if dur else 0,
        "loudness_LUFS": float(m.group(1)) if m else None,
        "true_peak_dB": float(tp.group(1)) if tp else None,
        "loudness_range": float(lra.group(1)) if lra else None,
    }


if __name__ == "__main__":
    r = measure(sys.argv[1])
    print(json.dumps(r, indent=1))
    print("targets: ~0.9 cuts/s, -14 LUFS, true peak under -1 dB (see REVISIONS.md)")
