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
  glow: s(11), circle: s(12), storm: s(28), stamp: s(29), split: s(32), rocks: s(33), leap: s(34),
  baffled: s(39), standing: s(40), counts: s(45), one: s(47), booms: s(61), footstep: s(65),
};
// first word of each shot
const SHOT_WORDS = [0, 6, 13, 17, 23, 30, 35, 40, 44, 47, 54, 58];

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

// ---------- ballistic rocks: analytic projectile motion, pure in t ----------
// Each flight launches from the rock's current rest state; bounces keep 38% of vertical speed and
// scrub horizontal velocity, so rocks tumble, land, and stay where they fell.
export type Flight = { t0: number; vx: number; vy: number; vz: number };
export type Ball = { x: number; z: number; y0?: number; s: number; ry: number; spin: number; flights: Flight[] };
export const ballAt = (b: Ball, t: number): { p: V3; ang: number } => {
  const G = 9.8;
  let x = b.x, z = b.z, y = b.y0 ?? groundY(x, z) + b.s * 0.32, ang = 0;
  for (const f of b.flights) {
    if (t < f.t0) break;
    let vx = f.vx, vy = f.vy, vz = f.vz, spin = b.spin, left = t - f.t0;
    let px = x, py = y, pz = z;
    for (let k = 0; k < 12 && left > 0; k++) {
      const h = Math.max(0, py - (groundY(px, pz) + b.s * 0.32));
      const dt = (vy + Math.sqrt(vy * vy + 2 * G * h)) / G; // time to fall back to rest height
      if (left < dt) { px += vx * left; pz += vz * left; py = py + vy * left - 0.5 * G * left * left; ang += spin * left; left = 0; break; }
      const vyHit = vy - G * dt;
      px += vx * dt; pz += vz * dt; ang += spin * dt; left -= dt;
      py = groundY(px, pz) + b.s * 0.32;
      vy = -vyHit * 0.38; vx *= 0.55; vz *= 0.55; spin *= 0.5;
      if (Math.abs(vy) < 1.1) { left = 0; break; } // settled
    }
    x = px; z = pz; y = py;
  }
  return { p: [x, y, z], ang };
};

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
  backlit: { sun: '#FFB068', sunI: 2.2, hemiTop: '#4A58B0', hemiBot: '#2A2038', hemi: 0.42, zen: '#141B48', hor: '#E07840', fog: '#3A2A48', elev: 0.10, az: Math.PI - 0.25, exp: 1.35, fogNear: 55, fogFar: 580, cover: 0.28, belly: '#7A4A58', cloud: '#C87858', amb: '#FFB878', ambI: 0.32, sea: '#16223C', seaFar: '#7A4650' },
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
// Camera: 12 shots, close-up heavy, with short burst cuts at the stamp and the "One!".
// Each segment is a cut (start key) followed by a slow move to its end; Hermite eases it.
// Hero head centre is at ground + 1.60*s (4.01 at s=0.85); giant head centre ground + 1.60*5.2 (10.97),
// head radii 0.31 and 1.89 world units. All look points below are built from those numbers.
type Seg = { a: number; b: number; p: [V3, V3]; l: [V3, V3]; f: [number, number]; ap?: number; fd?: [number, number] };
const K = (): Key[] => {
  const ts = T.stamp, tone = T.one;
  const c = (n: number) => cutOf(n), end = (n: number) => cutOf(n + 1), mid = (n: number, u: number) => lerp(c(n), end(n), u);
  const S = (a: number, b: number, p0: V3, p1: V3, l0: V3, l1: V3, f0: number, f1: number, ap = 8, fd?: [number, number]): Seg =>
    ({ a, b, p: [p0, p1], l: [l0, l1], f: [f0, f1], ap, fd });
  const segs: Seg[] = [
    // S1 title: both figures and the glowing ring; slow drift in (title text top)
    S(c(1), end(1), [0.9, 4.15, -61.3], [0.7, 4.05, -62.4], [0.35, 5.75, -82], [0.35, 5.9, -83], 46, 44, 8, [12, 16]),
    // S2 hero medium-close ("one RULE:"), slow push
    S(c(2), end(2), [0.48, 3.98, -65.55], [0.36, 3.94, -65.95], [0, 3.9, -68], [0, 3.88, -68], 41, 39, 14, [2.45, 2.05]),
    // S3 hero face close-up ("Stay OUT, little Milo.")
    S(c(3), end(3), [0.14, 3.99, -66.1], [0.09, 3.96, -66.38], [0, 3.89, -68], [0, 3.88, -68], 36, 35, 18, [1.9, 1.62]),
    // S4 low angle: Milo, boots and the glowing ring ("Not one TOE inside.")
    S(c(4), end(4), [0.55, 2.98, -64.4], [0.4, 2.96, -64.9], [0, 3.0, -67.2], [0, 3.02, -67.15], 43, 41, 10, [3.4, 3.1]),
    // S5a Milo steps in (low wide, giant looming behind)
    S(c(5), ts - 0.5, [0.1, 3.3, -60.4], [0.25, 3.3, -60.95], [-0.5, 4.3, -72], [0.0, 4.35, -72], 52, 48, 10, [7, 8]),
    // S5b burst: giant's face, eyes glowing (extreme close)
    S(ts - 0.5, ts - 0.28, [2.28, 10.9, -80.35], [2.24, 10.86, -80.55], [2, 10.74, -88], [2, 10.72, -88], 38, 38, 16, [7.7, 7.5]),
    // S5c burst: Milo's eyes
    S(ts - 0.28, ts - 0.12, [0.16, 4.02, -66.37], [0.13, 4.01, -66.44], [0, 4.0, -68], [0, 3.99, -68], 35, 35, 18, [1.63, 1.56]),
    // S5d burst: the giant's arm comes down AND his foot stamps, low angle framed on the foot
    S(ts - 0.12, ts - 0.04, [3.6, 3.1, -76.2], [3.4, 3.2, -76.6], [2.1, 4.6, -86.5], [2.1, 4.8, -86.5], 44, 44, 10, [11.5, 11.0]),
    // S5e impact wide: the foot lands on-camera here (slam completes ts+0.06), crack/dust grow in frame
    S(ts - 0.04, end(5), [0.85, 3.5, -60.9], [0.8, 3.6, -61.4], [0.45, 4.8, -75], [0.45, 4.9, -75], 44, 43, 10, [6.5, 8]),
    // S6a aftermath wide, held through the split and the leap so both impacts play out in frame
    S(c(6), T.leap + 0.35, [-0.35, 3.7, -58.4], [-0.55, 3.75, -59.0], [0.1, 4.7, -79], [0.1, 4.75, -79], 52, 52, 10, [8, 10]),
    // S6b Milo bracing (close, reaction after the leap is airborne)
    S(T.leap + 0.35, end(6), [0.16, 3.98, -66.12], [0.11, 3.96, -66.3], [0, 3.89, -68], [0, 3.88, -68], 36, 35.5, 18, [1.88, 1.7]),
    // S7 giant leans down (medium, low angle)
    S(c(7), end(7), [2.9, 4.3, -78.3], [2.5, 4.7, -79.8], [1.9, 9.6, -88], [1.9, 10.0, -88], 46, 44, 12, [8.5, 8.2]),
    // S8 giant face close-up ("STILL THERE? little keeper?")
    S(c(8), end(8), [2.24, 10.8, -78.8], [2.18, 10.68, -79.6], [2, 10.45, -88], [2, 10.42, -88], 37, 36.8, 16, [9.3, 8.5]),
    // S9a Milo close-up, bored
    S(c(9), mid(9, 0.6), [0.14, 3.98, -66.15], [0.1, 3.96, -66.35], [0, 3.89, -68], [0, 3.88, -68], 36, 35.5, 18, [1.85, 1.68]),
    // S9b cut to the giant counting
    S(mid(9, 0.6), end(9), [2.25, 10.75, -79.2], [2.2, 10.62, -79.9], [2, 10.45, -88], [2, 10.4, -88], 39, 39, 16, [8.8, 8.1]),
    // S10a Milo full body in the circle ("ONE!")
    S(c(10), tone + 0.35, [0.85, 3.25, -64.7], [0.72, 3.3, -65.0], [0, 3.7, -68], [0, 3.72, -68], 42, 41, 10, [3.2, 3.0]),
    // S10b burst: Milo grinning
    S(tone + 0.35, tone + 0.65, [0.15, 3.99, -66.15], [0.1, 3.97, -66.35], [0, 3.9, -68], [0, 3.88, -68], 36, 35.5, 18, [1.88, 1.7]),
    // S10c burst: low shot of the stone cracking under his boots
    S(tone + 0.65, mid(10, 0.62), [1.0, 3.0, -65.0], [0.8, 2.97, -65.3], [0, 2.85, -67.4], [0, 2.8, -67.35], 43, 42, 12, [2.95, 2.8]),
    // S10d reaction: Milo and the giant behind ("under Milo's boots.")
    S(mid(10, 0.62), end(10), [0.55, 3.45, -62.5], [0.5, 3.58, -63.0], [0.25, 4.6, -75], [0.25, 4.65, -75], 45, 43, 10, [5.6, 5.0]),
    // S11 Milo walks out toward camera, giant behind
    S(c(11), end(11), [0.85, 3.4, -61.6], [0.78, 3.42, -61.9], [0.32, 4.0, -66.3], [0.38, 4.1, -66.2], 43, 42, 12, [5.5, 4.4]),
    // S12 pullback: crater booms, giant recoils (shake from camAt on T.booms)
    S(c(12), DURATION, [1.15, 3.85, -58.9], [1.75, 4.55, -56.2], [0.45, 4.9, -72], [0.6, 5.4, -74.5], 44, 46, 10, [5, 8]),
  ];
  const out: Key[] = [];
  for (const g of segs) {
    const v = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
    const mk = (t: number, u: number, cut: boolean): Key => ({
      t, p: v(g.p[0], g.p[1], u), l: v(g.l[0], g.l[1], u), f: lerp(g.f[0], g.f[1], u), ap: g.ap,
      fd: g.fd ? lerp(g.fd[0], g.fd[1], u) : undefined, cut,
    });
    out.push(mk(g.a, 0, true), mk(g.b, 1, false));
  }
  return out;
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
  const shake = (a: number, amp: number) => { const d = t - a; return d < 0 || d > 0.7 ? 0 : amp * Math.exp(-d * 8) * Math.sin(d * 58); };
  return { p, l, f: gg((k) => k.f), r: gg((k) => k.r ?? 0) + shake(T.stamp, 0.055) + shake(T.booms, 0.05), ap: gg((k) => k.ap ?? 10), fd: gg((k) => k.fd ?? dist), near: ks[0].near ?? 0.05 };
};
