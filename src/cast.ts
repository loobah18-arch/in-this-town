// Who stands where, with which face, at time t. (Same acting rules as
// video #3: one strong face per phrase, changed on its word and held.)
import { CharSpec, FEET, PX } from './draw';
import { BAKER, MAN, LADY, KID } from './chars';
import { T, V3, shotNo, clamp, lerp, prog, cutOf, BAKERY } from './cues';

export type Actor = { id: string; spec: CharSpec; pos: V3; facing: 1 | -1; roll?: number; s?: number; noShadow?: boolean; lie?: boolean; air?: boolean; ground?: boolean; pivot?: number; deck?: 'boat' | 'gallery' };

type F = Partial<CharSpec>;
const MOOD: Record<string, F> = {
  deadpan: { eyes: 'half', mouth: 'line', brow: 0.05, headRot: 0.12, headDY: 2, look: 0 },
  intent: { eyes: 'half', mouth: 'line', brow: 0.5, headRot: 0.05, headDY: 3, look: 0.6 },
  puzzled: { eyes: 'dot', mouth: 'squiggle', brow: -0.45, headRot: 0.2, headDY: 4, look: 0 },
  grin: { eyes: 'arc', mouth: 'grin', brow: -0.3, headRot: -0.14, headDY: -3, look: 0 },
  smug: { eyes: 'half', mouth: 'smirk', brow: 0.25, headRot: -0.16, headDY: -2, look: 0.45 },
  bored: { eyes: 'line', mouth: 'line', brow: -0.1, headRot: 0.16, headDY: 3, look: 0 },
};
const face = (m: string, extra: F = {}): F => ({ ...MOOD[m], ...extra });
const life = (t: number, ph: number, k = 1): F => ({ __life: true, headDY: k * 1.0 * Math.sin(t * 2.1 + ph) } as F);
const mix = (base: CharSpec, ...fs: F[]): CharSpec => {
  const out = { ...base } as Record<string, unknown>;
  const adds: F[] = [];
  for (const f of fs) { if ((f as Record<string, unknown>).__life) { adds.push(f); continue; } for (const [k, v] of Object.entries(f)) out[k] = v; }
  for (const f of adds) for (const [k, v] of Object.entries(f)) if (k !== '__life') out[k] = ((out[k] as number | undefined) ?? 0) + (v as number);
  return out as CharSpec;
};
const beats = (t: number, list: [number, string, F?][]): F => { let cur: F = {}; for (const [a, m, x] of list) if (t >= a) cur = face(m, x ?? {}); return cur; };
const ease = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };
const act = (t: number, at: number, wind = 0.3, hit = 0.14) => t < at - wind ? 0 : t < at ? -0.18 * ease((t - (at - wind)) / wind) : -0.18 + 1.18 * (1 - (1 - clamp((t - at) / hit)) ** 3);

export const handWorld = (a: Actor, cam: V3, side: 'L' | 'R', fwd = 0.03): V3 => {
  const sp = a.spec as unknown as { armL: number; armR: number; bodyY?: number };
  const [hx, hy] = side === 'L' ? [90 + Math.sin(-sp.armL) * 80, 220 + Math.cos(-sp.armL) * 80 + (sp.bodyY ?? 0)] : [166 + Math.sin(sp.armR) * 80, 220 + Math.cos(sp.armR) * 80 + (sp.bodyY ?? 0)];
  const yaw = Math.atan2(cam[0] - a.pos[0], cam[2] - a.pos[2]); const s = a.s ?? 1;
  const right = ((hx - 128) / PX) * s, up = ((FEET - hy) / PX) * s;
  return [a.pos[0] + Math.cos(yaw) * right + Math.sin(yaw) * fwd, a.pos[1] + up, a.pos[2] - Math.sin(yaw) * right + Math.cos(yaw) * fwd];
};

// walking legs/arms from a stride phase
const walk = (ph: number): F => ({
  legL: 0.38 * Math.sin(ph), legR: -0.38 * Math.sin(ph),
  armL: 0.35 + 0.3 * Math.sin(ph), armR: 0.35 - 0.3 * Math.sin(ph), bendL: 22, bendR: 22,
});
const wave = (t: number, at: number): F => {
  const sc = act(t, at, 0.3, 0.16);
  return { armR: lerp(0.3, 2.65, sc), bendR: lerp(20, 80, sc), armL: 0.3 };
};

export function castAt(t: number, _cam: V3): Actor[] {
  const n = shotNo(t);
  const out: Actor[] = [];
  const id = (s: string) => s + n;
  const shotU = prog(t, cutOf(n), cutOf(n + 1));
  switch (n) {
    case 1: { // dawn wide: the baker opens up, a neighbour crosses far down the street
      out.push({ id: id('baker'), pos: BAKERY, facing: 1, spec: mix(BAKER,
        beats(t, [[0, 'intent', { look: -0.4 }], [T.bakery, 'grin', { look: -0.2 }]]),
        { armR: lerp(0.3, 0.85, prog(t, 1.2, 2.6)), bendR: 35, armL: 0.3 }, life(t, 0.3)) });
      out.push({ id: id('lady'), pos: [lerp(9, 2, shotU), 0, -8.6], facing: -1, spec: mix(LADY,
        beats(t, [[0, 'intent', { look: 0.3 }]]), walk(t * 5.2), life(t, 1.0)) });
      break;
    }
    case 2: { // close: "The baker waves as the first neighbours hurry past."
      out.push({ id: id('baker'), pos: [-0.4, 0, -6], facing: 1, spec: mix(BAKER,
        beats(t, [[0, 'deadpan', { look: -0.5, brow: 0.2 }], [T.waves, 'grin', { look: -0.3 }]]),
        wave(t, T.waves + 0.35), life(t, 0.3)) });
      break;
    }
    case 3: { // noon bustle: man and lady cross, kid skips ahead
      out.push({ id: id('man'), pos: [lerp(-7.5, 7.5, shotU), 0, -4.2], facing: 1, spec: mix(MAN,
        beats(t, [[0, 'intent', { look: 0.4 }]]), walk(t * 6.4), life(t, 0.7)) });
      out.push({ id: id('lady'), pos: [lerp(8, -6, shotU), 0, -6.4], facing: -1, spec: mix(LADY,
        beats(t, [[0, 'deadpan', { look: -0.3 }]]), walk(t * 6.0 + 1.5), life(t, 1.3)) });
      out.push({ id: id('kid'), pos: [lerp(-4, 10, shotU), 0, -3.2], facing: 1, s: 0.62, spec: mix(KID,
        beats(t, [[0, 'grin', { look: 0.2 }]]), walk(t * 8.6), life(t, 2.0)) });
      break;
    }
    case 4: { // empty evening street (the "identical" beat): nobody
      break;
    }
    case 5: { // the folk gather under the lit windows
      out.push({ id: id('man'), pos: [-1.6, 0, -5], facing: 1, spec: mix(MAN,
        beats(t, [[0, 'intent', { look: -0.5 }], [T.light, 'grin', { look: -0.5 }]]), life(t, 0.7)) });
      out.push({ id: id('lady'), pos: [0.7, 0, -6], facing: 1, spec: mix(LADY,
        beats(t, [[0, 'deadpan', { look: -0.5 }], [T.light, 'smug', { look: -0.4 }]]), life(t, 1.4)) });
      out.push({ id: id('kid'), pos: [2.4, 0, -4.6], facing: 1, s: 0.62, spec: mix(KID,
        beats(t, [[0, 'grin', { look: -0.55 }]]), { armR: 2.2, bendR: 30, armL: 0.3 }, life(t, 2.0)) });
      break;
    }
    case 6: { // lamp-light wave goodbye; a grin lands on "knows"
      const w1 = wave(t, T.knows);
      out.push({ id: id('baker'), pos: [-2.1, 0, -6], facing: 1, spec: mix(BAKER,
        beats(t, [[0, 'intent', { look: -0.3 }], [T.knows, 'grin', { look: -0.2 }]]),
        { ...w1, armR: w1.armR ? w1.armR + 0.25 * Math.sin(t * 6) * clamp((t - T.knows) * 2) : 0.3 }, life(t, 0.3)) });
      out.push({ id: id('man'), pos: [0.4, 0, -5.2], facing: 1, spec: mix(MAN,
        beats(t, [[0, 'intent', { look: -0.4 }], [T.exactly, 'grin', { look: -0.2 }]]),
        { armR: lerp(0.3, 2.5, act(t, T.exactly + 0.3, 0.3, 0.16)), bendR: 70, armL: 0.3 }, life(t, 0.9)) });
      out.push({ id: id('kid'), pos: [2.5, 0, -5.6], facing: 1, s: 0.62, spec: mix(KID,
        beats(t, [[0, 'grin', { look: -0.3 }]]), { armR: 2.5 + 0.3 * Math.sin(t * 7), bendR: 40, armL: 0.35 }, life(t, 1.8)) });
      break;
    }
  }
  return out;
}
