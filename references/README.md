# Master animated shorts — reference kit (GitHub edition)

> Adapted from the Drive kit for this repo: there are **no Claude-app install steps and no paid-voice tools** here. Films are voiced with Kokoro and rendered entirely by GitHub Actions (see the repo root `README.md` and `.github/workflows/render.yml`). `SKILL.md` at the repo root is the adapted rulebook; this file keeps the kit's contents list with those adaptations applied.

Write, direct and build vertical animated shorts (40-65 s, up to 3 min) that turn one hidden mechanism, or an imagined "what if", into a tiny drama. Every short comes out in the same **locked look**: flat-paint characters with shaped heads and noodle limbs, in lit, detailed 3D worlds, filmed by a camera that never stops.

## What's inside

| Path | What it is |
|---|---|
| `SKILL.md` | The skill: story types, hooks, script voice, voiceover, the locked look, light, motion, overlap audit, camera, captions, sound, delivery and the final checklist |
| `brand.example.json` | The only part that is yours: channel, host character, voice, format, folders. The skill fills in `brand.json` on first use |
| `references/templates/` | Production brief (v4), set and environment template, Build Chain story template |
| `references/light-kit/` | Lighting code (`lightkit.tsx`) and how to use it |
| `references/acting/` | Face kit, acting rules, the motion study, and a head tracker to check stillness |
| `references/audit/` | Picture-based overlap audit, camera-in-set check, overlap check example |
| `references/nature/` | Grass, sky, clouds and trees: code and reference stills |
| `references/source/` | The worked example: a finished 14-second short ("The Lighthouse in Pyjamas") with all its code, its filled production brief, every check and a contact sheet (`demo_sheet.jpg`). No voice is included; bring your own |
| `references/camo-tree/` | Full code of a second film: depth of field, POV shots, nature, effects, plus nature/effects sets and its full sound mixer (its paid-voice adapter tools are excluded here) |

## Use in this repo

This kit lives in `references/` inside the GitHub repo. The example film's code (`references/source/`) is also present flattened at the repo root (`src/`, `tools/`, `package.json`) because that is what the GitHub render workflow builds; the hashes matched the kit when imported. To make a film here: create/switch a branch, adapt `src/cues.ts`, `src/cast.ts`, `src/world.tsx` and `script.txt`, then run the workflow.

## First run

On first use the skill asks you a few questions and saves your answers to `brand.json`:

- your channel or brand name and handle;
- whether you want a recurring host character, and if so their name, head shape, hero marker, costume and colours (built on the locked body plan);
- your text-to-speech provider, voice, accent and language, and whether your plan allows commercial use;
- resolution and frame rate (default 1080x1920, 30 fps);
- where projects and renders go.

Change an answer any time by editing `brand.json` or asking the agent to re-run the intake. Everything else (the look, light, motion, camera and captions) is locked and the same for every owner.

## What you need

- **Script and plan only:** just this repo's `SKILL.md`, templates and `brand.json`. Every step up to the shot list and production brief works without anything else installed.
- **To build and render the video:**
  - Node.js 20 or later, and the example's dependencies (`npm install` in a copy of `references/source/`): Remotion 4, @remotion/three, react-three-fiber 9, three 0.180, React 19;
  - Python 3.10+ with `numpy`, `Pillow`, `opencv-python` and `faster-whisper` (sound, contact sheets, transcription, head tracking);
  - ffmpeg on the PATH;
  - Kokoro text-to-speech, generated inside GitHub Actions (`tools/make_narration.py`; no account or keys);
  - web access for the real-reference research each shot requires; checks that need Python packages (`numpy`, `Pillow`, `opencv-python`, `faster-whisper`) run in GitHub Actions or locally as needed.
- **Optional:** an image-generation tool or texture library for photo texture plates, and an audio-analysis tool for checking sound effects.

## Keys and privacy

No API keys are needed in this repo: the voice (Kokoro) and music are generated in GitHub Actions. Never commit keys to `brand.json`, a script or a message if paid tools are ever added later.

## Your responsibility

You are responsible for the rights to everything you publish: music, sound effects, texture images, the voice, and the facts and stories in your scripts. The skill's checklist reminds you to check each one.
