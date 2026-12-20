// Physics self-check for the ballistic rocks (src/cues.ts ballAt), run by tools/check.sh.
// Asserts: airborne after launch, lands displaced, settles and stays put. Pure math, no render.
import { ballAt, groundY, T, Ball } from '../src/cues.ts';

const assert = (c: boolean, m: string) => { if (!c) { console.error('FAIL', m); process.exit(1); } };

const rock: Ball = { x: 3, z: -66, s: 0.7, ry: 1, spin: 5, flights: [{ t0: T.rocks, vx: 2.2, vy: 6.5, vz: 1.4 }] };
const p0 = ballAt(rock, T.rocks - 0.1).p, pMid = ballAt(rock, T.rocks + 0.35).p;
const pLand = ballAt(rock, T.rocks + 2.2).p, pLater = ballAt(rock, T.rocks + 6).p;
assert(pMid[1] > p0[1] + 1.2, 'rock should be airborne at +0.35s');
assert(Math.abs(pLand[1] - (groundY(pLand[0], pLand[2]) + rock.s * 0.32)) < 0.05, 'rock lands at rest height');
assert(Math.hypot(pLand[0] - 3, pLand[2] + 66) > 2, 'rock lands displaced from launch');
assert(pLater[0] === pLand[0] && pLater[2] === pLand[2], 'rock stays settled where it landed');

const deb: Ball = { x: -3.5, z: -81, y0: groundY(-3.5, -81) + 5, s: 0.5, ry: 0, spin: 6, flights: [{ t0: T.split + 0.1, vx: -1.6, vy: 1.2, vz: 2.2 }] };
const dLand = ballAt(deb, T.split + 3).p;
assert(dLand[2] > -81, 'cliff debris falls toward the camera side');
assert(Math.abs(dLand[1] - (groundY(dLand[0], dLand[2]) + 0.16)) < 0.06, 'debris settles on the ground');
console.log('check_ballistic OK');
