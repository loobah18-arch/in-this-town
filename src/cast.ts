// Who stands where, with which face, at time t. Same acting rules as the
// engine from video #3: one strong face per phrase, changed on its word.
// Non-graphic staging: the punch is a recoil, the shots are flashes and
// people staggering/falling back — nobody is shown hurt up close.
import { CharSpec, FEET, PX } from './draw';
import { OFFICER, SUSPECT, COP, MAN, LADY } from './chars';
import { T, V3, shotNo, clamp, lerp, prog, cutOf, OFFICER_HOME, MAN_HOME } from './cues';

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

const walk = (ph: number): F => ({
  legL: 0.38 * Math.sin(ph), legR: -0.38 * Math.sin(ph),
  armL: 0.35 + 0.3 * Math.sin(ph), armR: 0.35 - 0.3 * Math.sin(ph), bendL: 22, bendR: 22,
});
const AIM: F = { armR: 1.45, bendR: 8, armL: 0.45, bendL: 35, propR: 'pistol' };

export function castAt(t: number, _cam: V3): Actor[] {
  const n = shotNo(t);
  const out: Actor[] = [];
  const id = (s: string) => s + n;
  const u = prog(t, cutOf(n), cutOf(n + 1));
  switch (n) {
    case 1: { // the stop: officer steps from his SUV toward the sidewalk group
      out.push({ id: id('off'), pos: [lerp(-5.2, -3.4, u), 0, -2.8], facing: 1, spec: mix(OFFICER,
        beats(t, [[0, 'intent', { look: 0.3 }]]), walk(t * 5.5), life(t, 0.3)) });
      out.push({ id: id('man'), pos: [2.6, 0, -6.4], facing: -1, spec: mix(SUSPECT,
        beats(t, [[0, 'deadpan', { look: -0.4 }]]), life(t, 1.1)) });
      out.push({ id: id('grp'), pos: [4.1, 0, -6.8], facing: -1, spec: mix(MAN,
        beats(t, [[0, 'intent', { look: -0.3 }]]), life(t, 1.9)) });
      break;
    }
    case 2: { // talking across the sidewalk
      out.push({ id: id('off'), pos: OFFICER_HOME, facing: 1, spec: mix(OFFICER,
        beats(t, [[0, 'intent', { look: 0.5 }]]),
        { armR: lerp(0.3, 0.9, prog(t, cutOf(2), cutOf(2) + 1.2)), bendR: 30, armL: 0.3 }, life(t, 0.3)) });
      out.push({ id: id('man'), pos: MAN_HOME, facing: -1, spec: mix(SUSPECT,
        beats(t, [[0, 'deadpan', { look: -0.5 }]]), { armL: 0.5, bendL: 40 }, life(t, 1.1)) });
      out.push({ id: id('grp'), pos: [2.4, 0, -6.2], facing: -1, spec: mix(LADY,
        beats(t, [[0, 'bored', { look: -0.3 }]]), life(t, 1.9)) });
      break;
    }
    case 3: { // the man steps in, jabbing a finger; voices rise
      const jab = act(t, T.punch - 2.2, 0.35, 0.18);
      out.push({ id: id('off'), pos: OFFICER_HOME, facing: 1, spec: mix(OFFICER,
        beats(t, [[0, 'intent', { look: 0.5 }], [T.punch - 2.2, 'puzzled', { look: 0.3 }]]),
        { armL: 0.7, bendL: 50, armR: 0.4 }, life(t, 0.3)) });
      out.push({ id: id('man'), pos: [lerp(MAN_HOME[0], -0.6, u), 0, MAN_HOME[2]], facing: -1, spec: mix(SUSPECT,
        beats(t, [[0, 'intent', { look: 0.55, brow: 0.6 }]]),
        { armL: lerp(0.5, 1.5, jab), bendL: lerp(40, 8, jab), armR: 0.35, lean: -0.12 * jab }, life(t, 1.1)) });
      break;
    }
    case 4: { // THE PUNCH: man's arm drives out on "punches", officer recoils
      const hit = act(t, T.punch, 0.22, 0.1);
      const recoil = act(t, T.punch + 0.12, 0.08, 0.3);
      out.push({ id: id('off'), pos: [OFFICER_HOME[0] - 0.35 * recoil, 0, OFFICER_HOME[2]], facing: 1, spec: mix(OFFICER,
        beats(t, [[0, 'puzzled', { look: 0.3 }], [T.punch + 0.12, 'puzzled', { look: 0.6, headRot: 0.35, headDY: -4 }]]),
        { lean: -0.38 * recoil, armL: 1.1 * recoil + 0.3, armR: 0.5 * recoil + 0.3, bendL: 40, bendR: 40, headDX: 8 * recoil }, life(t, 0.3)) });
      out.push({ id: id('man'), pos: [-0.6, 0, MAN_HOME[2]], facing: -1, spec: mix(SUSPECT,
        beats(t, [[0, 'smug', { look: 0.55 }], [T.punch + 0.12, 'intent', { look: 0.4 }]]),
        { armL: lerp(1.5, 1.55, hit), bendL: lerp(8, 12, hit), armR: 0.35, lean: -0.2 * hit }, life(t, 1.1)) });
      break;
    }
    case 5: { // the officer draws and fires; the man staggers down
      const draw = act(t, T.fires - 0.7, 0.3, 0.2);
      const fall = act(t, T.fires + 0.5, 0.1, 0.45);
      out.push({ id: id('off'), pos: [OFFICER_HOME[0] - 0.3, 0, OFFICER_HOME[2]], facing: 1, spec: mix(OFFICER,
        beats(t, [[0, 'intent', { look: 0.6, brow: 0.7 }]]),
        { armR: lerp(0.35, AIM.armR as number, draw), bendR: lerp(30, 8, draw), armL: 0.45, propR: draw > 0.4 ? 'pistol' : 'none' }, life(t, 0.3, 0.4)) });
      out.push({ id: id('man'), pos: [-0.2 + 0.5 * fall, 0, MAN_HOME[2]], facing: -1, spec: mix(SUSPECT,
        beats(t, [[0, 'puzzled', { look: 0.5 }], [T.fires + 0.5, 'puzzled', { look: 0.8, headRot: 0.4 }]]),
        { lean: 0.45 * fall, armL: 1.6 * fall + 0.4, armR: 1.2 * fall + 0.3, bendL: 25, bendR: 25, bodyY: -26 * fall }, life(t, 1.1, 0.4)) });
      break;
    }
    case 6: { // a second man reels; the group scatters
      out.push({ id: id('grp2'), pos: [3.4 - 1.8 * u, 0, -5.4], facing: -1, spec: mix(MAN,
        beats(t, [[0, 'puzzled', { look: 0.4, headRot: 0.3 }]]),
        { lean: 0.3, armR: 1.3, bendR: 55, armL: 0.5, bodyY: -14 }, life(t, 1.9)) });
      out.push({ id: id('lady'), pos: [lerp(4.6, 7.2, u), 0, -6.4], facing: -1, spec: mix(LADY,
        beats(t, [[0, 'puzzled', { look: -0.5 }]]), walk(t * 8), life(t, 1.4)) });
      out.push({ id: id('off'), pos: [OFFICER_HOME[0] - 0.2, 0, OFFICER_HOME[2]], facing: 1, spec: mix(OFFICER,
        beats(t, [[0, 'intent', { look: 0.6 }]]), AIM, life(t, 0.3, 0.4)) });
      break;
    }
    case 7: { // the short drive: officer by his SUV fires again toward the group
      const aim2 = act(t, T.again - 0.4, 0.3, 0.18);
      out.push({ id: id('off'), pos: [-4.6, 0, -1.2], facing: 1, spec: mix(OFFICER,
        beats(t, [[0, 'intent', { look: 0.6, brow: 0.7 }]]),
        { armR: lerp(0.4, AIM.armR as number, aim2), bendR: lerp(25, 8, aim2), armL: 0.45, propR: aim2 > 0.4 ? 'pistol' : 'none' }, life(t, 0.3, 0.4)) });
      break;
    }
    case 8: { // responding officers rush in; the officer's hands go up
      const up = act(t, cutOf(8) + 1.4, 0.3, 0.25);
      out.push({ id: id('cop1'), pos: [lerp(6.5, 2.2, u), 0, -3.4], facing: -1, spec: mix(COP,
        beats(t, [[0, 'intent', { look: 0.5 }]]), walk(t * 7.5), life(t, 0.5)) });
      out.push({ id: id('cop2'), pos: [lerp(7.6, 3.4, u), 0, -5.2], facing: -1, spec: mix(COP,
        beats(t, [[0, 'intent', { look: 0.4 }]]), walk(t * 7.2 + 1), life(t, 1.6)) });
      out.push({ id: id('off'), pos: [-1.2, 0, -3.2], facing: 1, spec: mix(OFFICER,
        beats(t, [[0, 'intent', { look: 0.2 }], [cutOf(8) + 1.4, 'puzzled', { look: 0 }]]),
        { armR: lerp(0.4, 2.6, up), armL: lerp(0.4, 2.6, up), bendR: lerp(20, 15, up), bendL: lerp(20, 15, up), propR: 'none' }, life(t, 0.3)) });
      break;
    }
    case 9: { // custody: the man walked out between two officers
      out.push({ id: id('man'), pos: [lerp(1.5, -3.5, u), 0, -4.4], facing: -1, spec: mix(SUSPECT,
        beats(t, [[0, 'deadpan', { look: 0.2 }]]), walk(t * 5.6), life(t, 1.1)) });
      out.push({ id: id('cop1'), pos: [lerp(2.4, -2.6, u), 0, -4.0], facing: -1, spec: mix(COP,
        beats(t, [[0, 'intent', { look: 0.3 }]]), walk(t * 5.6), life(t, 0.5)) });
      out.push({ id: id('cop2'), pos: [lerp(0.6, -4.4, u), 0, -4.9], facing: -1, spec: mix(COP,
        beats(t, [[0, 'intent', { look: 0.3 }]]), walk(t * 5.6 + 0.8), life(t, 1.6)) });
      break;
    }
    case 10: { // the replay tableau: punch frozen under the lamp
      out.push({ id: id('man'), pos: [-0.6, 0, MAN_HOME[2]], facing: -1, spec: mix(SUSPECT,
        beats(t, [[0, 'smug', { look: 0.55 }]]),
        { armL: 1.55, bendL: 10, armR: 0.35, lean: -0.2 }, life(t, 1.1, 0.3)) });
      out.push({ id: id('off'), pos: [OFFICER_HOME[0] - 0.35, 0, OFFICER_HOME[2]], facing: 1, spec: mix(OFFICER,
        beats(t, [[0, 'puzzled', { look: 0.6, headRot: 0.35 }]]),
        { lean: -0.38, armL: 1.4, armR: 0.8, bendL: 40, bendR: 40, headDX: 8 }, life(t, 0.3, 0.3)) });
      break;
    }
    case 11: { // alone under the lamp, head down, on administrative duties
      out.push({ id: id('off'), pos: [-2, 0, -3], facing: 1, spec: mix(OFFICER,
        beats(t, [[0, 'bored', { look: 0.5, headRot: 0.18 }], [T.question, 'intent', { look: 0.6, headRot: -0.05 }]]),
        { armL: 0.3, armR: 0.3 }, life(t, 0.3)) });
      break;
    }
  }
  return out;
}
