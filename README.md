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
