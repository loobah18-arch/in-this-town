# Automation — making this film on its own

This branch (`feature/giant-reel-loop`) is self-contained: everything (voice,
word timings, picture, music/impact bed, loudness, measurement) is generated in
GitHub Actions from the files in this repo. No local rendering, no paid/cloud
tools (Kokoro voice, synthesized music/impacts), no hand-edited timings.

## One command

```bash
tools/make_film.sh                      # full film: dispatch, watch, download, re-measure
tools/make_film.sh --mode stills        # fast gate only: renders 10 check frames (~10 min)
tools/make_film.sh --branch <branch> --out <dir>
```

`make_film.sh` dispatches `.github/workflows/render.yml` on the **pushed** tip
of the branch (push first — CI never sees uncommitted files), watches the run,
downloads the artifact, and re-runs the measurement gate locally.

Manual equivalent:

```bash
gh workflow run render.yml -R loobah18-arch/in-this-town --ref feature/giant-reel-loop -f mode=full
gh run watch <run-id> -R loobah18-arch/in-this-town --exit-status
gh run download <run-id> -R loobah18-arch/in-this-town -n police-story-cartoon -D out/film
```

## Pipeline (per run)

1. **voice** — Kokoro narration from `script.txt` (`tools/make_narration.py`),
   piano loop (`tools/make_music.py`), impact bed (`tools/make_bed.py`; requires
   the cue words "stamps"/"booms" in the script), real word timings
   (`tools/prepare_words.py`; asserts timing count == script word count).
2. **stills** — 10 gate frames at 4/13/21/30/42/45/63/75/83/93% (`check-stills`
   artifact). The full render only starts if these render cleanly.
3. **render** — 16 parallel shards, silent picture (`npm ci` from the committed
   lockfile).
4. **stitch** — concat shards, limiter + loudnorm to −14 LUFS / TP −2.0 at
   48 kHz, then `tools/measure_video.py --assert-targets` **fails the run** if
   the film is off-spec. Artifact: `police-story-cartoon` (`final.mp4`).
5. **listen** (advisory, never blocks) — `tools/senses.py` transcribes the mix
   with faster-whisper and diffs it against `script.txt`, and saves a
   spectrogram + contact sheet. Artifact: `listen-report`. This is the
   pipeline's proxy for hearing: it catches missing/wrong words, clipping
   risk and dead silences, but cannot judge voice timbre or acting (see
   SKILL.md section 9). Locally: `python3 tools/senses.py <film>.mp4 --transcribe`.

## Quality gates (hard failures, not warnings)

`measure_video.py --assert-targets` (also re-run by `make_film.sh`):

| Check | Gate |
|---|---|
| Duration | 25–45 s |
| Detected cuts (scene score > 0.35) | ≥ 12 |
| Loudness | −14.8 … −13.4 LUFS |
| True peak | ≤ −1.2 dB |

Targets/context: `REVISIONS.md`. Ballistic rock physics has a local self-check:
`tools/check.sh` (tsc + `tools/check_ballistic.ts`) — run it before pushing
picture changes.

## Changing the story

1. Edit `script.txt`. Keep the cue words the bed/camera anchors expect
   ("stamps.", "booms", and the word-index anchors in `src/cues.ts` T/SHOT_WORDS
   if the word count or order changes).
2. Regenerate the local placeholder timings: `node tools/make_words.mjs`
   (reads `script.txt`; CI overwrites `src/words.json` with real voice timings).
3. `tools/check.sh`, commit, push, then `tools/make_film.sh --mode stills`
   before a full render.

## Scheduling

GitHub `schedule:` triggers only run from the default branch, so schedule from
outside: any machine/cron with an authenticated `gh` can drive this branch:

```cron
# daily 09:00 full film, log tail kept
0 9 * * * cd /path/to/in-this-town && tools/make_film.sh >> out/automation/cron.log 2>&1
```

Outputs land in `out/automation/<timestamp>/final.mp4` (full) or gate stills
(stills mode) if `--out` is not given elsewhere; the same files are always in
the run's GitHub artifacts (`police-story-cartoon` / `check-stills`, 14 days).

## Requirements

- `gh` CLI authenticated for `loobah18-arch/in-this-town`, `python3`, `ffmpeg`/`ffprobe`.
- Branch pushed; the workflow builds exactly the pushed tip.
- Public repo → free parallel minutes; a full run is ~40–70 min wall-clock.
