// THE CONTRACT for "In This Town": timing, layout, palettes and the camera.
// Six shots, one small-town street: dawn at the bakery, the baker waving,
// neighbours hurrying at noon, the empty street at dusk, every window lit,
// and a wave goodbye in the lamp-light. Words come from src/words.json
// (placeholder timings from tools/make_words.mjs); cuts, faces and camera
// moves are tied to words, never to fixed seconds.
// The cartoon engine (drawn characters, locked light, camera moves) is the
// one from video #3 "The Lighthouse in Pyjamas"; the place, cast and script
// below are this town's own.
import words from './words.json';

export const FPS = 30;
const WD = words as { w: string; s: number; e: number }[];
const s = (i: number) => WD[i].s, e = (i: number) => WD[i].e;
export const DURATION = Math.round((e(WD.length - 1) + 0.6) * FPS) / FPS;

// word anchors (index into words.json)
export const T = {
  bakery: s(6), waves: s(10), noon: s(18), identical: s(34), light: s(41), knows: s(46), exactly: s(47),
};
// first word of each shot
const SHOT_WORDS = [0, 8, 17, 27, 35, 42];

// ---------- maths ----------
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => { const x = clamp(u); return x * x * (3 - 2 * x); };
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const sprog = (t: number, a: number, b: number) => smooth(prog(t, a, b));
export type V3 = [number, number, number];
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const cutAt = (t: number) => (Math.floor(t * FPS) + 0.5) / FPS;

// ---------- cuts ----------
let CUTS_: number[] | null = null;
export const CUTS = () => (CUTS_ ??= SHOT_WORDS.map((i) => (i === 0 ? 0 : cutAt(s(i) - 0.08))));
export const shotNo = (t: number) => { const c = CUTS(); let n = 1; for (let i = 0; i < c.length; i++) if (t >= c[i]) n = i + 1; return n; };
export const cutOf = (n: number) => (n > CUTS().length ? DURATION : CUTS()[n - 1]);

// ---------- the place: one small-town street ----------
// Houses face +z across a sidewalk; the road runs along x at z = 0..7.
// Flat ground (y = 0) everywhere the camera looks.
export const TOWER = { h: 48, r0: 4.3, r1: 2.8, base: 4.6 };   // kept for the reused House/Tower kit
export const groundY = (_x: number, _z: number) => 0;
export const at = (x: number, z: number, dy = 0): V3 => [x, dy, z];
export const BAKERY: V3 = [-4, 0, -9.6];      // where the baker stands in his doorway
export const LAMP_XS = [-12, 0, 12];

// ---------- times of day ----------
export type Tod = 'dawn' | 'day' | 'dusk';
export const todOf = (n: number): Tod => (n === 1 ? 'dawn' : n === 4 || n === 6 ? 'dusk' : 'day');
export type Pal = { sun: string; sunI: number; hemiTop: string; hemiBot: string; hemi: number; zen: string; hor: string; fog: string; elev: number; az: number; exp: number; fogNear: number; fogFar: number; cover: number; belly: string; cloud: string; amb: string; ambI: number; sea: string; seaFar: string };
// dawn/evening: sun low behind the houses (az near PI), warm horizon; day: high front sun.
const PALS: Record<Tod, Pal> = {
  dawn: { sun: '#FFD9A8', sunI: 2.7, hemiTop: '#8C9CFF', hemiBot: '#7A5A6E', hemi: 0.75, zen: '#5A6EC2', hor: '#FFD9B0', fog: '#E4C4A4', elev: 0.20, az: Math.PI - 0.55, exp: 1.55, fogNear: 45, fogFar: 420, cover: 0.30, belly: '#D8BFA8', cloud: '#F6E4D0', amb: '#E8D8FF', ambI: 0.45, sea: '#1E6E8E', seaFar: '#6FA4BE' },
  day: { sun: '#FFF0D2', sunI: 3.1, hemiTop: '#8C9CFF', hemiBot: '#6A5A8C', hemi: 1.05, zen: '#2E62C2', hor: '#D8E6F0', fog: '#C4D4E0', elev: 0.78, az: 1.05, exp: 1.85, fogNear: 60, fogFar: 520, cover: 0.32, belly: '#C8CCDC', cloud: '#F6F4F0', amb: '#DCDCFF', ambI: 0.5, sea: '#1E6E8E', seaFar: '#6FA4BE' },
  dusk: { sun: '#FFB37A', sunI: 2.5, hemiTop: '#6A74C8', hemiBot: '#4A3550', hemi: 0.6, zen: '#45468C', hor: '#FFB37A', fog: '#A8889C', elev: 0.14, az: Math.PI - 0.35, exp: 1.3, fogNear: 45, fogFar: 480, cover: 0.26, belly: '#C8A898', cloud: '#F8D8C0', amb: '#D8BCFF', ambI: 0.42, sea: '#2A5A78', seaFar: '#C8C4B8' },
};
export const palette = (t: number): Pal => PALS[todOf(shotNo(t))];
export const sunDir = (t: number): V3 => { const p = palette(t); return [Math.sin(p.az) * Math.cos(p.elev), Math.sin(p.elev), Math.cos(p.az) * Math.cos(p.elev)]; };

// ---------- camera ----------
// Keys per shot (cut: true opens a shot). Monotone Hermite through a shot's keys.
type Key = { t: number; p: V3; l: V3; f: number; r?: number; cut?: boolean; fd?: number; ap?: number; near?: number };
const K = (): Key[] => {
  const c = (n: number) => cutOf(n), end = (n: number) => cutOf(n + 1);
  return [
    // S1 dawn wide: the street wakes, bakery centre, lamps still on
    { t: c(1), p: [-13, 2.4, 9], l: [-2, 2.5, -13], f: 50, cut: true, ap: 6, fd: 26 },
    { t: end(1), p: [-9, 2.8, 6], l: [-1, 2.8, -13], f: 46, ap: 6, fd: 22 },
    // S2 close on the baker waving in his doorway
    { t: c(2), p: [1.4, 1.7, -0.5], l: [-0.6, 1.3, -6], f: 42, cut: true, ap: 12, fd: 6.5 },
    { t: end(2), p: [0.9, 1.6, -1.8], l: [-0.4, 1.4, -6], f: 40, ap: 12, fd: 5 },
    // S3 noon bustle: neighbours cross the frame both ways
    { t: c(3), p: [-10, 2.2, 5], l: [0, 1.6, -5], f: 46, cut: true, ap: 8, fd: 14 },
    { t: end(3), p: [6, 2.4, 3], l: [8, 1.5, -5], f: 44, ap: 8, fd: 14 },
    // S4 the empty evening street, long lens, lamps not yet lit: two dark rows of houses
    { t: c(4), p: [-2, 2.6, 44], l: [0, 4, -16], f: 18, cut: true, ap: 6, fd: 62 },
    { t: end(4), p: [0, 2.8, 40], l: [0, 4.5, -16], f: 17, ap: 6, fd: 58 },
    // S5 swoop along the lit windows as the folk gather
    { t: c(5), p: [-16, 3.2, -1], l: [-8, 3.5, -13], f: 56, cut: true, ap: 8, fd: 20 },
    { t: end(5), p: [8, 4.2, -3], l: [10, 4, -14], f: 54, ap: 8, fd: 20 },
    // S6 behind the little group, waving at the lights / camera
    { t: c(6), p: [1.6, 1.8, 2.5], l: [0.2, 1.4, -5], f: 42, cut: true, ap: 12, fd: 8 },
    { t: DURATION, p: [1.0, 1.7, 1.2], l: [0.2, 1.5, -5], f: 40, ap: 12, fd: 6.5 },
  ];
};
let KEYS: Key[] | null = null;
const keys = () => (KEYS ??= K());
const herm = (ks: Key[], t: number, get: (k: Key) => number) => {
  if (t <= ks[0].t) return get(ks[0]);
  if (t >= ks[ks.length - 1].t) return get(ks[ks.length - 1]);
  let i = 0; while (i < ks.length - 2 && t > ks[i + 1].t) i++;
  const k0 = ks[i], k1 = ks[i + 1], h = k1.t - k0.t, u = (t - k0.t) / h;
  const d = (j: number) => {
    if (j <= 0 || j >= ks.length - 1) return 0;
    const a = (get(ks[j]) - get(ks[j - 1])) / (ks[j].t - ks[j - 1].t), b = (get(ks[j + 1]) - get(ks[j])) / (ks[j + 1].t - ks[j].t);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const m0 = d(i) * h, m1 = d(i + 1) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * get(k0) + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * get(k1) + (u3 - u2) * m1;
};
const shotOf = (t: number) => { const ks = keys(); let a = 0; for (let i = 0; i < ks.length; i++) if (ks[i].cut && ks[i].t <= t) a = i; let b = ks.length; for (let i = a + 1; i < ks.length; i++) { if (ks[i].cut) { b = i; break; } } return ks.slice(a, b); };
export const shotStart = (t: number) => shotOf(t)[0].t;
export const camAt = (t: number) => {
  const ks = shotOf(t);
  const gg = (f: (k: Key) => number) => herm(ks, t, f);
  const p: V3 = [gg((k) => k.p[0]), gg((k) => k.p[1]), gg((k) => k.p[2])];
  const l: V3 = [gg((k) => k.l[0]), gg((k) => k.l[1]), gg((k) => k.l[2])];
  const dist = Math.hypot(l[0] - p[0], l[1] - p[1], l[2] - p[2]);
  return { p, l, f: gg((k) => k.f), r: gg((k) => k.r ?? 0), ap: gg((k) => k.ap ?? 10), fd: gg((k) => k.fd ?? dist), near: ks[0].near ?? 0.05 };
};
