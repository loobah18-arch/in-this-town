// Who stands where, with which face, at time t. Same acting rules as the
// Drive kit: one strong face per phrase, changed on its word and held; the
// giant is the keeper's body plan at giant scale, Milo the hero at small scale.
import { CharSpec, FEET, PX } from './draw';
import { HERO, GIANT } from './chars';
import { T, V3, shotNo, clamp, lerp, prog, cutOf, at } from './cues';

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
const act = (t: number, at_: number, wind = 0.3, hit = 0.14) => t < at_ - wind ? 0 : t < at_ ? -0.18 * ease((t - (at_ - wind)) / wind) : -0.18 + 1.18 * (1 - (1 - clamp((t - at_) / hit)) ** 3);

export const handWorld = (a: Actor, cam: V3, side: 'L' | 'R', fwd = 0.03): V3 => {
  const sp = a.spec as unknown as { armL: number; armR: number; bodyY?: number };
  const [hx, hy] = side === 'L' ? [90 + Math.sin(-sp.armL) * 80, 220 + Math.cos(-sp.armL) * 80 + (sp.bodyY ?? 0)] : [166 + Math.sin(sp.armR) * 80, 220 + Math.cos(sp.armR) * 80 + (sp.bodyY ?? 0)];
  const yaw = Math.atan2(cam[0] - a.pos[0], cam[2] - a.pos[2]); const s = a.s ?? 1;
  const right = ((hx - 128) / PX) * s, up = ((FEET - hy) / PX) * s;
  return [a.pos[0] + Math.cos(yaw) * right + Math.sin(yaw) * fwd, a.pos[1] + up, a.pos[2] - Math.sin(yaw) * right + Math.cos(yaw) * fwd];
};

const walk = (ph: number): F => ({
  legL: 0.38 * Math.sin(ph), legR: -0.38 * Math.sin(ph),
  armL: 0.35 + 0.3 * Math.sin(ph), armR: 0.35 - 0.3 * Math.sin(ph), bendL: 22, bendR: 22,
});

const HERO_POS = at(0, -68);
const GIANT_POS = at(2, -88);

export function castAt(t: number, _cam: V3): Actor[] {
  const n = shotNo(t);
  const out: Actor[] = [];
  const id = (s: string) => s + n;
  const u = prog(t, cutOf(n), cutOf(n + 1));
  const giant = (spec: CharSpec) => ({ id: id('giant'), pos: GIANT_POS, facing: 1 as const, s: 5.2, spec });
  switch (n) {
    case 1: { // the rule: Milo in the circle, Giant looming behind (title card)
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: -0.4 }], [T.circle, 'intent', { look: -0.55, headRot: 0.14 }]]), life(t, 0.3)) });
      out.push(giant(mix(GIANT, beats(t, [[0, 'smug', { look: -0.3 }]]), { armL: 0.35, armR: 0.35 }, life(t, 1.4, 0.6))));
      break;
    }
    case 2: { // push-in on Milo as the rule lands
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: -0.5 }]]), life(t, 0.3)) });
      out.push(giant(mix(GIANT, beats(t, [[0, 'smug', { look: -0.4 }]]), { armL: 0.35, armR: 0.35 }, life(t, 1.4, 0.6))));
      break;
    }
    case 3: { // top-down: ten heartbeats in the glowing circle
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'deadpan', { look: 0 }], [T.storm, 'intent', { look: -0.4 }]]), life(t, 0.3)) });
      break;
    }
    case 4: { // Milo front close, storm coming in
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: 0.3 }]]), { armL: 0.3, armR: 0.3 }, life(t, 0.3)) });
      break;
    }
    case 5: { // the Giant raises his fist to stamp
      const raise = act(t, T.storm + 6, 0.5, 0.25);
      out.push(giant(mix(GIANT, beats(t, [[0, 'intent', { look: -0.4, brow: 0.6 }]]),
        { armR: lerp(0.35, 2.5, raise), bendR: lerp(30, 18, raise), lean: 0.08 * raise }, life(t, 1.4, 0.6))));
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: -0.5 }]]), life(t, 0.3)) });
      break;
    }
    case 6: { // impact: fist down, Milo braces as the rock splits
      const hit = act(t, cutOf(6) + 0.15, 0.08, 0.3);
      out.push(giant(mix(GIANT, beats(t, [[0, 'intent', { look: -0.5, brow: 0.6 }]]),
        { armR: lerp(2.5, 0.9, hit), bendR: 15, lean: 0.12 * hit }, life(t, 1.4, 0.6))));
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'puzzled', { look: -0.5, headRot: 0.25 }]]),
        { armL: lerp(0.3, 1.2, hit), armR: lerp(0.3, 1.2, hit), bodyY: -8 * hit }, life(t, 0.3)) });
      break;
    }
    case 7: { // the Giant looms down (medium)
      out.push(giant(mix(GIANT, beats(t, [[0, 'intent', { look: -0.5 }]]),
        { lean: 0.18, armL: 0.55, armR: 0.55 }, life(t, 1.4, 0.6))));
      break;
    }
    case 8: { // his face, close: baffled on "standing"
      out.push(giant(mix(GIANT,
        beats(t, [[0, 'intent', { look: -0.5 }], [T.standing, 'puzzled', { look: -0.6, headRot: 0.24 }]]),
        { lean: 0.24, armL: 0.6, armR: 0.6 }, life(t, 1.4, 0.6))));
      break;
    }
    case 9: { // the count begins: Milo steady
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: -0.4 }]]), { armL: 0.35, armR: 0.35 }, life(t, 0.3)) });
      out.push(giant(mix(GIANT, beats(t, [[0, 'puzzled', { look: -0.5 }]]), { lean: 0.15, armL: 0.5, armR: 0.5 }, life(t, 1.4, 0.6))));
      break;
    }
    case 10: { // 'One!' — fist up, stone splits under his feet
      const pump = act(t, T.one, 0.3, 0.16);
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: -0.4 }], [T.one, 'grin', { look: -0.3 }]]),
        { armR: lerp(0.35, 2.5, pump), bendR: lerp(20, 25, pump), armL: 0.4 }, life(t, 0.3)) });
      break;
    }
    case 11: { // he steps free, walking out of the circle toward camera
      out.push({ id: id('hero'), pos: at(lerp(0, 0.5, u), lerp(-68, -64, u)), facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: 0.2 }], [T.footstep - 2, 'grin', { look: 0.1 }]]),
        u > 0.05 ? walk(t * 7) : { armL: 0.3, armR: 0.3 }, life(t, 0.3)) });
      out.push(giant(mix(GIANT, beats(t, [[0, 'puzzled', { look: -0.5 }]]), { lean: 0.1, armL: 0.6, armR: 0.6 }, life(t, 1.4, 0.6))));
      break;
    }
    case 12: { // pullback: crater booms, Giant recoils
      const boom = act(t, T.footstep - 1.2, 0.15, 0.35);
      out.push({ id: id('hero'), pos: at(0.6, -63.2), facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'grin', { look: 0.1 }]]), { armR: 0.5, armL: 0.5 }, life(t, 0.3)) });
      out.push(giant(mix(GIANT,
        beats(t, [[0, 'puzzled', { look: -0.6, headRot: 0.3 }]]),
        { lean: -0.18 * boom, armL: lerp(0.5, 1.5, boom), armR: lerp(0.5, 1.5, boom) }, life(t, 1.4, 0.6))));
      break;
    }
  }
  return out;
}
