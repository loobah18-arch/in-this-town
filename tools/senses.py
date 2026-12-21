"""Senses for an agent that cannot hear: turn a finished film into things it can inspect.

Always (ffmpeg/ffprobe only):
  - streams/duration probe
  - loudness (integrated / true peak / LRA) via loudnorm analysis
  - peak level (volumedetect) as a clipping-risk check
  - silent stretches > 0.5 s (silencedetect at -45 dB)
  - spectrogram PNG (audio as a picture the agent can view)
  - 1 fps contact sheet PNG (video as pictures the agent can view)

Optional (--transcribe, needs faster-whisper installed):
  - word-level transcript of the audio track, compared token-by-token with
    --script (default script.txt): matched / missing / extra word counts.
  - NOT speaker diarization: this film has a single Kokoro narrator voice by
    construction (tools/make_narration.py); separating speakers would need
    pyannote/WhisperX (HuggingFace token, heavy CPU) and is not wired here.

Usage:
  python3 tools/senses.py path/to/final.mp4 [--transcribe] [--script script.txt] [--out DIR]
Writes report.json + report.md + spectrogram.png + sheet.png into --out.
Exits 0 unless the input is unreadable; transcription problems are reported, not fatal.
"""
import argparse
import collections
import json
import re
import subprocess
import sys
from pathlib import Path


def run(args: list[str]) -> str:
    return subprocess.run(args, capture_output=True, text=True).stderr


def probe(path: str) -> dict:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,sample_rate",
         "-show_entries", "format=duration", "-of", "json", path],
        capture_output=True, text=True)
    return json.loads(out.stdout)


def loudness(path: str) -> dict | None:
    err = run(["ffmpeg", "-hide_banner", "-i", path, "-af", "loudnorm=print_format=json", "-f", "null", "-"])
    for m in reversed(re.findall(r"\{[^{}]*\}", err, re.S)):
        try:
            d = json.loads(m)
            if "input_i" in d:
                return {"LUFS": float(d["input_i"]), "true_peak_dB": float(d["input_tp"]), "LRA": float(d["input_lra"])}
        except Exception:
            pass
    return None


def peak_db(path: str) -> float | None:
    err = run(["ffmpeg", "-hide_banner", "-i", path, "-af", "volumedetect", "-f", "null", "-"])
    m = re.search(r"max_volume:\s*(-?[\d.]+) dB", err)
    return float(m.group(1)) if m else None


def silences(path: str) -> list[dict]:
    err = run(["ffmpeg", "-hide_banner", "-i", path, "-af", "silencedetect=noise=-45dB:d=0.5", "-f", "null", "-"])
    starts = [float(x) for x in re.findall(r"silence_start:\s*(-?[\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end:\s*(-?[\d.]+)", err)]
    return [{"start": s, "end": e, "dur": round(e - s, 2)} for s, e in zip(starts, ends)]


def tok(s: str) -> list[str]:
    return re.findall(r"[a-z0-9']+", s.lower())


def transcribe(path: str) -> dict:
    try:
        from faster_whisper import WhisperModel
    except Exception as e:
        return {"available": False, "reason": f"faster-whisper not installed ({type(e).__name__}); pip install faster-whisper"}
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         capture_output=True).stdout
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    segs, _info = model.transcribe(np.frombuffer(raw, np.float32).copy(), word_timestamps=True, beam_size=5)
    words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in s.words]
    return {"available": True, "words": words, "text": " ".join(w["w"] for w in words)}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("film")
    ap.add_argument("--transcribe", action="store_true")
    ap.add_argument("--script", default="script.txt")
    ap.add_argument("--out", default="senses-out")
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    rep: dict = {"file": a.film}
    try:
        rep["probe"] = probe(a.film)
    except Exception as e:
        print(f"cannot probe {a.film}: {e}", file=sys.stderr); return 1
    rep["loudness"] = loudness(a.film)
    pk = peak_db(a.film)
    rep["peak_dB"] = pk
    rep["clipping_risk"] = bool(pk is not None and pk > -0.5)
    rep["silences_over_0.5s"] = silences(a.film)
    # pictures an agent can look at: spectrogram + 1fps contact sheet
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", a.film,
                    "-lavfi", "showspectrumpic=s=1080x420", "-frames:v", "1", str(out / "spectrogram.png")])
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", a.film,
                    "-vf", "fps=1,scale=216:384,tile=6x6:padding=4:margin=4", "-frames:v", "1", str(out / "sheet.png")])
    rep["pictures"] = ["spectrogram.png", "sheet.png"]
    rep["speakers"] = "not measured: no diarization wired (single Kokoro narrator by construction; see AUTOMATION.md)"
    if a.transcribe:
        tr = transcribe(a.film)
        rep["transcription"] = {k: v for k, v in tr.items() if k != "words"}
        if tr.get("available"):
            rep["transcription"]["word_count"] = len(tr["words"])
            if Path(a.script).exists():
                want = collections.Counter(tok(Path(a.script).read_text()))
                got = collections.Counter(tok(tr["text"]))
                rep["transcription"]["missing_words"] = sorted((want - got).elements())
                rep["transcription"]["extra_words"] = sorted((got - want).elements())
                rep["transcription"]["matched"] = sum((want & got).values())
    (out / "report.json").write_text(json.dumps(rep, indent=1))
    lines = [f"# Senses report — {a.film}", ""]
    lines.append(f"- loudness: {rep['loudness']}")
    lines.append(f"- peak: {rep['peak_dB']} dB (clipping risk: {rep['clipping_risk']})")
    lines.append(f"- silences >0.5s: {rep['silences_over_0.5s']}")
    lines.append(f"- speakers: {rep['speakers']}")
    if a.transcribe:
        t = rep.get("transcription", {})
        lines.append(f"- transcription available: {t.get('available', False)}")
        if t.get("available"):
            lines.append(f"- words matched {t.get('matched')} / script; missing: {t.get('missing_words')}; extra: {t.get('extra_words')}")
            lines.append(f"- transcript: {t.get('text', '')}")
        else:
            lines.append(f"- reason: {t.get('reason')}")
    lines.append("- pictures: spectrogram.png, sheet.png (view these to inspect audio energy / picture)")
    (out / "report.md").write_text("\n".join(lines) + "\n")
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    sys.exit(main())
