// node tools/make_words.mjs  -> src/words.json
// Placeholder word timings at about 215 wpm, so the picture can be timed before a voice exists. When the real take is in,
// replace src/words.json with its transcribed timings (tools/transcribe.py) and every cue, cut and caption follows.
import fs from 'node:fs';
const SCRIPT = `In this town, the Storm Giant gives little Milo one rule: stay inside the glowing circle.
Ten heartbeats. That's all. Stand there, tiny keeper, while the storm comes in.
So the Giant stamps. The cliff cracks. Rocks leap. Milo doesn't fall.
The Giant looms down, baffled. 'How are you still standing?!'
He counts it out, wave by wave. 'One!' The stone splits beneath Milo's feet.
Ten heartbeats gone. Milo steps free, and the crater booms from his single footstep.`;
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
