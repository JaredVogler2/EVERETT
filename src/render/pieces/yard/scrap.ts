// The scrap corner. Everything here was somebody's best work once. It goes out
// on Saturdays and Thursdays in the back of Hob Tackett's truck, and a fair
// amount of it has been known to come back.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, coil, disc, hash, mark2, mix, pipe, plate, rod, slab2 } from './bits.ts';
import { yardFills } from './ground.ts';
import { settle } from './light.ts';
import { H, Y, flag, num } from './plan.ts';

const { PI } = Math, RUST: Paint = { c: 0x64473a, m: M.metal, vary: 0.08 };
/** The tail of the truck is where things are put down and talked about. */
export const TRUCK = { x: -270.9, z: 15.0 } as const;

export function scrapBins(o?: Options): Mesh {
  const k = new Kit(777), lit = num(o, 'lit', 1, 0, 1); k.ground(Y, 0.6, 0.6);
  if (flag(o, 'truck', true)) k.at(TRUCK.x, Y, TRUCK.z, -PI / 2, truck); else k.at(TRUCK.x + 0.5, Y, 12.95, -PI / 2, pallet);
  bins(k, flag(o, 'spinner', false)); k.at(-268.55, Y, 14.9, 2.2, barrow);
  // Whoever is standing here can see the rim, and past it, a long way up, the window.
  k.mark('scrap.gus', -267.0, Y, 12.62, -PI / 2).mark('scrap.hand', -270.75, Y, 11.92, 0.45).mark('yard.scrap', -274.35, Y, 10.15, PI).mark('yard.hob', -272.85, Y, 12.6, 1.35);
  return settle(k.build(), { floor: Y, panes: [], base: 1, fills: yardFills(lit), glow: 0.8 });
}

/** Front is +X. It has been four colours and is still mostly one of them. */
function truck(k: Kit) {
  const body: Paint = { c: 0x6f8f8a, m: M.metal, vary: 0.05 }, old: Paint = { c: 0x8f7350, m: M.metal, vary: 0.08 }, dark: Paint = { c: 0x33383a, m: M.metal, vary: 0.05 };
  k.paint(dark); for (const s of [-1, 1]) k.box(5.3, 0.14, 0.09, 0.05, 0.5, s * 0.36, { bottom: true }); for (const x of [-2.2, -0.9, 0.5, 2.2]) k.box(0.09, 0.1, 0.66, x, 0.51, 0);
  // Five wheels. The fifth is on the headboard, and is the good one.
  const wheel = (x: number, y: number, z: number, e: number) => { k.push().move(x, y, z).pitch(e * PI / 2); k.paint({ c: 0x3a3734, m: M.ground, vary: 0.06 }).lathe([[0.22, -0.1], [0.385, -0.07], [0.385, 0.07], [0.23, 0.1]], 12, 0, 0, 0, { caps: false }); k.paint({ ...P.cream, c: 0xc9bd9c, m: M.metal }).lathe([[0.23, 0.1], [0.12, 0.05], [0.001, 0.09]], 12, 0, 0, 0, { caps: false }); k.pop(); };
  for (const s of [-1, 1]) { wheel(1.95, 0.385, s * 0.72, s); wheel(-1.45, 0.385, s * 0.74, s); } k.paint(dark); rod(k, [-1.45, 0.385, -0.7], [-1.45, 0.385, 0.7], 0.05, 6); rod(k, [1.95, 0.385, -0.7], [1.95, 0.385, 0.7], 0.035, 5);
  // Cab and bonnet.
  slab2(k.paint(body), [[0.42, 0.6], [1.62, 0.6], [1.62, 1.38], [1.36, 1.98], [1.2, 2.08], [0.56, 2.08], [0.42, 1.96]], -0.8, 1.6); k.push().turn(PI); plate(k, [[-1.62, 0.6], [-0.42, 0.6], [-0.42, 1.96], [-0.56, 2.08], [-1.2, 2.08], [-1.36, 1.98], [-1.62, 1.38]], 0.8); k.pop();
  slab2(k.paint(old), [[1.6, 0.66], [2.86, 0.66], [2.9, 1.12], [2.76, 1.27], [1.6, 1.37]], -0.5, 1.0); k.push().turn(PI); plate(k, [[-2.86, 0.66], [-1.6, 0.66], [-1.6, 1.37], [-2.76, 1.27], [-2.9, 1.12]], 0.5); k.pop();
  k.paint(dark); for (let i = 0; i < 6; i++) k.box(0.02, 0.38, 0.05, 2.9, 0.7, -0.3 + i * 0.12); k.paint(P.cream).box(0.09, 0.13, 1.7, 3.0, 0.5, 0); for (const s of [-1, 1]) { k.paint(P.steel).push().move(2.84, 1.06, s * 0.64).roll(-PI / 2).lathe([[0.03, -0.16], [0.11, 0.0], [0.115, 0.05]], 9, 0, 0, 0, { caps: false }).pop(); k.paint({ c: 0xb9b49a, m: M.glass, vary: 0 }).push().move(2.88, 1.06, s * 0.64).turn(PI / 2).pitch(PI / 2); disc(k, 0.108, 0, 0, 0, 9); k.pop(); }
  for (const s of [-1, 1]) { // mudguards and running boards
    k.paint(s > 0 ? old : body); const A = [-0.25, 0.35, 1.0, 1.65, 2.3, 2.95].map((a): V2 => [1.95 + Math.cos(a) * 0.5, 0.36 + Math.sin(a) * 0.47]); for (let i = 0; i + 1 < A.length; i++) { const [a, b] = [A[i], A[i + 1]], z0 = s * 0.5, z1 = s * 0.93; if (s > 0) k.sheet([a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], [a[0], a[1], z0]); else k.sheet([b[0], b[1], z1], [a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0]); }
    k.paint(dark).box(0.98, 0.04, 0.24, 0.98, 0.42, s * 0.82); k.push(); if (s < 0) k.turn(PI); const e = s < 0 ? -1 : 1, X = (a: number) => a * e, q = (a: number, b: number) => Math.min(X(a), X(b)), r = (a: number, b: number) => Math.max(X(a), X(b)), z = 0.803;
    k.paint({ c: 0x2c3a3e, m: M.glass, vary: 0 }).quad([q(0.6, 1.3), 1.42, z], [r(0.6, 1.3), 1.42, z], [e > 0 ? 1.24 : -0.66, 1.92, z], [e > 0 ? 0.66 : -1.24, 1.92, z]);
    k.paint({ c: mix(body.c, 0x23302f, 0.5), m: M.metal, vary: 0 }); for (const x of [0.52, 1.44]) mark2(k, [X(x), 0.66], [X(x), 1.4], 0.012, z); mark2(k, [q(0.52, 1.44), 0.66], [r(0.52, 1.44), 0.66], 0.012, z); k.paint(P.steel).box(0.12, 0.025, 0.03, X(0.62), 1.28, z);
    k.paint({ c: 0xe4d9b8, m: M.paint, vary: 0.02 }).letters('H. TACKETT', 0.105, X(0.98), 1.1, z + 0.001, { weight: 0.017 }).letters('SCRAP', 0.15, X(0.98), 0.87, z + 0.001, { weight: 0.028, track: 0.34 }); k.pop(); }
  k.paint({ c: 0x2c3a3e, m: M.glass, vary: 0 }); for (const s of [-1, 1]) k.quad([1.6, 1.46, s * 0.38 + 0.33], [1.6, 1.46, s * 0.38 - 0.33], [1.392, 1.93, s * 0.38 - 0.31], [1.392, 1.93, s * 0.38 + 0.31]); k.quad([0.417, 1.5, -0.42], [0.417, 1.5, 0.42], [0.417, 1.86, 0.42], [0.417, 1.86, -0.42]);
  // A brass tap for a mascot. It turns, but nothing has ever come out.
  k.paint(P.brass); rod(k, [2.62, 1.27, 0], [2.62, 1.38, 0], 0.017, 6); pipe(k, [[2.56, 1.38, 0], [2.72, 1.39, 0], [2.77, 1.35, 0]], 0.02, 6); k.box(0.1, 0.014, 0.018, 2.62, 1.44, 0); rod(k, [2.62, 1.38, 0], [2.62, 1.44, 0], 0.008, 4);
  // The back.
  const bed: Paint = { ...P.timber, c: 0x6b5540, vary: 0.12 }; k.paint(bed); for (let i = 0; i < 6; i++) k.paint({ ...bed, vary: 0.14 }).box(2.98, 0.05, 0.3, -1.17, 0.78, -0.79 + i * 0.316); k.paint(dark).box(2.98, 0.09, 0.05, -1.17, 0.69, 0.92).box(2.98, 0.09, 0.05, -1.17, 0.69, -0.92);
  for (const s of [-1, 1]) { for (const [y, h] of [[0.88, 0.17], [1.1, 0.17]] as const) k.paint({ ...bed, vary: 0.14 }).box(2.0, h, 0.035, -0.7, y, s * 0.92); k.paint(P.iron); for (const x of [-1.6, -0.75, 0.1]) k.box(0.05, 0.56, 0.03, x, 0.74, s * 0.95); }
  // The last panel each side comes off when there is something to put down.
  k.push().move(-1.05, 0.02, -1.06).pitch(-0.16); for (const y of [0.12, 0.34]) k.paint({ ...bed, vary: 0.14 }).box(0.92, 0.17, 0.035, 0, y, 0); k.paint(P.iron); for (const x of [-0.38, 0.38]) k.box(0.05, 0.6, 0.03, x, 0, -0.03); k.pop();
  k.paint(bed); for (const y of [0.9, 1.16, 1.42]) k.box(0.05, 0.18, 1.8, 0.28, y, 0); k.paint(P.iron); for (const z of [-0.85, 0.85]) k.box(0.06, 0.95, 0.06, 0.28, 0.76, z); wheel(0.14, 1.36, 0.36, 1); // stood up behind the cab
  k.paint({ ...bed, vary: 0.14 }).push().move(-2.69, 0.76, 0).roll(0.12).box(0.035, 0.38, 1.8, 0, -0.39, 0).pop(); k.paint(RUST); for (const s of [-1, 1]) k.sag([-1.62, 1.2, s * 0.94], [-2.69, 0.6, s * 0.9], 0.12, 0.008, 5, 3);
  // A davit with a dial on it. He knows what everything weighs before he hangs it up, but he likes to see it agree.
  k.paint(P.mustard); rod(k, [-0.55, 0.8, 0.8], [-0.55, 2.35, 0.8], 0.04, 6); k.beam([-0.55, 2.32, 0.8], [-1.72, 2.5, 0.42], 0.06, 0.07); rod(k, [-0.55, 1.75, 0.8], [-1.2, 2.4, 0.59], 0.018, 4); k.paint(P.iron); rod(k, [-1.7, 2.48, 0.42], [-1.7, 2.2, 0.42], 0.006, 3); k.push().move(-1.7, 2.02, 0.42).turn(-PI / 2 + 0.3); k.paint(P.cream).push().pitch(PI / 2).cyl(0.15, 0.06, 0, -0.03, 0, 14).pop(); k.paint(P.black); mark2(k, [0, 0], [0.07, 0.08], 0.012, 0.032); for (let i = 0; i < 8; i++) { const a = i * PI / 4; mark2(k, [Math.cos(a) * 0.1, Math.sin(a) * 0.1], [Math.cos(a) * 0.135, Math.sin(a) * 0.135], 0.01, 0.032); } k.pop(); k.paint(P.iron); pipe(k, [[-1.7, 1.88, 0.42], [-1.7, 1.76, 0.42], [-1.67, 1.71, 0.42], [-1.64, 1.75, 0.42]], 0.01, 4);
  // The load.
  k.push().move(-0.55, 0.84, -0.42).turn(0.3); k.paint(RUST).cyl(0.29, 0.6, 0, 0, 0, 11); k.pop(); k.push().move(-1.25, 0.84, -0.5); coil(k, 0.3, 0.022, 4, Q.copper); k.pop(); curl(k, [-0.9, 0.84, 0.35], 0.4, 0.85, 0.35);
  k.paint({ ...Q.galv, vary: 0.08 }); rod(k, [-1.75, 0.9, 0.62], [0.2, 1.5, 0.72], 0.028, 6); rod(k, [-1.9, 0.87, 0.74], [0.1, 1.36, 0.78], 0.02, 5); k.paint(Q.brown).push().move(-0.35, 0.84, 0.1).turn(0.5).roll(1.15).box(0.13, 1.4, 0.03).pop();
  // The place where the thing gets put.
  k.paint({ ...Q.denim, vary: 0.08 }).push().move(-2.34, 0.832, -0.24).turn(0.2).box(0.52, 0.02, 0.46).pop(); k.anchor('scrap.rim', -2.36, 0.965, -0.24);
  k.solid(5.75, 1.95, 0.16, 0, 0, 2.1);
}
/** When the truck is somewhere else there is a stack of pallets, which is where he throws things. */
function pallet(k: Kit) { for (let i = 0; i < 6; i++) k.at(0.0, i * 0.14, 0.0, hash(i) * 0.12 - 0.06, k => { k.paint({ ...P.pale, vary: 0.12 }); for (const z of [-0.44, 0, 0.44]) k.box(1.1, 0.08, 0.08, 0, 0, z); for (let j = 0; j < 5; j++) k.box(0.15, 0.022, 1.0, -0.46 + j * 0.23, 0.08, 0); }); k.solid(1.15, 1.05, 0, 0, 0, 0.86); k.anchor('scrap.rim', -0.25, 0.965, -0.2); }
/** An offcut that has remembered being a roll. */
function curl(k: Kit, [x, y, z]: V3, ry: number, l: number, r: number) { k.push().move(x, y, z).turn(ry); k.paint({ ...P.alloy, c: 0x848c89, vary: 0.06 }); const a = Array.from({ length: 7 }, (_, i): V2 => { const t = -0.6 + i * 0.72, q = r * (1 - i * 0.05); return [Math.cos(t) * q, r * 0.95 + Math.sin(t) * q]; }); for (let i = 0; i < 6; i++) k.sheet([-l / 2, a[i][1], a[i][0]], [l / 2, a[i][1], a[i][0]], [l / 2, a[i + 1][1], a[i + 1][0]], [-l / 2, a[i + 1][1], a[i + 1][0]]); k.pop(); }

/** Three things to put metal in. One of them has feet. */
function bins(k: Kit, spinner: boolean) {
  const wall = H.z1 + 0.06; k.at(-274.35, Y, wall + 0.72, 0, k => {
    const name = (s: string, x: number, h = 0.13) => { k.paint({ ...P.cream, vary: 0.06 }).box(0.94, 0.24, 0.02, x, 1.42, -0.6); k.paint({ c: 0x3b4442, m: M.paint, vary: 0 }).letters(s, h, x, 1.475, -0.588, { weight: 0.026, track: 0.3 }); }; name('ALLOY', -1.32); name('IRON', 0); name('BRASS', 1.32);
    // Alloy: the skip that came with the building.
    k.push().move(-1.32, 0, 0); const side = tintSteel; for (const s of [-1, 1]) { k.push().move(s * 0.55, 0, 0).turn(PI / 2); slab2(k.paint(side), [[-0.62, 0.12], [0.44, 0.12], [0.62, 0.98], [-0.62, 0.98]].map(([a, b]): V2 => [-a, b]).reverse(), -0.015, 0.03); k.push().turn(PI); plate(k, [[-0.62, 0.12], [0.44, 0.12], [0.62, 0.98], [-0.62, 0.98]], 0.015); k.pop().pop(); } // both cheeks, seen from both sides
    k.paint(side).box(1.1, 0.03, 1.02, 0, 0.12, -0.1).box(1.1, 0.86, 0.03, 0, 0.12, -0.6); k.sheet([-0.55, 0.13, 0.44], [0.55, 0.13, 0.44], [0.55, 0.98, 0.62], [-0.55, 0.98, 0.62]); k.paint({ ...RUST, vary: 0.1 }).box(1.2, 0.05, 0.06, 0, 0.95, 0.63); for (const s of [-1, 1]) k.box(0.05, 0.05, 1.26, s * 0.57, 0.95, 0.0).box(0.12, 0.12, 0.9, s * 0.42, 0, -0.08); k.paint({ c: 0x2a2826, m: M.metal, vary: 0.05 }).box(1.06, 0.02, 1.1, 0, 0.6, 0);
    curl(k, [-0.1, 0.55, -0.2], 0.5, 0.8, 0.22); curl(k, [-0.12, 0.5, 0.24], -0.4, 0.5, 0.2); k.paint({ ...Q.primer, vary: 0.1 }); for (let i = 0; i < 5; i++) k.push().move(-0.36 + i * 0.17, 0.62, -0.28 + hash(i) * 0.4).turn(hash(i, 2) * 2).roll((hash(i, 3) - 0.5) * 0.9).box(0.09, 0.42 + hash(i, 4) * 0.22, 0.012).pop();
    if (spinner) { k.push().move(0.24, 0.78, 0.3).turn(0.5).pitch(0.9); k.paint({ ...Q.bright, c: 0xcfd4d0, vary: 0.02 }).lathe([[0.12, 0], [0.119, 0.05], [0.108, 0.11], [0.082, 0.17], [0.045, 0.215], [0.001, 0.232]], 14, 0, 0, 0, { caps: false }).lathe([[0.001, 0.2], [0.075, 0.16], [0.112, 0.05], [0.114, 0]], 12, 0, 0, 0, { caps: false }); k.paint({ c: 0x8d9692, m: M.metal, vary: 0 }); k.push().move(0.071, 0.13, 0.045).ball(0.03, 0.036, 0.03, 0, 0, 0, 7, 4).pop(); k.pop(); }
    k.anchor('scrap.spinner', 0.24, 0.86, 0.36).solid(1.25, 1.3, 0, 0, 0, 1.0).pop();
    // Iron: sleepers, stood on edge, and what is too heavy to argue with.
    k.paint({ ...P.timber, vary: 0.16 }); for (let i = 0; i < 3; i++) { k.box(1.2, 0.24, 0.1, 0, i * 0.25, 0.55); k.box(1.2, 0.24, 0.1, 0, i * 0.25, -0.55); for (const s of [-1, 1]) k.box(0.1, 0.24, 1.0, s * 0.55, i * 0.25, 0); } k.paint({ c: 0x2f2a27, m: M.ground, vary: 0.1 }).quad([-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.56, -0.5], [-0.5, 0.56, -0.5]);
    k.paint({ ...RUST, vary: 0.12 }); k.push().move(-0.12, 0.62, 0.1).pitch(PI / 2 - 0.5).torus(0.3, 0.035, 0, 0, 0, 16, 4); for (let i = 0; i < 4; i++) k.push().roll(i * PI / 2 + 0.4).box(0.05, 0.28, 0.03, 0, 0.02, 0).pop(); k.pop(); k.push().move(0.2, 0.6, 0.12); coil(k, 0.17, 0.03, 2, { ...RUST, c: 0x51413a }); k.pop(); k.paint(RUST); rod(k, [-0.42, 0.5, -0.3], [0.3, 1.25, -0.42], 0.03, 6); rod(k, [0.42, 0.5, -0.1], [0.2, 1.05, -0.45], 0.024, 5); k.box(0.3, 0.12, 0.12, 0.3, 0.56, -0.2); k.solid(1.22, 1.22, 0, 0, 0, 0.8);
    // Brass goes in the bath, because it cleans up nicely.
    k.push().move(1.32, 0, 0.02); const oval = (y: number, a: number, b: number, n = 14): V3[] => Array.from({ length: n }, (_, i): V3 => { const t = -i / n * 2 * PI, c = Math.cos(t), s = Math.sin(t); return [Math.sign(s) * Math.abs(s) ** 0.8 * a, y + (c < -0.3 ? 0.0 : 0), Math.sign(c) * Math.abs(c) ** 0.8 * b]; }).reverse();
    k.paint({ ...P.white, c: 0xcfcabb, m: M.paint, vary: 0.03 }).skin([oval(0.14, 0.2, 0.42), oval(0.24, 0.3, 0.55), oval(0.56, 0.37, 0.66), oval(0.6, 0.42, 0.72), oval(0.6, 0.35, 0.64), oval(0.42, 0.31, 0.58)], { caps: false }); k.paint({ ...P.brass, c: 0x9a7436, vary: 0.14 }); dip(k, oval(0.46, 0.33, 0.6)); for (let i = 0; i < 16; i++) k.push().move((hash(i, 1) - 0.5) * 0.44, 0.45, (hash(i, 2) - 0.5) * 0.85).turn(hash(i, 3) * 3).roll(hash(i, 4) * 1.2).box(0.05 + hash(i, 5) * 0.06, 0.09 + hash(i, 6) * 0.06, 0.05).pop();
    k.paint(P.iron); for (const x of [-1, 1]) for (const z of [-1, 1]) { k.push().move(x * 0.2, 0, z * 0.42); k.beam([0, 0.2, 0], [x * 0.07, 0, z * 0.04], 0.05, 0.04); k.pop(); } k.paint(P.brass); for (const x of [-0.08, 0.08]) { rod(k, [x, 0.6, -0.66], [x, 0.72, -0.66], 0.014, 5); pipe(k, [[x, 0.71, -0.66], [x, 0.72, -0.58], [x, 0.68, -0.56]], 0.012, 4); k.box(0.07, 0.012, 0.014, x, 0.73, -0.66); } k.solid(0.85, 1.45, 0, 0, 0, 0.72).pop();
    k.anchor('scrap.bin', 0, 0.8, 0.2);
  });
}
const tintSteel: Paint = { c: 0x5f6f6a, m: M.metal, vary: 0.08 };
const dip = (k: Kit, ring: V3[]) => { k.letters('', 1).fan(ring); };
/** One wheel, two handles, and a squeak you could set a clock by. Front is +X. */
function barrow(k: Kit) {
  k.paint({ ...P.mustard, c: 0xa87d2c, m: M.metal, vary: 0.06 }); const lo: V3[] = [[-0.3, 0.36, 0.22], [0.3, 0.3, 0.2], [0.3, 0.3, -0.2], [-0.3, 0.36, -0.22]], hi: V3[] = [[-0.44, 0.62, 0.34], [0.52, 0.62, 0.31], [0.52, 0.62, -0.31], [-0.44, 0.62, -0.34]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.sheet(lo[i], lo[j], hi[j], hi[i]); } k.sheet(lo[0], lo[1], lo[2], lo[3]);
  k.paint(P.pale); for (const s of [-1, 1]) { k.beam([0.7, 0.2, s * 0.09], [-1.05, 0.5, s * 0.3], 0.045, 0.045); k.beam([-0.34, 0.36, s * 0.24], [-0.42, 0, s * 0.3], 0.04, 0.04); k.paint(P.rubber); rod(k, [-0.92, 0.48, s * 0.284], [-1.08, 0.507, s * 0.304], 0.03, 6); k.paint(P.pale); } k.push().move(0.7, 0.19, 0).pitch(PI / 2); k.paint({ c: 0x3a3734, m: M.ground }).lathe([[0.1, -0.04], [0.19, -0.035], [0.19, 0.035], [0.1, 0.04]], 12); k.pop();
  k.paint({ ...P.alloy, vary: 0.1 }); for (let i = 0; i < 4; i++) k.push().move(-0.12 + i * 0.13, 0.42, (hash(i) - 0.5) * 0.3).turn(hash(i, 2)).roll(0.9 - hash(i, 4)).box(0.08, 0.34, 0.012).pop(); k.solid(1.1, 0.66, 0.0, 0, 0, 0.7);
}
