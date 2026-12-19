# Revisions log — measuring and fixing, round by round

Method (adapted from the FreshStack loop to GitHub): measure the target,
render stills fast, fix the biggest gap, log it here, then full-render.
The GitHub workflow does the measuring/stills/rendering without a human:
voice → **stills check (gates the render)** → 16-shard render → join with
loudness fix → `tools/measure_video.py` numbers printed in the log.

## Target numbers (measured from the reference reel, 33.5 s)

| Metric | Reel | Our giant film (before fixes) |
|---|---|---|
| Cuts | 29 (~0.9/s) | 4 (~0.1/s) |
| Loudness | −14.2 LUFS, peak −1.8 dB | −20.9 LUFS, peak −2.1 dB |
| Captions | Big phrase cards only | Word-by-word **and** phrases (double text) |
| Shots | New idea every 1–3 s | 6 shots of ~7 s |

## Round 1 — reel-quality fixes (this branch)

1. **Title typo fixed** — literal `\u2019s` in “Giant’s” → plain apostrophe.
2. **Pacing: 6 → 12 shots** — each script line split in two, alternating
   wide/close cameras; voice speeds raised (1.10–1.22) and pauses
   shortened in `tools/make_narration.py`; target ~33–36 s total.
3. **Phrase-only text** — word-by-word captions removed from `Video.tsx`;
   gold phrase cards now match the reel’s beats.
4. **Loudness −14 LUFS** — stitch step now runs `loudnorm=I=-14:TP=-1.5`;
   `tools/measure_video.py` prints the achieved numbers every run.
5. **Impact sounds** — new `tools/make_bed.py`: stamp boom on “stamps”,
   riser into the final “booms”, music ducks out just before the footstep
   so the twist lands in near-silence.
6. **Flying rocks** — debris arcs up and spins for half a second at the
   stamp (shot 6), then lands and stays.
7. **Giant staging** — giant moved closer and scaled 6.5 → 5.2, flat pads
   added under circle/giant in `groundY`, opening camera lifted so his
   feet + the circle both read.
8. **Warm faces** — dusk fill light changed from lavender to warm amber.
9. **Camera shake** — stronger roll/bounce keys at the stamp impact.
10. **Self-checking pipeline** — new `stills` job renders 5 frames and
    gates the full render; voice packages pinned with version bounds and
    pip/npm caching so runs don’t break or re-download everything.
11. **Dead boat code removed** from this branch’s world/cues path.

Next round candidates (from stills): giant close-up framing, phrase-card
size/weight vs reel, rock flight timing, loudness after normalization.

## Round 2 — visible reel-gap fixes (branch feature/giant-reel-loop)

Measured gaps vs reel: cuts 0.25/s (target ~0.9), loudness -16.1 (target -14),
hero cropped at frame edge in stamp wide shot, giant legs thin in close-up.
Fixes: rapid punch-in camera cuts inside every shot (23 cut keys, ~0.65/s);
two-pass loudness with peak limiter (tested locally: -14.08 LUFS, TP -1.0);
hero re-framed into shot 5; giant in long greatcoat; hero boots.
