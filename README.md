# Drive-Kit-Only Branch: Channel Buoys

This branch is built **only from the Google Drive master-animated-shorts kit**
(the `references/source` example film code, `SKILL.md`, `brand` files,
`LICENSE.md`, and the full `references/` library) — not from the town or
police-story rewrites on the other branches. The only additions are the
GitHub rendering glue (workflow + Kokoro voice/music tools from the
GitHub-edition branch), because the kit itself ships no voice or CI.

## The case: why channel buoys blink red and green

A “you” explainer (SKILL Type B): steering home through a narrow channel at
dusk. Red and green buoys mark the edges of the safe water, each flashing in
its own rhythm so a skipper can follow the channel between the rocks by
colour and timing alone.

Story files adapted from the Drive example (lighthouse film):
`script.txt` (new narration), `src/cues.ts` (word anchors + dawn/dusk
palettes), `src/world.tsx` (flashing red/green channel-buoy pairs + pulsing
harbour-light lamp), `tools/make_words.mjs` (new script). Everything else —
characters, boat, sea, towers, locked light, camera, captions — is the
Drive example film as shipped.

## Render (entirely in GitHub)

Actions → **Render Police Story Cartoon** → Run workflow (on this branch).
GitHub generates the Kokoro narration and piano loop, times every word to
the voice, draws the film in 16 parallel shards, then joins pictures +
voice + music into the `police-story-cartoon` artifact.
