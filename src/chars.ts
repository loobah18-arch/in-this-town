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
