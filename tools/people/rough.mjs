// Writes src/render/people/rough.ts: where the joints of a plain grown person
// are, for a figure that has to walk and be spoken to before the files with
// the real bodies have arrived. Run after a change of the body's joints:
//   node tools/people/rough.mjs
import { writeFileSync } from 'node:fs';
import { sculpt } from '../../src/render/people/model.ts';

const look = { h: 1.7, build: .45, skin: 0xb98463, hair: 0x3a2a20, style: 'short', top: 'jumper', topC: 0x556677, legs: 'trousers', legsC: 0x333333, feet: 'shoes', feetC: 0x333333 };
const m = sculpt({ look, age: 32, seed: 7, pron: 'she' }), n = (x, k = 4) => Number(x.toFixed(k)), list = (a, k) => '[' + Array.from(a, x => n(x, k)).join(', ') + ']', of = (o, k) => JSON.stringify(Object.fromEntries(Object.entries(o).map(([a, b]) => [a, Array.isArray(b) ? b.map(x => n(x, k)) : typeof b === 'number' ? n(b, k) : b])));
writeFileSync(new URL('../../src/render/people/rough.ts', import.meta.url), `// Made by tools/people/rough.mjs. Somebody of about the right size with no
// body yet: the joints of a plain grown person 1.70 m tall, so that a figure
// can stand, walk and be looked in the eye while its real shape is on the way.
import { grown, type Body, type Face } from './measure.ts';
import type { HandShape } from './plan.ts';
import { Pile } from './pile.ts';
import type { Sculpted, SculptOptions } from './model.ts';
import { whoIs } from './who.ts';

const JOINTS = ${list(m.joints)};
const FRAMES = [${list(m.frames.L)}, ${list(m.frames.R)}];
const BODY: Body = ${of(m.body, 2)};
const FACE: Face = ${of(m.face, 2)};
const HAND: HandShape = ${of(m.hand, 3)};
const TALL = ${n(m.height)}, EYE = ${list(m.eye)}, BALLS = ${list(m.balls)};

export function rough(o: SculptOptions): Sculpted {
  const h = o.look.h * grown(o.age), k = h / 1.7, mm = Object.fromEntries(Object.entries(BODY).map(([n, v]) => [n, n === 'S' || n === 'b' || n === 'r' || n === 'fem' ? v : Array.isArray(v) ? v.map(x => x * k) : v * k])) as unknown as Body;
  return { lump: new Pile().fire(0), joints: Float32Array.from(JOINTS, x => x * k), body: { ...mm, age: o.age, kid: Math.max(0, Math.min(1, (11 - o.age) / 8)), old: Math.max(0, Math.min(1, (o.age - 48) / 34)), b: o.look.build }, who: whoIs(o.look, o.age, o.seed, o.pron, o.temper), face: FACE, hand: { ...HAND, L: HAND.L * k }, worn: [], hair: { scalp: null, beard: null, brow: '' }, height: TALL * k, eye: [0, EYE[1] * k, EYE[2] * k], frames: { L: Float32Array.from(FRAMES[0]), R: Float32Array.from(FRAMES[1]) }, balls: Float32Array.from(BALLS, x => x * k), big: 1, lids: [.4, -.3, .4, -.3], iris: .5, years: o.age, triangles: [0, 0, 0, 0, 0] };
}
`);
