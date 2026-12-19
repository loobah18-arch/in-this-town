// THE CONTRACT: timing, layout, palettes and the camera. Every other file reads its numbers from here.
// Demo short: "The Lighthouse in Pyjamas" (lighthouse daymarks). Six shots, about 14 s, Type C beats (hook, the weird part,
// the reason, the closer). The words come from src/words.json (placeholder timings from tools/make_words.mjs until a real
// voice take replaces them); cuts, faces and camera moves are tied to words, never to fixed seconds.
import words from './words.json';

export const FPS = 30;
const WD = words as { w: string; s: number; e: number }[];
const s = (i: number) => WD[i].s, e = (i: number) => WD[i].e;
export const DURATION = Math.round((e(WD.length - 1) + 0.6) * FPS) / FPS;   // the last word lands 0.6 s before the end

// word anchors (index into words.json)
export const T = {
  circle: s(15), storm: s(26), standing: s(50), one: s(58), footstep: s(78),
};
// first word of each shot
const SHOT_WORDS = [0, 8, 16, 20, 29, 35, 41, 46, 51, 58, 65, 72];

// ---------- maths ----------
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => { const x = clamp(u); return x * x * (3 - 2 * x); };
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const sprog = (t: number, a: number, b: number) => smooth(prog(t, a, b));
export type V3 = [number, number, number];
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const cutAt = (t: number) => (Math.floor(t * FPS) + 0.5) / FPS;   // cuts land between frames

// ---------- cuts ----------
let CUTS_: number[] | null = null;
export const CUTS = () => (CUTS_ ??= SHOT_WORDS.map((i) => (i === 0 ? 0 : cutAt(s(i) - 0.08))));
export const shotNo = (t: number) => { const c = CUTS(); let n = 1; for (let i = 0; i < c.length; i++) if (t >= c[i]) n = i + 1; return n; };
export const cutOf = (n: number) => (n > CUTS().length ? DURATION : CUTS()[n - 1]);

// ---------- the place: a barrier-island cape, late morning ----------
// Sea level is y = 0. The beach rises from the waterline at z = -55 to a dune ridge at z = -68, then a flat sandy plain where
// the two towers stand (real proportions of an 1870s first-order coast tower: 50 m to the gallery, 8.6 m across at the base,
// 5.6 m at the top). Tower A is bare red brick; tower B wears the black-and-white spiral.
export const TOWER = { h: 48, r0: 4.3, r1: 2.8, base: 4.6 };
export const TOWER_A: V3 = [-15, 0, -94];
export const TOWER_B: V3 = [16, 0, -102];
export const PLAIN_Y = 2.6;   // the sandy plain round the towers
const dune = (x: number, z: number) => 1.6 * Math.exp(-(((z + 68) / 4.2) ** 2)) * (0.75 + 0.25 * Math.sin(x * 0.11 + 1.3) + 0.12 * Math.sin(x * 0.37));
export const CIRCLE_C: V3 = [0, 0, -68];   // the glowing circle on the plain (y from groundY)
export const groundY = (x: number, z: number) => {
  if (z > -46) return -1.2;                                         // seabed under the near water (never seen)
  const beach = lerp(-1.2, 1.4, sprog(z, -46, -62));                // the wet and dry beach
  const plain = lerp(beach, PLAIN_Y, sprog(z, -60, -76));
  const lump = 0.25 * Math.sin(x * 0.09 + z * 0.05) + 0.18 * Math.sin(x * 0.23 - z * 0.17);
  const back = sprog(z, -150, -190) * 7;                            // the maritime forest ridge behind
  let y = plain + dune(x, z) + (z < -76 ? lump : 0) + back;
  for (const T0 of [TOWER_A, TOWER_B, [0, 0, -68], [2, 0, -88]]) { const d = Math.hypot(x - T0[0], z - T0[2]); y = lerp(PLAIN_Y + 0.05, y, sprog(d, 9, 16)); }   // level pads: towers, circle, giant
  return y;
};
export const at = (x: number, z: number, dy = 0): V3 => [x, groundY(x, z) + dy, z];

// ---------- the sea and the boat ----------
// a long gentle swell; the sea shader uses the same formula, so the dory rides the surface you see
export const swell = (x: number, z: number, t: number) => 0.06 * Math.sin(0.35 * x + 0.9 * t) + 0.05 * Math.sin(0.27 * z - 0.7 * t + 1) + 0.03 * Math.sin(0.5 * (x + z) + 1.3 * t);
// the dory heads for tower B, sculled slowly; its frame: yaw about y (bow = local -z), heave and a little pitch and roll
export const BOAT_YAW = Math.atan2(-(TOWER_B[0] - 4), -(TOWER_B[2] - 10));
export const boatAt = (t: number) => {
  const d = 0.5 * t;                                                    // 0.5 m/s toward the tower
  const x = 4 - Math.sin(BOAT_YAW) * d, z = 10 - Math.cos(BOAT_YAW) * d;
  const y = swell(x, z, t);
  const pitch = (swell(x - Math.sin(BOAT_YAW) * 2, z - Math.cos(BOAT_YAW) * 2, t) - swell(x + Math.sin(BOAT_YAW) * 2, z + Math.cos(BOAT_YAW) * 2, t)) / 4;
  const roll = (swell(x + Math.cos(BOAT_YAW) * 0.8, z - Math.sin(BOAT_YAW) * 0.8, t) - swell(x - Math.cos(BOAT_YAW) * 0.8, z + Math.sin(BOAT_YAW) * 0.8, t)) / 1.6;
  return { p: [x, y, z] as V3, yaw: BOAT_YAW, pitch, roll };
};
// a point in the boat's frame -> world (local z toward the stern, y up from the waterline)
export const boatPt = (t: number, l: V3): V3 => {
  const b = boatAt(t), c = Math.cos(b.yaw), sn = Math.sin(b.yaw);
  const y = b.p[1] + l[1] - b.pitch * l[2] + b.roll * l[0];
  return [b.p[0] + c * l[0] + sn * l[2], y, b.p[2] - sn * l[0] + c * l[2]];
};
export const FLOOR_Y = 0.04;   // the dory's floorboards above the waterline (the hull bottom is 0.18 m lower)
// where the sculling oar pivots: the notch cut in the top of the transom
export const NOTCH: V3 = [0.06, 0.8, 2.58];

// ---------- times of day ----------
export type Tod = 'day' | 'backlit';
export const todOf = (_n: number): Tod => 'backlit';  // dusk storm light for the whole challenge  // dawn/dusk channel run: low sun, buoy lights read
export type Pal = { sun: string; sunI: number; hemiTop: string; hemiBot: string; hemi: number; zen: string; hor: string; fog: string; elev: number; az: number; exp: number; fogNear: number; fogFar: number; cover: number; belly: string; cloud: string; amb: string; ambI: number; sea: string; seaFar: string };
// az: angle of the direction TO the sun about y, from +z toward +x. Late morning, the sun high on the lens side and to the right,
// so both towers are side-lit and the spiral reads (S1, S2, S3, S5, S6). S4 ("Without paint, they look identical.") is the
// counterfactual: tower B is shown unpainted, the sun behind both, two matching shapes in the sea haze.
const PALS: Record<Tod, Pal> = {
  day: { sun: '#FFF0D2', sunI: 3.1, hemiTop: '#8C9CFF', hemiBot: '#6A5A8C', hemi: 1.05, zen: '#2E62C2', hor: '#D8E6F0', fog: '#C4D4E0', elev: 0.78, az: 1.05, exp: 1.85, fogNear: 60, fogFar: 520, cover: 0.32, belly: '#C8CCDC', cloud: '#F6F4F0', amb: '#DCDCFF', ambI: 0.5, sea: '#1E6E8E', seaFar: '#6FA4BE' },
  backlit: { sun: '#FFE6B8', sunI: 3.0, hemiTop: '#6A74C8', hemiBot: '#3A3058', hemi: 0.55, zen: '#3A5AA8', hor: '#F0D8B4', fog: '#A8A0A8', elev: 0.16, az: Math.PI - 0.1, exp: 1.3, fogNear: 60, fogFar: 640, cover: 0.25, belly: '#D8C8B4', cloud: '#F8E8D0', amb: '#FFE2B8', ambI: 0.4, sea: '#2A5A78', seaFar: '#C8C4B8' },
};
export const palette = (t: number): Pal => PALS[todOf(shotNo(t))];
export const sunDir = (t: number): V3 => { const p = palette(t); return [Math.sin(p.az) * Math.cos(p.elev), Math.sin(p.elev), Math.cos(p.az) * Math.cos(p.elev)]; };

// the lantern of tower B (gallery deck height, lens centre)
export const GALLERY_Y = PLAIN_Y + TOWER.base + TOWER.h;
export const GALLERY_DECK = GALLERY_Y + 0.17;   // the top of the gallery's iron deck plate (lighthouse.tsx): where the keeper's feet go
export const LENS: V3 = [TOWER_B[0], GALLERY_Y + 1.9, TOWER_B[2]];
// the keeper on tower B's gallery in S3, polishing the lantern glass (radius on the deck, angle about the tower from +z)
export const KEEPER_ANG = 0.55, KEEPER_R = 3.15;
export const keeperPos = (): V3 => [TOWER_B[0] + Math.sin(KEEPER_ANG) * KEEPER_R, GALLERY_DECK, TOWER_B[2] + Math.cos(KEEPER_ANG) * KEEPER_R];

// ---------- camera ----------
// Keys per shot (cut: true opens a shot). Monotone Hermite through a shot's keys. f = vertical fov (deg), ap = depth-of-field
// aperture (px of blur), fd = focus distance (defaults to the look point). Positions near the boat follow it (B()).
type Key = { t: number; p: V3; l: V3; f: number; r?: number; cut?: boolean; fd?: number; ap?: number; near?: number };
const K = (): Key[] => {
  const c = (n: number) => cutOf(n), end = (n: number) => cutOf(n + 1);
  return [
    { t: c(1), p: [4, 4.2, -48], l: [-1, 6, -86], f: 52, cut: true, ap: 8, fd: 28 },
    { t: s(4), p: [3.25, 4.3, -50.0], l: [-1.0, 5.75, -84.0], f: 50, ap: 8, fd: 28 },
    { t: s(4), p: [1.64, 4.85, -62.92], l: [-1.0, 5.75, -84.0], f: 44, cut: true, ap: 8, fd: 18 },
    { t: end(1), p: [2.5, 4.4, -52], l: [-1, 5.5, -82], f: 48, ap: 8, fd: 28 },
    { t: c(2), p: [1.5, 3.4, -58], l: [0, 3.8, -68], f: 44, cut: true, ap: 12, fd: 11 },
    { t: s(12), p: [1.35, 3.4, -59.5], l: [0.0, 3.8, -68.0], f: 43, ap: 12, fd: 11 },
    { t: s(12), p: [0.84, 3.55, -62.73], l: [0.0, 3.8, -68.0], f: 37, cut: true, ap: 12, fd: 7 },
    { t: end(2), p: [1.2, 3.4, -61], l: [0, 3.8, -68], f: 42, ap: 12, fd: 11 },
    { t: c(3), p: [0.6, 15, -55], l: [0, 2.6, -68], f: 46, cut: true, ap: 8, fd: 16 },
    { t: s(18), p: [0.9, 14.0, -56.0], l: [0.0, 2.6, -68.0], f: 45, ap: 8, fd: 16 },
    { t: s(18), p: [0.56, 9.67, -60.56], l: [0.0, 2.6, -68.0], f: 39, cut: true, ap: 8, fd: 10 },
    { t: end(3), p: [1.2, 13, -57], l: [0, 2.6, -68], f: 44, ap: 8, fd: 16 },
    { t: c(4), p: [2.2, 3.6, -60], l: [0, 3.8, -68], f: 38, cut: true, ap: 12, fd: 9 },
    { t: s(24), p: [2.0, 3.6, -61.0], l: [0.0, 3.8, -68.0], f: 37, ap: 12, fd: 9 },
    { t: s(24), p: [1.24, 3.68, -63.66], l: [0.0, 3.8, -68.0], f: 31, cut: true, ap: 12, fd: 6 },
    { t: end(4), p: [1.8, 3.6, -62], l: [0, 3.8, -68], f: 36, ap: 12, fd: 9 },
    { t: c(5), p: [-5, 3.2, -54], l: [0, 4, -76], f: 48, cut: true, ap: 8, fd: 24 },
    { t: s(32), p: [-4.5, 3.4, -55.0], l: [0.0, 4.0, -75.0], f: 46, ap: 8, fd: 24 },
    { t: s(32), p: [-2.79, 3.63, -62.6], l: [0.0, 4.0, -75.0], f: 40, cut: true, ap: 8, fd: 16 },
    { t: end(5), p: [-4, 3.6, -56], l: [0, 4, -74], f: 44, ap: 8, fd: 24 },
    { t: c(6), p: [-2.5, 1.7, -60], l: [0, 2.8, -68], f: 50, cut: true, ap: 10, fd: 9 },
    { t: c(6) + 0.3, p: [-1.4, 2.23, -63.66], l: [0.0, 2.85, -68.0], f: 49, r: 0.09, ap: 10, fd: 6 },
    { t: end(6), p: [-2, 2.0, -62], l: [0, 2.9, -68], f: 48, r: -0.05, ap: 10, fd: 9 },
    { t: c(7), p: [5, 6, -66], l: [1, 10, -90], f: 44, cut: true, ap: 10, fd: 24 },
    { t: s(43), p: [4.5, 6.0, -67.5], l: [1.0, 10.0, -90.0], f: 43, ap: 10, fd: 24 },
    { t: s(43), p: [3.17, 7.52, -76.05], l: [1.0, 10.0, -90.0], f: 37, cut: true, ap: 10, fd: 16 },
    { t: end(7), p: [4, 6, -69], l: [1, 10, -90], f: 42, ap: 10, fd: 24 },
    { t: c(8), p: [3, 13, -72], l: [1, 15, -92], f: 38, cut: true, ap: 12, fd: 22 },
    { t: s(48), p: [2.7, 12.8, -73.5], l: [1.0, 14.8, -92.0], f: 39, ap: 12, fd: 22 },
    { t: s(48), p: [2.05, 13.56, -80.53], l: [1.0, 14.8, -92.0], f: 33, cut: true, ap: 12, fd: 14 },
    { t: end(8), p: [2.4, 12.6, -75], l: [1, 14.6, -92], f: 40, ap: 12, fd: 22 },
    { t: c(9), p: [1.8, 3.4, -60], l: [0, 3.8, -68], f: 42, cut: true, ap: 12, fd: 9 },
    { t: s(54), p: [1.6, 3.45, -61.0], l: [0.0, 3.8, -68.0], f: 41, ap: 12, fd: 9 },
    { t: s(54), p: [0.99, 3.58, -63.66], l: [0.0, 3.8, -68.0], f: 35, cut: true, ap: 12, fd: 6 },
    { t: end(9), p: [1.4, 3.5, -62], l: [0, 3.8, -68], f: 40, ap: 12, fd: 9 },
    { t: c(10), p: [-3, 1.9, -61], l: [0, 2.9, -68], f: 50, cut: true, ap: 10, fd: 9 },
    { t: s(61), p: [-2.6, 2.0, -62.0], l: [0.0, 2.95, -68.0], f: 49, ap: 10, fd: 9 },
    { t: s(61), p: [-1.61, 2.36, -64.28], l: [0.0, 2.95, -68.0], f: 43, cut: true, ap: 10, fd: 6 },
    { t: end(10), p: [-2.2, 2.1, -63], l: [0, 3, -68], f: 48, ap: 10, fd: 9 },
    { t: c(11), p: [2, 3.6, -54], l: [0, 4, -66], f: 44, cut: true, ap: 10, fd: 12 },
    { t: s(68), p: [1.8, 3.55, -55.5], l: [0.0, 3.9, -65.5], f: 43, ap: 10, fd: 12 },
    { t: s(68), p: [1.12, 3.68, -59.3], l: [0.0, 3.9, -65.5], f: 37, cut: true, ap: 10, fd: 8 },
    { t: end(11), p: [1.6, 3.5, -57], l: [0, 3.8, -65], f: 42, ap: 10, fd: 12 },
    { t: c(12), p: [6, 7, -44], l: [0, 5, -80], f: 50, cut: true, ap: 8, fd: 36 },
    { t: s(75), p: [5.0, 6.5, -46.0], l: [0.0, 5.0, -79.0], f: 49, ap: 8, fd: 36 },
    { t: s(75), p: [3.1, 5.93, -58.54], l: [0.0, 5.0, -79.0], f: 43, cut: true, ap: 8, fd: 23 },
    { t: DURATION, p: [4, 6, -48], l: [0, 5, -78], f: 48, ap: 8, fd: 36 },
  ];
};
let KEYS: Key[] | null = null;
const keys = () => (KEYS ??= K());
// monotone cubic Hermite through the keys of one shot (eases in and out at the shot ends)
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
