// node tools/make_words.mjs  -> src/words.json
// Placeholder word timings at about 215 wpm, so the picture can be timed before a voice exists. When the real take is in,
// replace src/words.json with its transcribed timings (tools/transcribe.py) and every cue, cut and caption follows.
import fs from 'node:fs';
const SCRIPT = `In this town, dawn wakes the bakery first.
The baker waves as the first neighbours hurry past.
At noon, the whole street bustles with school and shopping.
Without lamps, the evening street would look identical.
So every window wears its warmest light.
One wave, and everybody knows exactly where home is.`;
const out = []; let t = 0.08;
const lines = SCRIPT.split('\n');
lines.forEach((ln, li) => {
  for (const w of ln.split(/\s+/)) {
    const core = w.replace(/[^A-Za-z']/g, '');
    const d = 0.12 + core.length * 0.034;                 // longer words take longer
    out.push({ w, s: +t.toFixed(3), e: +(t + d).toFixed(3) });
    t += d + (/[,]$/.test(w) ? 0.07 : 0.015);
  }
  t += li === 1 ? 0.22 : 0.12;                           // the beat before "You see" is the longest
});
fs.writeFileSync(new URL('../src/words.json', import.meta.url), JSON.stringify(out, null, 0));
console.log(out.length, 'words, ends at', out[out.length - 1].e, 's,', Math.round(out.length / out[out.length - 1].e * 60), 'wpm');
