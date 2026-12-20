# Drive-Kit Branch: In This Town — The Storm Giant's Circle

Built on the Drive-kit branch's animation (Drive example film engine:
characters, sea/coast set, locked light, camera, captions), in the format of
the “In This Town” reference reel: a 30–40 second vertical story with a
gold title card, big phrase cards (“STAMP!”, “ONE!”, “MY FOOTSTEP.”),
dramatic zoom cuts, narration and music underneath.

**The case (new story, same format):** the Storm Giant gives little Milo one
rule — stay inside the glowing circle for ten heartbeats while the storm
comes in. The Giant stamps, the rock cracks, Milo doesn’t fall; the Giant
looms down baffled (“How are you still standing?!”), counts it out (“One!”),
and when Milo finally steps free the crater booms from his single footstep.

Story files adapted from the Drive example: `script.txt` (new narration),
`src/cues.ts` (anchors/camera for the circle stage), `src/cast.ts`
(Milo + giant-scale Storm Giant), `src/chars.ts` (hero/giant specs),
`src/world.tsx` (glowing circle, cracked rocks, crater), `src/Video.tsx`
(gold title/phrase cards). Everything else is the Drive film as shipped.

## Render (entirely in GitHub)

Actions → **Render Police Story Cartoon** → Run workflow (on this branch), or one command: `tools/make_film.sh` — see [AUTOMATION.md](AUTOMATION.md).
GitHub generates the Kokoro narration and piano loop, times every word to
the voice, draws the film in 16 parallel shards, then joins pictures +
voice + music into the `police-story-cartoon` artifact.
