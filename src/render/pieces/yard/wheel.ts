// The queue. It used to go round at Easter with children in it. The works had
// it for the price of the scrap, took the seats off, and has never once
// managed to get more than three jobs on it. It only turns the one way.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, disc, plate, rod, slab2, tag } from './bits.ts';
import { hallFills } from './frame.ts';
import { hallShade, settle } from './light.ts';
import { Y, num } from './plan.ts';

/** The axle, in yard coordinates and metres above the floor. The face looks south, over the bed. */
export const WHEEL = { x: -290.2, y: 2.16, z: -5.5, r: 1.5, half: 0.23 } as const;
const PI = Math.PI, cream: Paint = { c: 0xcdbd95, m: M.metal, vary: 0.07 }, teal: Paint = { c: 0x3c6863, m: M.metal, vary: 0.05 }, blue: Paint = { c: 0x33585a, m: M.metal, vary: 0.05 };

/** Turns on Z, clockwise from the front, a third at a time. Origin on the axle, front +Z. Whoever is at the bottom is next. opt.load: how many of the three are full. */
export function fixtureWheel(o?: Options): Mesh {
  const k = new Kit(3303), R = WHEEL.r, load = num(o, 'load', 2, 0, 3); k.openSky(0.7);
  k.paint(P.steel).push().pitch(PI / 2).cyl(0.05, 1.12, 0, -0.56, 0, 9).pop(); k.paint(teal).push().pitch(PI / 2).cyl(0.15, WHEEL.half * 2 + 0.1, 0, -WHEEL.half - 0.05, 0, 12).pop();
  for (const e of [1, -1]) {
    k.paint(teal).torus(R, 0.036, 0, 0, e * WHEEL.half, 30, 4); k.paint(blue).torus(0.62, 0.016, 0, 0, e * WHEEL.half, 18, 3);
    for (let i = 0; i < 6; i++) { k.push().move(0, 0, e * WHEEL.half).roll(i * PI / 3 + PI / 6); k.paint(i % 2 ? cream : { ...cream, c: 0xc0ad84 }).box(0.075, R - 0.15, 0.03, 0, 0.13, 0, { top: true, bottom: true }); k.paint(P.iron); const a = PI / 6; rod(k, [0, 0.62, 0], [Math.sin(a) * R, Math.cos(a) * R, 0], 0.008, 3); rod(k, [Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0], [0, R, 0], 0.008, 3); k.pop(); }
  }
  k.paint(cream); for (let i = 0; i < 6; i++) k.push().roll(i * PI / 3 + PI / 6).box(0.05, 0.05, WHEEL.half * 2, 0, R - 0.025, 0).pop();
  // Eighteen sockets. One bulb has outlived the fair.
  for (let i = 0; i < 18; i++) { k.push().roll((i + 0.5) * PI / 9).move(0, R, WHEEL.half + 0.035); if (i === 13) k.paint({ ...P.lamp, glow: 0.5 }).ball(0.032, 0.032, 0.032, 0, 0, 0.045, 7, 5); k.paint(P.black).box(0.044, 0.044, 0.035, 0, -0.022, 0.01); k.pop(); }
  for (let i = 0; i < 3; i++) {
    k.push().roll(i * 2 * PI / 3); // round to its place, and then everything is drawn as if it were at the bottom
    k.paint(cream).box(1.3, 0.07, 0.34, 0, -1.08, 0); k.paint(teal); for (const s of [-1, 1]) { for (const z of [-1, 1]) k.beam([s * 0.6, -1.05, z * 0.16], [s * 0.36, -R + 0.03, z * WHEEL.half], 0.05, 0.03); for (const z of [-1, 1]) k.box(0.08, 0.24, 0.03, s * 0.47, -1.01, z * 0.13); } k.paint({ c: 0x6b4a34, m: M.cloth, vary: 0.08 }); for (const s of [-1, 1]) for (const z of [-1, 1]) k.box(0.1, 0.17, 0.045, s * 0.47, -1.01, z * 0.095, { bottom: true });
    if (i < load) {
      if (i === 0) { for (let j = 0; j < 4; j++) k.paint({ ...Q.spruce, vary: 0.07 }).box(0.698, 0.2, 0.085, -1.05 + j * 0.7, -1.0, 0); k.paint(P.pale).box(1.7, 0.02, 0.12, 0, -0.8, 0); k.paint({ c: 0x4a3320, m: 0, vary: 0 }); for (let j = 0; j < 9; j++) k.box(0.02, 0.02, 0.002, -1.1 + j * 0.27, -0.91, 0.0425); }
      else for (const [y, z, c] of [[-0.985, 0.03, Q.ply], [-0.93, -0.03, Q.spruce], [-0.87, 0.02, Q.ply]] as const) { k.paint({ ...c, vary: 0.1 }).box(2.5 + z * 3, 0.045, 0.1, z * 4, y - 0.02, z * 0.4); } // three struts, tied together so that they won't argue
      k.paint(Q.brown); for (const s of [-0.24, 0.24]) k.box(0.035, i ? 0.19 : 0.215, i ? 0.13 : 0.095, s, i ? -1.01 : -1.005, 0, { bottom: true }); k.push().move(i ? 0.9 : -1.12, i ? -0.9 : -0.86, 0.07); tag(k, i ? { ...P.paper, c: 0xc9d0c4 } : undefined, 1.7); k.pop();
    } else { k.paint(P.rope).sag([-0.47, -0.86, 0.1], [0.47, -0.86, 0.1], 0.16, 0.009, 6, 3); }
    // Its number, where the child used to look for it.
    k.push().move(0, -1.285, WHEEL.half + 0.03); k.paint({ c: 0xd8caa2, m: M.paint, vary: 0.03 }).push().pitch(PI / 2); disc(k, 0.19, 0, 0, 0, 16); k.pop(); k.paint({ c: 0x6a3a2c, m: M.paint, vary: 0 }).torus(0.19, 0.012, 0, 0, 0, 16, 3).letters(String(i + 1), 0.23, 0, -0.115, 0.004, { weight: 0.042 }); k.pop();
    k.pop();
  }
  // Twelve teeth, all leaning the same way, and a star on the boss. Somebody began to touch the star up with what was left from the mail plane.
  slab2(k.paint({ ...P.steel, c: 0x7d837f }), Array.from({ length: 24 }, (_, i): V2 => { const a = Math.floor(i / 2) * PI / 6 + (i % 2 ? 0.08 : 0), q = i % 2 ? 0.25 : 0.33; return [Math.cos(a) * q, Math.sin(a) * q]; }), WHEEL.half + 0.09, 0.04);
  const star = (r: number, z: number, n = 10) => plate(k, Array.from({ length: n }, (_, i): V2 => { const a = i * PI / 5 + PI / 2, q = i % 2 ? r * 0.42 : r; return [Math.cos(a) * q, Math.sin(a) * q]; }), z); k.paint({ c: 0xc39b48, m: M.metal, vary: 0.02 }); star(0.235, WHEEL.half + 0.134); k.paint({ c: 0x80574a, m: M.paint, vary: 0.02 }); star(0.13, WHEEL.half + 0.137);
  const at = (a: number, r: number): V3 => [Math.sin(a) * r, -Math.cos(a) * r, 0]; for (let i = 0; i < 3; i++) k.anchor(`fixture.cradle${i + 1}`, ...at(-i * 2 * PI / 3, 0.9));
  return settle(k.build(), { fills: hallFills(o), dim: hallShade });
}
/** What holds it up, which has never moved. Drawn with the machine. */
export function wheelStand(k: Kit) {
  k.at(WHEEL.x, Y, WHEEL.z, 0, k => {
    for (const e of [1, -1]) { const z = e * 0.45; k.paint(cream); for (const s of [-1, 1]) { k.beam([s * 0.05, WHEEL.y, z], [s * 1.12, 0.04, z], 0.13, 0.06); k.box(0.38, 0.045, 0.24, s * 1.14, 0, z); } k.beam([-0.7, 0.86, z - e * 0.045], [0.7, 0.86, z - e * 0.045], 0.09, 0.035); k.paint(teal).box(0.22, 0.24, 0.1, 0, WHEEL.y - 0.12, z); k.paint(P.brass).cyl(0.022, 0.05, 0, WHEEL.y + 0.12, z, 6); }
    k.paint(cream); for (const s of [-1, 1]) k.box(0.09, 0.05, 0.84, s * 1.14, 0.045, 0);
    // The pawl, and the string that lifts it. There is another string, that doesn't.
    k.paint(P.steel).beam([0.36, WHEEL.y - 0.62, 0.36], [0.2, WHEEL.y - 0.26, 0.36], 0.035, 0.05); k.paint(P.rope); rod(k, [0.34, WHEEL.y - 0.6, 0.37], [0.4, 1.12, 0.52], 0.006, 3); rod(k, [-0.62, 1.2, 0.5], [-0.62, 0.95, 0.5], 0.006, 3); k.paint(P.mustard).ball(0.035, 0.045, 0.035, 0.4, 1.09, 0.52, 7, 5); k.paint(P.sage).ball(0.035, 0.045, 0.035, -0.62, 0.92, 0.5, 7, 5);
    k.solid(2.7, 1.15, 0, 0, 0, 3.7);
  });
  k.anchor('fixture.axle', WHEEL.x, Y + WHEEL.y, WHEEL.z).anchor('fixture.queue', WHEEL.x, Y + WHEEL.y - 0.9, WHEEL.z + 0.1).anchor('fixture.pawl', WHEEL.x + 0.4, Y + 1.09, WHEEL.z + 0.52);
}
