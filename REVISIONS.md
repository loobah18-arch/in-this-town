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

## Round 3 — stick-man in the reels' visual language (branch feature/giant-reel-loop)

Measured on the three attached reels (Aura 6 ocean 35.8s, Aura 2 giants 40.1s,
Aura circle 33.5s): 1080x1920 30fps, all -14.1 LUFS (TP -1.5 to -2.4, LRA 2.4-3.5),
cuts 0.40 / 0.47 / 1.14 per s but burst-y (wide holds 2-7s, then 0.3-0.8s bursts),
white serif text with thick black outline built as fragments across shots, night/dusk
high-contrast lighting with glowing eyes and emissive magic circle, close-up-heavy
framing (faces filling 60-80% of frame), multiple expression/reaction states.
Differences left (accepted for stick-man): 3D materials, crowds, manga-panel ending.

Fixes this round (stick-man characters kept):
1. Script rewritten in our own words (66 words, still "stamps" / "booms" beats for make_bed).
2. Text restyled: Playfair Display white serif, thick black stroke, CAPS emphasis,
   fragment lines mid-lower frame, ornamented title card; gold cards removed.
3. Dusk/night palette: deep indigo sky, ember horizon, warm lantern key, stars,
   glowing ring (boosted emissive + ground light pool) and a point light on the ring
   that lights faces and casts rim light on every shot.
4. Giant's eyes glow amber (new eyeGlow face layer); new face states shock/scared/angry/speak.
5. Camera rebuilt close-up heavy: hero face fills ~90-100% of frame width in S3/S6b/S9a/S10b
   (50-57% of height), giant close-ups fill 61-68% height / 109-119% width (S8/S9b),
   0.2 s bursts go tighter still (S5b giant 72% / S5c Milo 63%); medium wides keep hero
   ~28-48% height and giant ~50-60%; low-angle giant (S7), boots/ring low shot (S4),
   pullback ending (S12).
6. Burst cuts at the stamp (giant face -> Milo's eyes -> giant arm -> impact wide with
   roll shake) and at "One!" (full body -> grin close-up -> boots/crack -> reaction wide);
   21 camera segments = 20 cuts over ~33-35 s (0.58-0.6 cuts/s, burst-weighted).
7. Voice speeds lowered to 1.02-1.10 to keep the shorter script in the 33-36 s window.

Stills gate in render.yml now samples 4/13/21/30/42/63/75/83/93% so one frame lands in
each key beat (title, close-ups, stamp burst, giant close-up, boots, walk-out, ending).

Measured on the finished render: 31.6 s, 17 cuts by the 0.35 scene detector
(20 planned camera segments; three burst cuts score 0.28-0.34); loudness first
missed at -15.2 LUFS / TP -0.6 / 96 kHz because alimiter's auto-level pegged the
true peak at 0 dB and defeated the two-pass linear loudnorm. Fixed chain
(alimiter level=false at 0.316, dynamic loudnorm TP=-2.0, resample 48 kHz)
measures -14.13 LUFS, TP -1.79 dB, LRA 4.9 on the encoded file.

## Round 4 — impacts actually happen (branch feature/giant-reel-loop)

User call: Round 3 only narrated "cliff splits / rocks leap". Now the events are
staged with analytic physics (gravity 9.8, restitution 0.38, friction, tumble,
settle — pure functions of t in cues.ts ballAt, verified by a local trajectory test):
- The Giant raises his foot and stamps it down on "stamps." (cast shot 5 leg swing
  + body dip): crack star grows from the foot, dust burst, shock ring, ejecta hops.
- The cliff (two hinged slabs back-left of the ring) splits on "splits.": slabs
  topple outward, a glowing fissure opens with light spill, debris falls ballistically
  from the seam and stays at the base, ground crack runs from the cliff foot.
- Ring rocks leap on "Rocks" with real arcs (vy 4.2-8 m/s), bounce, tumble and remain
  scattered where they land; S6 camera now holds the wide through split+leap instead
  of cutting to a face close-up mid-event (reaction close-up after).
- "One!" crack under Milo's boots: crack star grows, stone chips eject ballistically,
  scorched crater spreads in instead of popping in.
- "booms": crater flash light, big dust burst, shock ring to 13 m, second rock burst.
Stills gate gains a 45% frame (mid-split/leap beat).

Measured on the Round 4 render (run 50585695394, gate passed in CI):
31.6 s, 18 detected cuts (0.57/s), -14.16 LUFS, TP -1.68 dB, LRA 4.8.
Extracted frames at word times confirm: foot stamp with dust/crack in the
impact wide, cliff slabs toppled with debris mid-fall, rocks airborne at the
leap, boot chips at the crack, dust + shock face at the boom.
