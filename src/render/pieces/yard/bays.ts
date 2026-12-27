// Bays One to Three. Whether an aeroplane is in is somebody else's business.
// Everything it has left lying about is ours.
import { Kit, type Mesh, type Paint, type V3 } from '../../kit.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, bench, boatEngine, book, broom, bucket, calendar, chair, coil, crate, deskLamp, dip, drum, hash, jar, mark2, mix, mug, papers, pipe, plate, rag, rod, rollcab, scars, scrawl, shadowBoard, shelves, stage2, STAND, stepladder, stool, strip, stripe, tag, tin, tint, toolbox, trestle, tyre, vice } from './bits.ts';
import { hallFills, working } from './frame.ts';
import { NEAR_EYES, hallShade, settle } from './light.ts';
import { radial } from './plane.ts';
import { CATWALK, CRAFT, CRAFT_TURN, H, Y, flag, yearOf } from './plan.ts';

const N = H.z0 + 0.22, W = H.x0 + 0.22, { PI } = Math;
/** Forty kilos of other people's news, tied at the neck. */
function sack(k: Kit) {
  const ring = ([y, r, dx]: readonly [number, number, number], j: number): V3[] => Array.from({ length: 10 }, (_, i): V3 => { const a = -i / 10 * Math.PI * 2, f = 1 + 0.09 * Math.sin(a * 3 + j * 0.7) * Math.min(1, y * 3); return [dx + Math.cos(a) * r * 1.12 * f, y, Math.sin(a) * r * 0.88 * f]; });
  k.paint({ ...P.canvas, c: 0xb7a37c, wind: 0, vary: 0.03 }).skin(([[0, 0.2, 0], [0.05, 0.26, 0], [0.24, 0.275, 0.01], [0.42, 0.2, 0.03], [0.52, 0.09, 0.05], [0.56, 0.05, 0.055], [0.66, 0.12, 0.08]] as const).map(ring)); k.skin([ring([0.655, 0.115, 0.08], 6), ring([0.56, 0.045, 0.055], 5)]);
  k.paint({ ...P.rope, c: 0x7a6440 }).push().move(0.055, 0.56, 0).pitch(Math.PI / 2).torus(0.056, 0.011, 0, 0, 0, 8, 4).pop(); k.push().move(0.1, 0.56, 0.03).turn(0.5).roll(-0.3); tag(k); k.pop();
  k.paint({ c: 0x6b5a48, m: P.canvas.m, vary: 0 }); for (const x of [-0.05, 0.05]) k.push().move(x, 0.16, 0.262).pitch(-0.05).quad([-0.016, 0, 0], [0.016, 0, 0], [0.016, 0.17, 0], [-0.016, 0.17, 0]).pop();
}

export function hangarBays(o?: Options): Mesh {
  const k = new Kit(1931), on = [0, 1, 2, 3].map(b => working(o, b)), bare = !on[1] && !on[2] && !on[3];
  k.ground(Y, 0.8, 0.6);
  for (const [i, c] of [CRAFT.bay1, CRAFT.bay2, CRAFT.bay3].entries()) { k.at(c[0], Y, c[2], CRAFT_TURN, dolly); k.anchor(`bay${i + 1}.craft`, c[0], c[1], c[2]); }
  one(k, on[1], flag(o, 'hoist', true), yearOf(o) === 18); two(k, on[2]); three(k, on[3]);
  if (bare) for (const [x, z] of [[-303, -9], [-279, -31], [-291, -31]] as const) k.at(x, Y, z, 0.3, k => { k.paint(Q.sheet).soft(1.5, 0.9, 0.9, 0, 0, 0, 0.2); k.solid(1.5, 0.9, 0, 0, 0, 0.9); });
  return settle(k.build(), { fills: hallFills(o), dim: hallShade, eyes: NEAR_EYES, floor: Y });
}

/** What a floatplane stands on when there is no water. */
export function dolly(k: Kit, gauge = 1.43) {
  k.paint(P.iron); for (const z of [-1.3, 1.3]) { k.beam([-1.9, 0.17, z], [2.5, 0.17, z], 0.1, 0.1); for (const x of [-1.7, 2.3]) k.push().move(x, 0.1, Math.sign(z) * gauge).pitch(PI / 2).paint(P.rubber).cyl(0.1, 0.07, 0, -0.035, 0, 10).pop().paint(P.iron); }
  for (const x of [-1.3, 0.5, 1.9]) k.beam([x, 0.15, -1.3], [x, 0.15, 1.3], 0.08, 0.08); k.paint(Q.brown); for (const z of [-1.3, 1.3]) for (const x of [-1.0, 0.9]) { k.push().move(x, 0.2, z); for (const s of [-1, 1]) k.push().move(0, 0.05, s * 0.16).pitch(s * -0.38).box(0.3, 0.06, 0.26).pop(); k.pop(); } k.paint(P.iron); rod(k, [2.5, 0.17, 0], [3.3, 0.3, 0], 0.02, 5); k.push().move(3.36, 0.3, 0).pitch(PI / 2).torus(0.06, 0.012, 0, 0, 0, 10, 4).pop();
}

/** Woodwork. The oldest bay, and the only one that smells of anything nice. */
function one(k: Kit, busy: boolean, hoist: boolean, fitted: boolean) {
  const [cx, , cz] = CRAFT.bay1;
  const run = (z: number, w: number, build: (k: Kit) => void) => k.at(W + 0.39, Y, z, PI / 2, k => { bench(k, w, 0.78, { drawers: true }); scars(k, w, 0.78, 0.92, 9); build(k); });
  // Ribs start here as a bundle of sticks.
  run(-17.05, 4.9, k => {
    k.push().move(-1.7, 0.92, 0.2); vice(k); k.pop();
    k.paint(Q.ply).box(1.95, 0.035, 0.42, -0.1, 0.92, 0.06); k.paint({ ...Q.spruce, vary: 0.08 }); const u = [0, 0.05, 0.16, 0.33, 0.52, 0.74, 0.97], h = [0, 0.05, 0.085, 0.092, 0.075, 0.045, 0.004], X = (i: number) => 0.72 - u[i] * 1.65, Z = (i: number, top: boolean) => 0.09 - (top ? h[i] * 1.65 : -h[i] * 0.45); // a rib in its jig, drying
    for (const top of [true, false]) for (let i = 0; i < 6; i++) k.beam([X(i), 0.962, Z(i, top)], [X(i + 1), 0.962, Z(i + 1, top)], 0.014, 0.012); for (let i = 2; i < 6; i++) k.beam([X(i), 0.962, Z(i, i % 2 === 0)], [X(i + 1), 0.962, Z(i + 1, i % 2 !== 0)], 0.01, 0.012); k.paint(P.brass); for (let i = 0; i < 7; i++) for (const s of [true, false]) k.box(0.012, 0.035, 0.012, X(i) + 0.012, 0.955, Z(i, s) + (s ? -0.022 : 0.022), { bottom: true });
    k.push().move(1.35, 0.92, -0.05); for (let i = 0; i < 9; i++) k.paint({ ...Q.spruce, vary: 0.13 }).push().move((hash(i, 2) - 0.5) * 0.12, i * 0.004 + (i % 3) * 0.02, -0.12 + (i % 3) * 0.05).turn((hash(i, 5) - 0.5) * 0.05).box(1.3, 0.018, 0.022).pop(); k.pop();
    k.push().move(1.0, 0.92, 0.24); jar(k, Q.ochre, 0.05, 0.12); k.move(0.16, 0, -0.03); tin(k, 0.055, 0.1, { c: 0x6a4a2c, m: 2 }, true); k.paint(P.pale); rod(k, [0.0, 0.05, 0], [0.05, 0.24, 0.05], 0.006); k.pop();
    k.push().move(-1.15, 0.92, 0.12).turn(0.6); mug(k, P.sage); k.pop();
    k.paint({ ...Q.ply, c: 0xe0c58c, vary: 0.12 }); for (let i = 0; i < 22; i++) { const x = (k.rand() - 0.6) * 2.4, z = 0.55 + k.rand() * 0.7; k.push().move(x, 0.012, z).turn(k.rand() * 6).roll(0.3).quad([-0.05, 0, 0.012], [0.05, 0.02, 0.012], [0.05, 0.02, -0.012], [-0.05, 0, -0.012]).pop(); }
    k.at(-0.75, 0, 0.95, 0.4, k => stool(k, 0.6));
  });
  run(-11.35, 4.8, k => {
    k.push().move(1.6, 0.92, 0.18); vice(k, Q.wineIron); k.pop(); k.push().move(0.7, 0.92, -0.12); toolbox(k, Q.wine); k.pop(); k.push().move(0.95, 0.92, 0.18).turn(0.3); papers(k, 3); k.pop();
    k.push().move(-1.55, 0.92, -0.14).turn(PI / 2 + 0.05); k.paint(Q.linen).cyl(0.001, 0.001); k.pitch(PI / 2).cyl(0.09, 0.9, 0, -0.45, -0.09, 11).pop(); k.push().move(-0.75, 0.92, 0.05); k.paint({ ...Q.linen, vary: 0.02 }).quad([-0.4, 0.004, 0.36], [0.35, 0.004, 0.34], [0.35, 0.004, -0.2], [-0.42, 0.004, -0.22]); k.paint(P.steel).push().move(0.1, 0.008, 0.1).turn(0.7).box(0.21, 0.012, 0.024).box(0.2, 0.012, 0.024, 0.02, 0.004, 0.02).pop(); k.pop();
    k.push().move(0.15, 0.92, 0.22); k.paint(Q.wine).box(0.055, 0.05, 0.055); k.paint(P.cream).cyl(0.02, 0.05, 0.09, 0, 0.02, 7); k.pop(); k.push().move(2.05, 0.92, -0.18); deskLamp(k, Q.enamel, busy, { p: 0.9, r: 4.2 }); k.pop();
  });
  // The gap between the benches. It is getting new rockers. Nobody has said for whom.
  k.at(W + 0.62, Y, -14.12, 1.35, k => {
    k.paint(P.pale).box(0.9, 0.42, 0.5); k.push().move(0, 0.44, 0); const ply: Paint = { ...Q.spruce, vary: 0.04 }, grey: Paint = { c: 0xb9b4a4, m: 1, vary: 0.04 }; k.paint(ply); for (const z of [-0.13, 0.13]) for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.2 - 0.1, b = a + 0.2, y = (x: number) => 0.02 + x * x * 0.3; k.beam([a * 1.05, y(a), z], [b * 1.05, y(b), z], 0.03, 0.05); }
    k.paint(grey); for (const z of [-0.09, 0.09]) { k.beam([-0.26, 0.07, z * 1.5], [-0.17, 0.42, z], 0.045, 0.06).beam([0.3, 0.07, z * 1.5], [0.19, 0.42, z], 0.045, 0.06); } k.push().move(0, 0.48, 0).ball(0.27, 0.12, 0.115, 0, 0, 0, 10, 7).pop(); k.tube([[0.17, 0.5, 0], [0.3, 0.68, 0], [0.36, 0.8, 0]], t => 0.085 - t * 0.02, 8); k.tube([[0.33, 0.82, 0], [0.42, 0.79, 0], [0.52, 0.72, 0]], t => 0.062 - t * 0.022, 8); k.beam([0.33, 0.86, 0.03], [0.32, 0.93, 0.035], 0.02, 0.03).beam([0.33, 0.86, -0.03], [0.32, 0.93, -0.035], 0.02, 0.03); k.paint(Q.brown); for (let i = 0; i < 6; i++) k.sheet([0.14 + i * 0.03, 0.6 + i * 0.04, 0.0], [0.17 + i * 0.03, 0.64 + i * 0.04, 0], [0.12 + i * 0.03, 0.68 + i * 0.03, 0.05], [0.09 + i * 0.03, 0.6 + i * 0.03, 0.06]); k.tube([[-0.26, 0.52, 0], [-0.35, 0.47, 0], [-0.37, 0.28, 0]], 0.022, 5); k.paint(Q.linen).box(0.2, 0.012, 0.24, 0, 0.595, 0); k.paint(P.black).ball(0.012, 0.012, 0.012, 0.4, 0.82, 0.05, 5, 3).ball(0.012, 0.012, 0.012, 0.4, 0.82, -0.05, 5, 3); k.pop();
    k.solid(0.9, 0.5, 0, 0, 0, 1.2); k.anchor('bay1.horse', 0.1, 1.1, 0);
  });
  // Finished ribs, hung up like a good morning's fishing.
  k.at(-308.95, Y, -18.2, 0, k => {
    k.paint(P.pale); for (const z of [-0.95, 0.95]) { k.beam([-0.3, 0.06, z], [0.3, 0.06, z], 0.06, 0.06).beam([-0.26, 0.06, z], [0, 1.95, z], 0.05, 0.05).beam([0.26, 0.06, z], [0, 1.95, z], 0.05, 0.05); } k.beam([0, 1.95, -1.0], [0, 1.95, 1.0], 0.05, 0.07);
    const u = [0.02, 0.16, 0.33, 0.52, 0.74, 0.97], h = [0.03, 0.085, 0.092, 0.075, 0.045, 0.004]; for (let i = 0; i < (busy ? 11 : 4); i++) { k.push().move(0, 1.9, -0.82 + i * 0.16).pitch(0).roll((hash(i, 3) - 0.5) * 0.05); k.paint({ ...Q.spruce, vary: 0.15 }); for (const s of [1, -0.3]) for (let j = 0; j < 5; j++) { const a: V3 = [h[j] * 1.65 * s, -u[j] * 1.65, 0], b: V3 = [h[j + 1] * 1.65 * s, -u[j + 1] * 1.65, 0]; k.sheet([a[0] - 0.011, a[1], 0], [b[0] - 0.011, b[1], 0], [b[0] + 0.011, b[1], 0], [a[0] + 0.011, a[1], 0]); } for (let j = 0; j < 4; j++) { const f = j % 2 ? 1 : -0.3, g = j % 2 ? -0.3 : 1; k.sheet([h[j] * 1.65 * f - 0.008, -u[j] * 1.65, 0], [h[j + 1] * 1.65 * g - 0.008, -u[j + 1] * 1.65, 0], [h[j + 1] * 1.65 * g + 0.008, -u[j + 1] * 1.65, 0], [h[j] * 1.65 * f + 0.008, -u[j] * 1.65, 0]); } k.pop(); }
    k.solid(0.6, 2.0, 0, 0, 0, 1.9); });
  // Getting at the tail.
  k.at(-301.45, Y, -17.15, PI / 2, k => { stage2(k, 1.15, 0.62); k.push().move(0.42, STAND, -0.18); tin(k, 0.05, 0.09, P.mustard, true); k.pop(); k.mark('bay1.work0', -0.1, STAND, -0.04, PI); });
  k.mark('bay1.work1', W + 1.17, Y, -11.9, -PI / 2);
  // The hoist. Four hundred kilos of engine on a chain older than either partner.
  // On the day of the fair the engine is in the plane. The gantry
  // has rolled east, clear of the dolly's path down the aisle.
  const hx = fitted ? cx + 4.45 : cx, hz = -8.75; k.at(hx, Y, hz, 0, k => {
    const steel: Paint = { ...P.mustard, m: 2, vary: 0.07 }; k.paint(steel); for (const x of [-2.05, 2.05]) { k.beam([x, 0.17, -0.95], [x, 0.17, 0.95], 0.12, 0.12); for (const s of [-1, 1]) { k.beam([x, 0.2, s * 0.85], [x, 3.55, s * 0.08], 0.09, 0.09); k.push().move(x, 0.08, s * 0.86).turn(0.3 + s).pitch(PI / 2).paint(P.rubber).cyl(0.085, 0.05, 0, -0.025, 0, 9).pop(); k.paint(steel); } k.beam([x, 1.3, -0.6], [x, 1.3, 0.6], 0.06, 0.06); k.beam([x, 2.85, 0], [x * 0.68, 3.5, 0], 0.07, 0.07); k.solid(0.2, 1.95, x, 0, 0, 3); }
    k.beam([-2.35, 3.62, 0], [2.35, 3.62, 0], 0.14, 0.2); k.paint(P.black); for (let i = 0; i < 9; i++) k.beam([-2.2 + i * 0.52, 3.53, 0.0725], [-2.02 + i * 0.52, 3.71, 0.0725], 0.004, 0.09); k.paint(P.iron).box(0.26, 0.2, 0.3, 0, 3.42, 0).push().move(0, 3.2, 0).pitch(PI / 2).cyl(0.13, 0.12, 0, -0.06, 0, 12).pop();
    k.paint(P.steel); for (const x of [-0.1, 0.1]) k.sag([x, 3.2, 0.08], [x * 1.2, 1.35, 0.1], -0.05, 0.012, 4, 4); if (hoist && !fitted) { rod(k, [0, 3.1, 0], [0, 2.42, 0], 0.016, 5); k.beam([-0.26, 2.4, 0], [0.26, 2.4, 0], 0.05, 0.06); for (const s of [-1, 1]) rod(k, [s * 0.24, 2.38, 0], [s * 0.2, 1.92, 0.12], 0.01, 4); k.push().move(0, 1.62, -0.05).turn(CRAFT_TURN); radial(k); k.pop(); k.push().move(0.52, 1.75, 0.1); tag(k, undefined, 1.5); k.pop(); k.solid(1.15, 0.9, 0, 0.1, 0, 2.0); k.paint(Q.galv).lathe([[0.3, 0], [0.34, 0.07], [0.32, 0.07], [0.29, 0.015]], 14, 0.02, 0, 0.1); k.paint(P.black).cyl(0.29, 0.002, 0.02, 0.02, 0.1, 14); } else { rod(k, [0, 3.1, 0], [0, 2.0, 0], 0.016, 5); k.push().move(0, 1.93, 0).torus(0.06, 0.016, 0, 0, 0, 9, 4, 4.6).pop(); }
    k.anchor('floor.hoist', 0, 1.62, 0); });
  k.mark('bay1.work2', hx + 1.12, Y, hz + 0.15, -PI / 2);
  k.at(-299.0, Y, -9.7, -1.2, k => { rollcab(k, { ...Q.wine, c: 0x5e423a }); k.push().move(-0.15, 0.89, 0); rag(k); k.move(0.32, 0, 0.05); mug(k, P.white); k.pop(); k.solid(0.7, 0.5, 0, 0, 0, 0.9); });
  if (busy) k.at(-304.95, Y, -12.4, 0.15, k => { stepladder(k, 1.7); k.solid(0.5, 0.9, 0, 0, 0, 1.6); });
  k.at(-308.55, Y, -16.15, 0.4, k => { k.paint(P.pale).box(0.6, 0.5, 0.45); k.paint({ ...Q.ply, vary: 0.16 }); for (let i = 0; i < 13; i++) k.push().move(-0.2 + k.rand() * 0.4, 0.42, -0.15 + k.rand() * 0.3).roll((k.rand() - 0.5) * 0.5).pitch((k.rand() - 0.5) * 0.5).box(0.03, 0.35 + k.rand() * 0.45, 0.02).pop(); k.solid(0.6, 0.45, 0, 0, 0, 0.7); });
  void CATWALK; void cz;
}

/** Paint. There is a rule about sweeping in here and everybody knows what happened. */
function two(k: Kit, busy: boolean) {
  const [cx, , cz] = CRAFT.bay2, blue = 0x4f8288;
  // Paper on the floor, taped down, with the ghosts of what has been painted on it.
  if (busy) { for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) k.paint({ ...P.paper, c: 0x9f8762, vary: 0.05 }).quad([cx - 3.0 + i * 2, Y + 0.008 + (i % 2) * 0.002, cz - 3.6 + j * 1.85 + 1.8], [cx - 3.0 + i * 2 + 1.98, Y + 0.008 + (i % 2) * 0.002, cz - 3.6 + j * 1.85 + 1.83], [cx - 3.0 + i * 2 + 1.98, Y + 0.008 + (i % 2) * 0.002, cz - 3.6 + j * 1.85], [cx - 3.0 + i * 2, Y + 0.008 + (i % 2) * 0.002, cz - 3.6 + j * 1.85]);
    const mist = (x: number, z: number, r: number, c: number, t: number) => { dip(k.paint({ c: mix(0x9f8762, c, t), m: 13, vary: 0.02 })).fan(Array.from({ length: 12 }, (_, i): V3 => { const a = -i / 12 * 6.283, q = r * (0.8 + hash(i, x, r) * 0.35); return [x + Math.cos(a) * q, Y + 0.0125 + t * 0.003, z + Math.sin(a) * q]; })); };
    for (const [x, z, r, c] of [[2.3, -1.2, 0.75, blue], [2.2, 1.6, 0.55, 0xe4d9ba], [-2.35, -0.4, 0.62, blue]] as const) { mist(cx + x, cz + z, r, c, 0.4); mist(cx + x, cz + z, r * 0.6, c, 0.8); } k.paint({ c: 0x9f8762, m: 13, vary: 0 }).box(0.9, 0.004, 0.11, cx + 2.3, Y + 0.0165, cz - 1.2).box(0.42, 0.004, 0.34, cx + 2.2, Y + 0.0165, cz + 1.6); }
  k.at(-278.4, Y, N + 0.39, 0, k => {
    bench(k, 5.6, 0.78, { shelf: true }); scars(k, 5.6, 0.78, 0.92, 12); const t = [blue, 0xe4d9ba, 0xb9862e, 0x6e4038, 0x2b2c2e, 0x7d8c6f, blue, blue];
    for (let i = 0; i < 12; i++) k.at(-2.5 + i * 0.185 + (hash(i) - 0.5) * 0.04, 0.92, -0.2 + (hash(i, 2) - 0.5) * 0.12, 0, k => { const c = t[i % 8], r = 0.055 + hash(i, 4) * 0.025; tin(k, r, 0.1 + hash(i, 5) * 0.08, { ...Q.galv, vary: 0.1 }, i % 4 === 1); k.paint({ c, m: 0, vary: 0.06 }); k.box(0.05, 0.07, 0.002, 0, 0.02, r + 0.002); });
    k.push().move(-0.55, 0.92, 0.1); for (let i = 0; i < 5; i++) { k.paint(P.pale); rod(k, [i * 0.06, 0.01, 0], [i * 0.06 + 0.02, 0.012, 0.22], 0.008); k.paint({ c: t[i], m: 0 }).box(0.03, 0.016, 0.06, i * 0.06 + 0.021, 0.003, 0.25); } k.pop();
    // Somebody paints better to music. The horn has caught a bit of everything.
    k.push().move(1.2, 0.92, -0.06).turn(-0.35); k.paint(P.timber).box(0.4, 0.17, 0.36); k.paint(P.black).cyl(0.145, 0.012, 0, 0.175, 0.01, 18); k.paint(Q.wine).cyl(0.045, 0.002, 0, 0.1875, 0.01, 10); k.paint(P.brass); pipe(k, [[0.1, 0.2, 0.03], [0.16, 0.24, -0.06], [0.12, 0.3, -0.16], [0.02, 0.42, -0.17]], 0.014, 5); k.push().move(0.02, 0.42, -0.17).pitch(0.6).roll(0.12); const horn: [number, number][] = [[0.015, 0], [0.04, 0.12], [0.1, 0.24], [0.2, 0.32], [0.255, 0.335]]; k.paint({ ...P.teal, m: 2 }).lathe(horn, 12, 0, 0, 0, { caps: false }); k.lathe([...horn].reverse().map(([r, y]) => [r * 0.97, y] as [number, number]), 12, 0, 0, 0, { caps: false }); for (let i = 0; i < 9; i++) { const a = k.rand() * 6.28, u = 0.19 + k.rand() * 0.05; k.paint({ c: t[i % 6], m: 0 }).ball(0.012 + k.rand() * 0.014, 0.004, 0.012, Math.cos(a) * u, 0.322, Math.sin(a) * u, 6, 3); } k.pop(); k.paint(P.iron); rod(k, [0.2, 0.08, 0.1], [0.27, 0.08, 0.1], 0.006); rod(k, [0.27, 0.08, 0.1], [0.27, 0.0, 0.1], 0.006); k.pop(); k.anchor('bay2.gramophone', 1.2, 1.3, 0);
    k.push().move(1.75, 0.92, 0.1); for (let i = 0; i < 4; i++) k.paint({ ...P.paper, vary: 0.04 }).box(0.27, 0.004, 0.27, 0, i * 0.005, 0); k.pop(); k.push().move(2.45, 0.92, 0.05); k.paint(P.black).ball(0.09, 0.11, 0.1, 0, 0.1, 0, 9, 6); k.paint(P.alloy); for (const s of [-1, 1]) k.cyl(0.04, 0.05, s * 0.09, 0.02, 0.06, 8); k.pop();
    // Which blue. This took eleven weeks. G likes one of them and L likes another and the customer liked neither.
    k.push().move(-0.2, 1.33, -0.36); k.paint(P.cream).box(2.6, 1.15, 0.02); const sw = [0x3f6f7a, 0x477a82, 0x4f8288, 0x588b8c, 0x5e8f96, 0x6596a4, 0x47708a, 0x517f98, 0x6c9d9d, 0x3a6a6a, 0x44757a, 0x74a3a8]; sw.forEach((c, i) => { const x = -1.0 + (i % 6) * 0.4, y = 0.62 - Math.floor(i / 6) * 0.5; k.paint({ c, m: 0, vary: 0 }).quad([x - 0.15, y, 0.022], [x + 0.14, y + 0.01, 0.022], [x + 0.15, y + 0.36, 0.022], [x - 0.14, y + 0.35, 0.022]); }); k.paint({ c: 0x4a3a30, m: 0, vary: 0 }); for (const [l, i] of [['L', 1], ['G', 8]] as const) { const x = -1.0 + (i % 6) * 0.4, y = 0.62 - Math.floor(i / 6) * 0.5 + 0.17; for (let j = 0; j < 14; j++) { const a = j / 14 * 6.283, b = a + 0.46; mark2(k, [x + Math.cos(a) * 0.19, y + Math.sin(a) * 0.23], [x + Math.cos(b) * 0.19, y + Math.sin(b) * 0.23], 0.011, 0.024); } k.letters(l, 0.1, x + 0.13, y - 0.3, 0.024, { weight: 0.014, hand: 0.1 }); } k.pop();
    k.push().move(-2.05, 1.3, -0.35); shelves(k, 1.15, 0.95, 0.24, 3, Q.boardDark, i => { if (hash(i, 9) < 0.2) return; tin(k, 0.05 + hash(i) * 0.03, 0.12 + hash(i, 3) * 0.06, { c: t[(i * 3) % 8], m: 2, vary: 0.1 }); }, 5); k.pop();
  });
  // Air. It thumps.
  k.at(-273.45, Y, -31.2, -PI / 2 + 0.1, k => { k.paint({ ...P.teal, m: 2 }).push().move(0, 0.42, 0).roll(PI / 2).lathe([[0.02, -0.58], [0.2, -0.52], [0.25, -0.4], [0.25, 0.4], [0.2, 0.52], [0.02, 0.58]], 12).pop(); k.paint(P.iron).box(0.34, 0.24, 0.24, -0.16, 0.66, 0).cyl(0.07, 0.2, -0.16, 0.9, 0, 9).box(0.24, 0.22, 0.2, 0.26, 0.66, 0); k.push().move(-0.1, 0.8, 0.17).torus(0.17, 0.02, 0, 0, 0, 14, 5).pop(); for (const x of [-0.4, 0.4]) for (const z of [-0.24, 0.24]) k.push().move(x, 0.11, z).pitch(PI / 2).paint(P.rubber).cyl(0.11, 0.06, 0, -0.03, 0, 9).pop(); k.solid(1.2, 0.6, 0, 0, 0, 1.0); });
  k.paint({ ...P.rubber, c: 0x584740 }); pipe(k, [[-273.6, Y + 0.5, -30.7], [-274.0, Y + 0.03, -30.1], [-274.4, Y + 0.02, -28.2], [-273.9, Y + 0.02, -26.4], [-274.5, Y + 0.02, -24.6], [-275.2, Y + 0.05, -23.8], [-275.3, Y + 0.7, -23.55]], 0.014, 4); k.at(-275.3, Y, -23.4, 0.3, k => { trestle(k, 0.9, 0.78); k.push().move(0.1, 0.8, 0); k.paint(P.alloy).box(0.04, 0.12, 0.03).box(0.16, 0.035, 0.03, 0.05, 0.11, 0).cyl(0.04, 0.1, 0.09, 0.0, 0.0, 9); k.pop(); k.solid(1.0, 0.4, 0, 0, 0, 0.8); });
  k.at(-276.7, Y, -30.95, PI / 2, k => { stage2(k, 1.2, 0.62); k.push().move(-0.42, STAND, 0.1); tin(k, 0.075, 0.15, { c: blue, m: 2 }, true); k.pop(); k.mark('bay2.work0', 0.12, STAND, -0.04, PI); });
  k.mark('bay2.work1', -279.5, Y, -32.42, PI).mark('bay2.work2', cx + 2.12, Y, -25.0, -PI / 2, 'kneel');
  k.at(cx + 2.55, Y, -24.4, 0.5, k => { bucket(k, Q.galv, { c: 0x9aa7a2, m: 3 }); }); k.at(cx + 2.4, Y, -25.9, -0.2, k => { rag(k, Q.linen, 0.22); });
  // Masks drying on a line, in the shapes of all the places the paint was not to go.
  k.paint(P.rope).sag([-283.6, Y + 2.35, -33.2], [-283.4, Y + 2.35, -28.2], 0.14, 0.006, 6, 3); k.paint({ ...P.paper, c: 0xcbb68a, vary: 0.08, wind: 0.05 }); for (let i = 0; i < 6; i++) { const z = -32.7 + i * 0.78, y = Y + 2.26 - 0.1 * Math.sin((z + 33.2) / 5 * PI); const w = 0.26 + hash(i) * 0.12, h = 0.4 + hash(i, 3) * 0.4; k.sheet([-283.52, y - h, z + w], [-283.5, y - h * (0.6 + hash(i, 5) * 0.4), z - w], [-283.5, y, z - w * 0.8], [-283.5, y, z + w * 0.8]); }
  k.at(-282.7, Y, -31.9, 0.2, k => { drum(k, P.sage, true); k.solid(0.6, 0.6, 0, 0, 0, 0.9, true); }); k.at(-282.2, Y, -32.75, 0, k => { drum(k, { ...P.teal, m: 2 }, false); k.paint({ c: 0x6d7d72, m: 0 }).cyl(0.26, 0.003, 0, 0.6, 0, 12); k.solid(0.6, 0.6, 0, 0, 0, 0.9, true); });
  k.at(-273.0, Y, -29.0, 0, k => { k.push().roll(-0.14); broom(k, 0.0); k.pop(); });
}

/** Waiting for a part. Everything else has been done twice. */
function three(k: Kit, busy: boolean) {
  const [cx, , cz] = CRAFT.bay3;
  k.at(-290.35, Y, N + 0.39, 0, k => {
    bench(k, 6.0, 0.78, { drawers: true, top: Q.topOld }); scars(k, 6, 0.78, 0.92, 10); k.push().move(-1.7, 1.33, -0.36); shadowBoard(k, 3.3, 1.4, { board: { ...P.cream, c: 0xd8cba9 }, gone: busy ? 0.2 : 0.05 }); k.pop();
    k.push().move(-2.55, 0.92, 0.2); vice(k); k.pop(); // the new strut, all but the end of it, and an empty tray where the end goes
    k.push().move(0.35, 0.92, 0.0).turn(0.06); k.paint(Q.brown).box(0.1, 0.05, 0.3, -0.75, 0, 0).box(0.1, 0.05, 0.3, 0.8, 0, 0); k.paint({ c: 0x60372f, m: 2 }).beam([-1.15, 0.08, 0], [1.2, 0.08, 0], 0.12, 0.045); k.paint(P.steel).box(0.12, 0.03, 0.06, -1.2, 0.065, 0); k.pop(); k.push().move(1.95, 0.92, 0.1); k.paint(Q.galv).box(0.34, 0.012, 0.26).box(0.34, 0.045, 0.012, 0, 0, 0.13).box(0.34, 0.045, 0.012, 0, 0, -0.13).box(0.012, 0.045, 0.26, 0.17, 0, 0).box(0.012, 0.045, 0.26, -0.17, 0, 0); k.push().move(0.02, 0.014, 0.02).turn(0.2).pitch(-PI / 2).paint({ ...P.paper, c: 0xd8b56a }).box(0.16, 0.09, 0.002); k.move(0, 0.05, 0.003); scrawl(k, 0.12, 2, 0.025); k.pop(); k.pop(); k.anchor('bay3.tray', 1.95, 0.96, 0.1);
    k.push().move(2.55, 0.92, -0.14); deskLamp(k, P.mustard, busy, { p: 0.9, r: 4.2 }); k.pop(); k.push().move(1.45, 0.92, -0.2).turn(0.5); mug(k, Q.wine); k.move(0.14, 0, 0.04); mug(k, P.cream); k.move(-0.02, 0, 0.12); mug(k, P.teal); k.pop();
    k.push().move(1.62, 1.55, -0.375); calendar(k, 14, Q.wine); k.pop(); k.push().move(2.2, 1.45, -0.37); k.paint(P.pale).box(0.5, 0.62, 0.015); k.move(-0.08, 0.3, 0.017); k.paint(P.paper).box(0.21, 0.28, 0.002).move(0, 0.24, 0.003); scrawl(k, 0.15, 7, 0.028); k.move(0.18, -0.12, 0.003).roll(-0.08).paint({ ...P.paper, c: 0xbfd0d6 }).box(0.16, 0.2, 0.002, 0, -0.1, 0); k.pop();
    k.at(-0.9, 0, 0.92, 0.3, k => stool(k, 0.62)); k.at(1.6, 0, 0.95, -0.5, k => { stool(k, 0.62, Q.topOld); k.paint(Q.ochre).cyl(0.17, 0.05, 0, 0.62, 0, 10); });
  });
  // Lives on the sill. Has seen more aeroplanes finished than anybody.
  k.at(-293.6, 3.3, N - 0.06, 0, k => { k.paint({ c: 0x9fc0bd, m: 3 }).lathe([[0.08, 0], [0.14, 0.05], [0.155, 0.12], [0.13, 0.2], [0.1, 0.225], [0.115, 0.24]], 14, 0, 0, 0, { caps: false }); k.paint({ c: 0x4f8f92, m: 3 }).cyl(0.142, 0.002, 0, 0.165, 0, 14); k.paint(P.sand).cyl(0.1, 0.02, 0, 0.01, 0, 10); k.paint({ c: 0xd8913a, m: 0 }).push().move(0.03, 0.168, 0.02).turn(0.7).ball(0.034, 0.012, 0.012, 0, 0, 0, 7, 5).tri([-0.03, 0, 0], [-0.06, 0.002, 0.016], [-0.06, 0.002, -0.016]).pop(); k.anchor('bay3.fish', 0, 0.15, 0); });
  k.at(cx, Y, -22.55, 0, k => { stage2(k, 1.5, 0.7); k.push().move(-0.6, STAND, 0.18).turn(0.4); toolbox(k, P.mustard, 0.4); k.pop(); k.mark('bay3.work0', 0.12, STAND, -0.06, PI); });
  k.mark('bay3.work1', -291.4, Y, -32.42, PI).mark('bay3.work2', cx + 2.05, Y, cz + 0.25, -PI / 2, 'kneel');
  k.at(cx + 2.02, Y, cz - 0.75, 0.1, k => { k.paint(Q.brown).box(0.55, 0.05, 0.36); k.push().move(0.05, 0.05, -0.02); k.paint(Q.galv).cyl(0.1, 0.03, 0, 0, 0, 10); k.paint(P.brass); for (let i = 0; i < 6; i++) k.box(0.016, 0.012, 0.016, (k.rand() - 0.5) * 0.12, 0.028, (k.rand() - 0.5) * 0.12, { bottom: true }); k.pop(); });
  k.at(-286.2, Y, -29.4, -0.7, k => { rollcab(k, P.teal, 0.92); k.push().move(0.1, 0.95, 0.02).turn(0.2); papers(k, 2); k.move(-0.25, 0, 0.05); rag(k, Q.denim, 0.13); k.pop(); k.solid(0.7, 0.5, 0, 0, 0, 0.95); });
  // It has been promised to people who can see the weather coming.
  k.at(-285.75, Y, -32.4, -0.1, k => { crate(k, 0.95, 0.6, 0.62, P.pale, null); k.paint(Q.ply).box(0.95, 0.025, 0.62, 0, 0.6, 0); k.push().move(0.04, 0.625, 0.02).turn(0.16); crate(k, 0.74, 0.46, 0.5, Q.ply, null); k.paint(Q.ply).box(0.74, 0.02, 0.5, 0, 0.46, 0); k.pop(); k.paint({ c: 0x3c332a, m: 1, vary: 0 }).letters('OUTER ISLES', 0.1, 0, 0.36, 0.322, { weight: 0.017 }).letters('KEEP DRY', 0.075, -0.1, 0.18, 0.322, { weight: 0.013 }); k.solid(1.0, 0.7, 0, 0, 0, 1.1); k.anchor('bay3.crates', 0, 0.8, 0.3); });
  k.at(-286.75, Y, -32.55, 0.3, k => { sack(k); k.solid(0.5, 0.42, 0, 0, 0, 0.7); });
  k.at(-295.0, Y, -31.7, 0, k => { tyre(k, 0.24, 0.085); k.push().move(0.05, 0.17, 0.02); tyre(k, 0.24, 0.085); k.pop(); k.push().move(0.0, 0.34, 0.0); chair(k, P.sage, 0.02); k.pop(); k.solid(0.7, 0.7, 0, 0, 0, 0.8); });
  k.at(-294.4, Y, -22.6, 0.2, k => { coil(k, 0.32, 0.02, 4, P.black); });
  if (busy) k.at(-293.3, Y, -24.9, 1.2, k => { stepladder(k, 2.0, P.sage); k.solid(0.5, 0.9, 0, 0, 0, 1.6); });
}
void boatEngine; void book; void plate; void strip; void stripe; void tint;
