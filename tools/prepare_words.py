"""Build src/words.json (caption/cut timings) from the real narration audio.

Reads script.txt (one line per shot) and the SRT subtitles edge-tts writes
for the generated voice, then gives every word a start/end inside the
subtitle cue that speaks it. Run in GitHub Actions right after TTS, before
the render jobs, so pictures, cuts and captions follow the actual voice.

Usage: prepare_words.py --script script.txt --srt narration.srt --out words.json
Prints total_frames=<n> (for the workflow matrix) on stdout.
"""
import argparse
import json
import re


def parse_srt(text):
    cues = []
    for block in re.split(r"\n\s*\n", text.strip()):
        m = re.search(r"(\d+):(\d+):(\d+),(\d+)\s*-->\s*(\d+):(\d+):(\d+),(\d+)", block)
        if not m:
            continue
        g = [int(x) for x in m.groups()]
        start = g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000
        end = g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000
        body = " ".join(ln.strip() for ln in block.splitlines()[1:] if "-->" not in ln).strip()
        cues.append((start, end, body))
    return cues


def norm(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", s)).strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--script", default="script.txt")
    ap.add_argument("--srt", default="narration.srt")
    ap.add_argument("--segments", default="")
    ap.add_argument("--out", default="words.json")
    a = ap.parse_args()

    words = open(a.script).read().split()
    if a.segments:
        # segments are individual spoken sentences with their own timings;
        # each segment's words are spread over its own audio by length
        segs = json.load(open(a.segments))
        out = []
        for seg in segs:
            ws = seg["text"].split()
            total = sum(len(w) + 1 for w in ws) or 1
            off = 0
            for w in ws:
                dur = (len(w) + 1) / total * (seg["end"] - seg["start"])
                st = seg["start"] + off / total * (seg["end"] - seg["start"])
                out.append({"w": w, "s": round(st, 3), "e": round(st + dur, 3)})
                off += len(w) + 1
        assert len(out) == len(words), f"{len(out)} segment words vs {len(words)} script words"
        json.dump(out, open(a.out, "w"), separators=(",", ":"))
        total_frames = round((out[-1]["e"] + 0.6) * 30)
        print(f"{len(out)} words (sentences), last word ends {out[-1]['e']}s, total_frames={total_frames}")
        return
    cues = parse_srt(open(a.srt).read())
    if not cues:
        raise SystemExit("no subtitle cues parsed")

    # cue spans in concatenated-cue-text characters
    cue_texts = [norm(c[2]) for c in cues]
    spans, pos = [], 0
    for txt in cue_texts:
        spans.append((pos, pos + len(txt)))
        pos += len(txt) + 1  # the joining space

    out, cursor = [], 0.0
    wi = 0  # char cursor in cue-text space
    for w in words:
        # which cue owns this word (by proportional character position)
        ci = next((i for i, (s0, e0) in enumerate(spans) if s0 <= wi < e0), len(spans) - 1)
        cs, ce, _ = cues[ci]
        cs0, ce0 = spans[ci]
        cue_words = cue_texts[ci].split()
        # split the cue's duration over its words by word length
        total = sum(len(x) + 1 for x in cue_words) or 1
        # word offset inside its cue: number of this cue's words already emitted
        k = sum(1 for o in out if o["_cue"] == ci)
        off = sum(len(x) + 1 for x in cue_words[:k])
        dur = (len(w) + 1) / total * (ce - cs)
        start = cs + off / total * (ce - cs)
        start = max(start, cursor)
        out.append({"w": w, "s": round(start, 3), "e": round(start + dur, 3), "_cue": ci})
        cursor = start + dur
        wi += len(w) + 1

    for o in out:
        del o["_cue"]
    json.dump(out, open(a.out, "w"), separators=(",", ":"))
    total_frames = round((out[-1]["e"] + 0.6) * 30)
    print(f"{len(out)} words, last word ends {out[-1]['e']}s, total_frames={total_frames}")


if __name__ == "__main__":
    main()
