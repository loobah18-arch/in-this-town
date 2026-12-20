// Who stands where, with which face, at time t. Same acting rules as the
// Drive kit: one strong face per phrase, changed on its word and held; the
// giant is the keeper's body plan at giant scale, Milo the hero at small scale.
import { CharSpec, FEET, PX } from './draw';
import { HERO, GIANT } from './chars';
import { T, V3, shotNo, clamp, lerp, prog, cutOf, at, smooth } from './cues';

export type Actor = { id: string; spec: CharSpec; pos: V3; facing: 1 | -1; roll?: number; s?: number; noShadow?: boolean; lie?: boolean; air?: boolean; ground?: boolean; pivot?: number; deck?: 'boat' | 'gallery' };

type F = Partial<CharSpec>;
const MOOD: Record<string, F> = {
  deadpan: { eyes: 'half', mouth: 'line', brow: 0.05, headRot: 0.12, headDY: 2, look: 0 },
  intent: { eyes: 'half', mouth: 'line', brow: 0.5, headRot: 0.05, headDY: 3, look: 0.6 },
  puzzled: { eyes: 'dot', mouth: 'squiggle', brow: -0.45, headRot: 0.2, headDY: 4, look: 0 },
  grin: { eyes: 'arc', mouth: 'grin', brow: -0.3, headRot: -0.14, headDY: -3, look: 0 },
  smug: { eyes: 'half', mouth: 'smirk', brow: 0.25, headRot: -0.16, headDY: -2, look: 0.45 },
  bored: { eyes: 'line', mouth: 'line', brow: -0.1, headRot: 0.16, headDY: 3, look: 0 },
  shock: { eyes: 'ring', mouth: 'o', brow: -0.15, headRot: 0.08, headDY: -4, look: 0 },
  scared: { eyes: 'ring', mouth: 'open', brow: -0.55, headRot: 0.12, headDY: -6, look: 0 },
  angry: { eyes: 'half', mouth: 'line', brow: 0.85, headRot: 0.04, headDY: 2, look: 0 },
  speak: { eyes: 'half', mouth: 'open', brow: -0.25, headRot: 0.08, headDY: 0, look: 0 },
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
        beats(t, [[0, 'intent', { look: -0.45 }], [T.circle, 'deadpan', { look: 0.15, headRot: 0.08 }]]), life(t, 0.3)) });
      out.push(giant(mix(GIANT, beats(t, [[0, 'smug', { look: -0.3 }]]), { armL: 0.35, armR: 0.35 }, life(t, 1.4, 0.6))));
      break;
    }
    case 2: { // medium-close: the rule lands, Milo glances down at the ring
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: -0.45 }], [T.glow, 'deadpan', { look: 0.2, headRot: 0.1 }]]), life(t, 0.3)) });
      out.push(giant(mix(GIANT, beats(t, [[0, 'smug', { look: -0.4 }]]), { armL: 0.35, armR: 0.35 }, life(t, 1.4, 0.6))));
      break;
    }
    case 3: { // Milo face close-up: stern warning lands
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: -0.15, brow: 0.62 }]]), life(t, 0.3)) });
      out.push(giant(mix(GIANT, beats(t, [[0, 'smug', { look: -0.5 }]]), { armL: 0.35, armR: 0.35 }, life(t, 1.4, 0.6))));
      break;
    }
    case 4: { // low angle: boots and the glowing ring
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'deadpan', { look: -0.15 }]]), { armL: 0.3, armR: 0.3 }, life(t, 0.3)) });
      out.push(giant(mix(GIANT, beats(t, [[0, 'smug', { look: -0.4 }]]), { armL: 0.35, armR: 0.35 }, life(t, 1.4, 0.6))));
      break;
    }
    case 5: { // Milo steps into the circle; the Giant raises his foot and STAMPS it down on "stamps." (fist comes down with it)
      const step = prog(t, cutOf(5), cutOf(5) + 1.2);
      const hx = lerp(-1.8, 0, ease(step));
      const slam = smooth(clamp((t - (T.stamp - 0.12)) / 0.18));
      const raise = smooth(prog(t, cutOf(5) + 0.35, T.stamp - 0.14));
      const legR = lerp(lerp(-0.05, -0.85, raise), 0.06, slam); // foot up, then planted hard at the stamp
      const dip = -18 * slam * (1 - 0.55 * smooth(prog(t, T.stamp + 0.08, T.stamp + 0.9))) - 5 * raise * (1 - slam);
      out.push(giant(mix(GIANT,
        beats(t, [[0, 'smug', { look: -0.4 }], [cutOf(5) + 0.3, 'angry', { look: -0.45 }]]),
        { armR: lerp(2.45, 0.45, slam), bendR: lerp(16, 28, slam), armL: 0.45, lean: lerp(0.14, 0.4, slam), legR, bodyY: dip }, life(t, 1.4, 0.6))));
      out.push({ id: id('hero'), pos: at(hx, -68), facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: 0.2 }], [T.stamp - 0.15, 'scared', { look: -0.3, headRot: 0.15 }]]),
        step < 1 ? walk(t * 8) : (t > T.stamp - 0.15 ? { armL: 1.5, armR: 1.5, bodyY: -10, sq: -0.04 } : { armL: 0.3, armR: 0.3 }), life(t, 0.3)) });
      break;
    }
    case 6: { // aftermath: Milo braces, Giant's fist down
      out.push(giant(mix(GIANT, beats(t, [[0, 'puzzled', { look: -0.4 }]]), { armR: 0.9, bendR: 15, lean: 0.1 }, life(t, 1.4, 0.6))));
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'scared', { look: -0.2, headRot: 0.12 }]]),
        { armL: 1.45, armR: 1.45, bodyY: -8, sq: -0.04 }, life(t, 0.3)) });
      break;
    }
    case 7: { // the Giant looms down, baffled
      out.push(giant(mix(GIANT,
        beats(t, [[0, 'intent', { look: -0.45 }], [T.baffled, 'puzzled', { look: -0.45, mouth: 'o' }]]),
        { lean: 0.26, armL: 0.55, armR: 0.55 }, life(t, 1.4, 0.6))));
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: -0.5 }]]), life(t, 0.3)) });
      break;
    }
    case 8: { // his face, close: baffled and talking
      out.push(giant(mix(GIANT,
        beats(t, [[0, 'puzzled', { look: -0.45, mouth: 'o' }], [T.standing, 'puzzled', { look: -0.35, mouth: 'open', headRot: 0.2 }]]),
        { lean: 0.24, armL: 0.6, armR: 0.6 }, life(t, 1.4, 0.6))));
      break;
    }
    case 9: { // close on Milo, bored; cut to the Giant counting
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'deadpan', { look: 0, brow: -0.1 }], [T.counts, 'bored', { look: 0.15 }]]), life(t, 0.3)) });
      out.push(giant(mix(GIANT, beats(t, [[0, 'speak', { look: -0.4, headRot: 0.06 }]]),
        { lean: 0.16, armL: 0.5, armR: 0.5, headDY: 3 * Math.sin(t * 9) }, life(t, 1.4, 0.6))));
      break;
    }
    case 10: { // 'One!' — the stone cracks under his boots; giant counts behind, then reacts
      const pump = act(t, T.one, 0.25, 0.16);
      out.push(giant(mix(GIANT,
        beats(t, [[0, 'speak', { look: -0.4 }], [T.one, 'shock', { look: -0.45, mouth: 'o', headRot: 0.1 }]]),
        { lean: 0.14, armL: 0.5, armR: lerp(0.5, 1.2, pump) }, life(t, 1.4, 0.6))));
      out.push({ id: id('hero'), pos: HERO_POS, facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: -0.25 }], [T.one - 0.1, 'grin', { look: -0.15 }], [T.one + 0.9, 'deadpan', { look: 0.25 }]]),
        { armR: lerp(0.35, 1.7, pump), bendR: lerp(20, 25, pump), armL: lerp(0.35, 1.0, pump) }, life(t, 0.3)) });
      break;
    }
    case 11: { // he walks out of the circle toward camera
      out.push({ id: id('hero'), pos: at(lerp(0, 0.28, u), lerp(-68, -66.3, u)), facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'intent', { look: 0.2 }], [cutOf(11) + 0.7, 'grin', { look: 0.1 }]]),
        u > 0.03 ? walk(t * 7.5) : { armL: 0.3, armR: 0.3 }, life(t, 0.3)) });
      out.push(giant(mix(GIANT, beats(t, [[0, 'puzzled', { look: -0.45 }]]), { lean: 0.14, armL: 0.6, armR: 0.6 }, life(t, 1.4, 0.6))));
      break;
    }
    case 12: { // pullback: crater booms on "booms", Giant recoils
      const boom = act(t, T.booms, 0.15, 0.35);
      out.push({ id: id('hero'), pos: at(0.6, -63.2), facing: 1, s: 0.85, spec: mix(HERO,
        beats(t, [[0, 'grin', { look: 0.1 }]]), { armR: 0.5, armL: 0.5 }, life(t, 0.3)) });
      out.push(giant(mix(GIANT,
        beats(t, [[0, 'puzzled', { look: -0.5, headRot: 0.1 }], [T.booms, 'shock', { look: -0.5, headRot: 0.26 }]]),
        { lean: -0.18 * boom, armL: lerp(0.5, 1.5, boom), armR: lerp(0.5, 1.4, boom) }, life(t, 1.4, 0.6))));
      break;
    }
  }
  return out;
}
