// THE CONTRACT for the police-story cartoon: timing, layout, palettes and
// the camera. Eleven shots on one night street: the stop, the argument, the
// punch, the gunfire, the short drive and second volley, officers arriving,
// custody, the investigation, and the lingering question. Words come from
// src/words.json, regenerated in GitHub from the real narration subtitles
// (tools/prepare_words.py); cuts, faces and camera moves follow the voice.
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
  punch: s(38), fires: s(55), again: s(85), review: s(119), question: s(140),
};
// first word of each shot
const SHOT_WORDS = [0, 15, 28, 37, 49, 62, 74, 89, 104, 116, 130];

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
export const BAKERY: V3 = [-4, 0, -9.6];      // kept: bakery doorway position on this street
export const OFFICER_HOME: V3 = [-2, 0, -4.5]; // where the off-duty officer stands
export const MAN_HOME: V3 = [0.6, 0, -4.5];    // where the man steps forward
export const LAMP_XS = [-12, 0, 12];

// ---------- times of day ----------
export type Tod = 'dawn' | 'day' | 'dusk' | 'night';
export const todOf = (_n: number): Tod => 'night';
export type Pal = { sun: string; sunI: number; hemiTop: string; hemiBot: string; hemi: number; zen: string; hor: string; fog: string; elev: number; az: number; exp: number; fogNear: number; fogFar: number; cover: number; belly: string; cloud: string; amb: string; ambI: number; sea: string; seaFar: string };
// dawn/evening: sun low behind the houses (az near PI), warm horizon; day: high front sun.
const PALS: Record<Tod, Pal> = {
  night: { sun: '#BFD4FF', sunI: 0.7, hemiTop: '#3A4A8C', hemiBot: '#1E1A2E', hemi: 0.5, zen: '#141E3E', hor: '#3A4666', fog: '#2A3248', elev: 0.5, az: 0.8, exp: 1.15, fogNear: 30, fogFar: 260, cover: 0.5, belly: '#2A3350', cloud: '#8A94B8', amb: '#8AA0D8', ambI: 0.35, sea: '#1E6E8E', seaFar: '#6FA4BE' },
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
    // S1 the stop: wide night street, officer's SUV parked left, officer steps out
    { t: c(1), p: [-11, 2.6, 9], l: [-3, 2.2, -10], f: 48, cut: true, ap: 6, fd: 24 },
    { t: end(1), p: [-8, 2.6, 6], l: [-2, 2.0, -8], f: 45, ap: 6, fd: 20 },
    // S2 the group on the sidewalk, the officer talking to them
    { t: c(2), p: [-6, 1.9, 4], l: [1, 1.4, -6], f: 44, cut: true, ap: 10, fd: 12 },
    { t: end(2), p: [-4, 1.9, 2], l: [1.5, 1.4, -6], f: 42, ap: 10, fd: 11 },
    // S3 the man steps forward, argument heats up
    { t: c(3), p: [3.2, 1.7, 1.5], l: [-1, 1.4, -4.5], f: 40, cut: true, ap: 12, fd: 7 },
    { t: end(3), p: [2.6, 1.7, 0.5], l: [-1, 1.4, -4.5], f: 38, ap: 12, fd: 6 },
    // S4 the punch lands: tight two-shot, officer recoils
    { t: c(4), p: [1.6, 1.65, -0.6], l: [-1.2, 1.35, -4.5], f: 40, cut: true, ap: 12, fd: 5.5 },
    { t: end(4), p: [1.2, 1.6, -1.4], l: [-1.4, 1.3, -4.5], f: 42, ap: 12, fd: 5 },
    // S5 the officer fires; man goes down
    { t: c(5), p: [-0.4, 1.7, 0.8], l: [-1.6, 1.35, -4.5], f: 42, cut: true, ap: 12, fd: 6 },
    { t: end(5), p: [0.4, 1.8, -0.2], l: [-0.8, 1.1, -4.5], f: 44, ap: 12, fd: 6.5 },
    // S6 a second man is hurt; the group scatters
    { t: c(6), p: [5.2, 1.9, 1.8], l: [2.6, 1.2, -5], f: 42, cut: true, ap: 10, fd: 8 },
    { t: end(6), p: [4.6, 1.9, 0.8], l: [2.2, 1.2, -5], f: 44, ap: 10, fd: 8 },
    // S7 the short drive and second volley by the SUV
    { t: c(7), p: [-0.5, 2.1, 5], l: [-5, 1.4, -2], f: 44, cut: true, ap: 10, fd: 10 },
    { t: end(7), p: [0.5, 2.0, 3.5], l: [-4.5, 1.3, -2], f: 42, ap: 10, fd: 9 },
    // S8 responding officers rush in; hands up
    { t: c(8), p: [-8, 2.4, 7], l: [0, 1.8, -4], f: 46, cut: true, ap: 8, fd: 15 },
    { t: end(8), p: [-5, 2.2, 5], l: [0.5, 1.6, -4], f: 44, ap: 8, fd: 13 },
    // S9 custody: the man walked out between two officers
    { t: c(9), p: [-9, 2.2, 5], l: [-2, 1.4, -4], f: 44, cut: true, ap: 10, fd: 13 },
    { t: end(9), p: [-4, 2.0, 3], l: [-1, 1.4, -4], f: 42, ap: 10, fd: 11 },
    // S10 investigators replay the moment: frozen two-shot push-in
    { t: c(10), p: [2.2, 1.7, 1.8], l: [-1.2, 1.35, -4.5], f: 38, cut: true, ap: 12, fd: 7 },
    { t: end(10), p: [1.2, 1.65, 0.2], l: [-1.4, 1.3, -4.5], f: 36, ap: 12, fd: 5.5 },
    // S11 final: the officer alone under the lamp, head down
    { t: c(11), p: [2.4, 1.8, 3], l: [-2, 1.3, -3], f: 44, cut: true, ap: 12, fd: 8 },
    { t: DURATION, p: [1.4, 1.7, 1.4], l: [-2, 1.3, -3], f: 40, ap: 12, fd: 6 },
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
