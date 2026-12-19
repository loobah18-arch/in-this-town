# Branch: feature/midwest-style-cartoon

This branch retells, in its own words, the public headline story behind
Midwest Safety's "Off-Duty Cop Opens Fire After Getting Punched" (Chicago,
Little Village, just before 1 a.m.: an off-duty officer stopped by a group,
was punched, fired, a second man was also hurt, the officer drove a short
distance and fired again, responding officers took over, civilian
investigators are reviewing it, and the officer is on administrative duties
for 30 days). It is a cartoon reconstruction based on public news facts —
not their footage, not their narration, and names/details are kept generic.

GitHub generates the narration with Kokoro (an expressive text-to-speech
voice) from `script.txt`, times every word to that voice
(`tools/prepare_words.py`), generates an original eerie piano loop in the
mood of the "In This Town" background music (`tools/make_music.py`, mixed
quietly under the voice), draws the cartoon in 16 parallel shards, then
joins pictures, voice and music on top.

---
# In This Town (main branch version)

A silent animated short about one day in a small town — dawn at the bakery,
the baker waving, neighbours hurrying at noon, the empty lamp-less street at
dusk, every window lit, and a wave goodbye.

## Made entirely in GitHub, in video #3's cartoon style

This repo uses the same cartoon engine as "The Lighthouse in Pyjamas"
(master-animated-shorts video #3): hand-drawn characters with faces and
costumes, a 3D set with sunlight, shadows and a moving camera, word-by-word
captions, and 16 GitHub helpers drawing the frames in parallel.

What is new here is the town itself: `src/cues.ts` (street, camera, times of
day), `src/world.tsx` (houses, bakery sign, clock tower, lamps, noon car),
`src/cast.ts` / `src/chars.ts` (baker, neighbours, kid) and the script in
`tools/make_words.mjs`.

## Render

Press **Actions → Render In This Town → Run workflow**. GitHub's computers
draw all 503 frames, join them into `short.mp4`, and save it as the
`in-this-town-video` artifact. No voice (pictures + captions only), 1080x1920.

To change the story: edit the script in `tools/make_words.mjs`, run
`node tools/make_words.mjs`, update `TOTAL` in the workflow to the new frame
count, and update the shot/word anchors in `src/cues.ts`.

## Reference kit added (from the Drive master-animated-shorts kit)

Everything from the kit that this repo was missing is now included, adapted
for GitHub-only work (no Claude-app steps, no paid voice service):

- `SKILL.md` (repo root) — the full method/rulebook, with voice direction
  rewritten for our Kokoro generator (`tools/make_narration.py`)
- `brand.json` / `brand.example.json` — channel/host/voice/format identity
- `LICENSE.md` — the kit's draft licence (review before any selling use)
- `references/acting/` — acting + motion rules, face-kit images, head tracker
- `references/audit/` — audit method, overlap/camera check examples
- `references/light-kit/` — lighting guide + example images + light code
- `references/nature/` — nature guide, lab code, scenery/tree reference photos
- `references/templates/` — production brief (v4), build-chain and
  realistic-environments templates
- `references/camo-tree/` — the second example film in full (POV, depth of
  field, nature/effects, full sound mixer), **except** its paid-voice adapter
  tools (`gen_take` / `list_history` / `fetch_history`), which are excluded
- `references/source/` extras we lacked: filled production brief, source
  README, demo contact sheet, FaceSheet. (Its code also lives flattened at
  the repo root in `src/` + `tools/` — that is what the workflow builds.)
- `references/README.md` — the kit contents list, adapted for GitHub

Deliberately not added: the mobile Claude-app setup guide and contest PDF,
and any paid text-to-speech service or keys.
