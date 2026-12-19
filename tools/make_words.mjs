// node tools/make_words.mjs  -> src/words.json
// Placeholder word timings at about 215 wpm, so the picture can be timed before a voice exists. When the real take is in,
// replace src/words.json with its transcribed timings (tools/transcribe.py) and every cue, cut and caption follows.
import fs from 'node:fs';
const SCRIPT = `You are steering home through a narrow channel, just before dark, with the harbour light winking somewhere ahead.
On one side a red buoy blinks. On the other, green. Why the colours?
Because out here, colour is a road sign. Red marks one edge of the safe water, green marks the other.
Without them, every buoy would look the same in the gloom, and the rocks would be waiting.
So each mark flashes in its own rhythm, again and again, like a name you learn by heart.
One flashing look is enough, and you know exactly where the safe water runs.`;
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
