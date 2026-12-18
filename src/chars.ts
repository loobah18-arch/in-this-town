// The town cast, in the locked look from video #3 (one body plan, costume changes only).
import { CharSpec } from './draw';

const BASE = { eyes: 'half', mouth: 'line', brow: 0, armL: 0.3, armR: 0.3, legL: 0.05, legR: -0.05, bendL: 20, bendR: 20 } as const;

// the baker: white apron over a striped shirt, tall chef's toque
export const BAKER: CharSpec = {
  ...BASE, coat: '#F7F4EC', trousers: '#5A4632', accent: '#A33B2E', outfit: 'apron', hat: 'chef', hatCol: '#FFFFFF',
  headShape: 'squircle', headTilt: 0.04, bodyShape: 'barrel',
};
// a neighbour in a tweed jacket and fedora
export const MAN: CharSpec = {
  ...BASE, coat: '#7A5C3F', trousers: '#3E3A34', accent: '#8C2F39', outfit: 'tweed', hat: 'fedora', hatCol: '#6B4A2F',
  headShape: 'egg', headTilt: -0.03, bodyShape: 'bean', mustache: true, beard: '#4A3826', beardStyle: 'stache',
};
// a neighbour in a wool suit, no hat
export const LADY: CharSpec = {
  ...BASE, coat: '#5F7A8C', trousers: '#4A4A52', accent: '#F2EDE2', outfit: 'lady',
  headShape: 'egg', headTilt: 0.06, bodyShape: 'bean',
};
// a school kid in a red sport coat and cap (scaled down in cast.ts)
export const KID: CharSpec = {
  ...BASE, coat: '#D94F30', trousers: '#33415E', accent: '#F5EFE2', outfit: 'sport', hat: 'cap', hatCol: '#C23B24',
  headShape: 'squircle', headTilt: 0.08, bodyShape: 'bean',
};

// --- police-story cast (branch feature/midwest-style-cartoon) ---
// the off-duty officer in plain clothes: dark sport coat, no hat
export const OFFICER: CharSpec = {
  ...BASE, coat: '#3A4152', trousers: '#2A2D36', accent: '#8C2F39', outfit: 'sport',
  headShape: 'egg', headTilt: -0.03, bodyShape: 'bean',
};
// the man in the white shirt (waiter white jacket reads as a white shirt at night)
export const SUSPECT: CharSpec = {
  ...BASE, coat: '#EDE8DC', trousers: '#B8B2A4', accent: '#33302A', outfit: 'waiter',
  headShape: 'egg', headTilt: 0.06, bodyShape: 'bean',
};
// a uniformed responding officer: navy uniform, peaked cap
export const COP: CharSpec = {
  ...BASE, coat: '#22304E', trousers: '#22304E', accent: '#C9A23A', outfit: 'uniform', hat: 'peaked', hatCol: '#141E33',
  boots: true, headShape: 'egg', headTilt: -0.04, bodyShape: 'bean',
};
