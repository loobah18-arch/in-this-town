// node tools/make_words.mjs  -> src/words.json
// Placeholder word timings near real narration pace (~130 wpm) from script.txt (the single source of truth),
// so the picture can be timed before a voice exists. CI overwrites this file with the real
// Kokoro timings (tools/prepare_words.py); it only feeds local preview / type-checks.
import fs from 'node:fs';
const SCRIPT = fs.readFileSync(new URL('../script.txt', import.meta.url), 'utf8');
const out = []; let t = 0.08;
const lines = SCRIPT.split('\n');
lines.forEach((ln, li) => {
  for (const w of ln.split(/\s+/).filter(Boolean)) {
    const core = w.replace(/[^A-Za-z']/g, '');
    const d = (0.12 + core.length * 0.034) * 1.65;         // longer words take longer; scaled to voice pace
    out.push({ w, s: +t.toFixed(3), e: +(t + d).toFixed(3) });
    t += d + (/[,]$/.test(w) ? 0.07 : 0.015);
  }
  t += li === 1 ? 0.22 : 0.12;                           // the beat before "You see" is the longest
});
fs.writeFileSync(new URL('../src/words.json', import.meta.url), JSON.stringify(out, null, 0));
console.log(out.length, 'words, ends at', out[out.length - 1].e, 's,', Math.round(out.length / out[out.length - 1].e * 60), 'wpm');
