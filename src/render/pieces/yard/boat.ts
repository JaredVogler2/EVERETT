// The Otherwise. Nineteen feet of somebody's second best idea, and the last
// way across when the ferry has gone. Seats four. Three of them are wet.
import { Kit, M, type Mesh, type Paint, type V3 } from '../../kit.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, coil, dip, hash, lantern, mark2, pipe, rod, tint } from './bits.ts';
import { flag, num } from './plan.ts';

const { PI } = Math, FLOOR = 0.28;
/** Stations, stern to stem: where, how wide at the rail, how high the rail, how deep the keel. */
const LINES = [[-3.0, 0.84, 0.86, -0.12], [-2.2, 0.98, 0.79, -0.3], [-1.2, 1.07, 0.75, -0.36], [0, 1.1, 0.74, -0.38], [1.2, 1.0, 0.8, -0.36], [2.2, 0.72, 0.93, -0.28], [2.8, 0.4, 1.06, -0.1], [3.2, 0.03, 1.2, 0.2]] as const;
/** How far out the rail is at x, and how high. */
const rail = (x: number): [number, number] => { for (let i = 0; i + 1 < LINES.length; i++) { const a = LINES[i], b = LINES[i + 1]; if (x <= b[0]) { const t = Math.max(0, (x - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; } } return [0.03, 1.2]; };

/** Own origin on the waterline, front +X. South side is where you get in. */
export function launchBoat(o?: Options): Mesh {
  const k = new Kit(1908), lit = num(o, 'lit', 1, 0, 1) > 0, load = flag(o, 'crates', true); k.ground(-0.05, 0.7, 0.62);
  const side: Paint = { c: 0xcbbf9f, m: M.paint, vary: 0.04 }, strake: Paint = { c: 0x2f4a47, m: M.paint, vary: 0.05 }, foul: Paint = { c: 0x4c3a33, m: M.paint, vary: 0.06 }, wood: Paint = { ...P.pale, c: 0xa88a5e, vary: 0.1 };
  // Planking, outside and in.
  const outer = LINES.map(([x, b, s, d]): V3[] => { const half: [number, number][] = [[b, s], [b * 0.985, s - 0.15], [b * 0.93, 0.32 * Math.min(1, s)], [b * 0.8, 0.04], [b * 0.42, d * 0.7]]; return [...half.map(([z, y]): V3 => [x, y, z]), [x, d, 0], ...half.reverse().map(([z, y]): V3 => [x, y, -z])]; });
  const shade = [strake, side, tint(side, 0x9c8f70, 0.35), foul, foul, foul, foul, tint(side, 0x9c8f70, 0.3), side, strake]; k.paint(side).skin(outer, { closed: false, paint: (_, p) => shade[p] ?? side });
  const inner = (e: number) => LINES.slice(0, 7).map(([x, b, s]): V3[] => [[x + (x < -2.9 ? 0.05 : 0), FLOOR - 0.06, e * b * 0.82], [x + (x < -2.9 ? 0.05 : 0), s - 0.02, e * (b - 0.06)], [x, s + 0.004, e * b]]); k.paint({ ...wood, c: 0x7d6a4c }).skin(inner(1), { closed: false }).skin([...inner(-1)].reverse(), { closed: false });
  dip(k.paint(strake)).fan([...outer[0]].reverse()); k.paint({ ...wood, c: 0x7d6a4c }).push().move(-2.95, 0, 0).quad([0, 0.2, 0.7], [0, 0.2, -0.7], [0, 0.85, -0.8], [0, 0.85, 0.8]).pop();
  k.paint({ ...P.timber, c: 0x6d4f35, vary: 0.05 }); for (const e of [1, -1]) k.tube(LINES.map(([x, b, s]): V3 => [x, s + 0.01, e * b]), 0.036, 5, false); k.beam([-3.0, 0.87, -0.86], [-3.0, 0.87, 0.86], 0.07, 0.05); k.beam([3.2, -0.1, 0], [3.24, 1.3, 0], 0.07, 0.09);
  k.paint({ ...wood, c: 0x6f5b40, vary: 0.08 }); for (const x of [-2.2, -1.2, 0, 1.2, 2.1]) for (const e of [1, -1]) { const [b, s] = rail(x); k.beam([x, FLOOR - 0.04, e * (b * 0.82 - 0.02)], [x, s - 0.02, e * (b - 0.07)], 0.05, 0.035); }
  k.paint({ ...wood, vary: 0.12 }).boards(4.3, 1.62, -0.75, FLOOR, 0, { board: 0.2, gap: 0.012, thick: 0.03 }).boards(0.78, 1.18, 1.8, FLOOR, 0, { board: 0.2, gap: 0.012, thick: 0.03 }); k.paint({ c: 0x2c2a26, m: M.ground, vary: 0 }).quad([-2.95, FLOOR - 0.035, 0.85], [2.4, FLOOR - 0.035, 0.6], [2.4, FLOOR - 0.035, -0.6], [-2.95, FLOOR - 0.035, -0.85]);
  k.paint({ ...wood, c: 0x8f7450 }); dip(k).fan([[2.12, 0.9, 0.7], [2.8, 1.03, 0.36], [3.18, 1.16, 0], [2.8, 1.03, -0.36], [2.12, 0.9, -0.7]]); k.box(0.05, 0.12, 1.36, 2.13, 0.79, 0); k.paint({ ...wood, c: 0x5b4a35 }).quad([2.16, FLOOR - 0.04, 0.6], [2.16, FLOOR - 0.04, -0.6], [2.16, 0.86, -0.68], [2.16, 0.86, 0.68]); k.paint(P.iron).box(0.1, 0.09, 0.05, 2.62, 1.0, 0.0).box(0.05, 0.03, 0.24, 2.62, 1.08, 0);
  // Helm. He steers with his hip when he needs both hands.
  k.paint(wood).box(0.42, 0.04, 1.62, -2.68, 0.7, 0); for (const z of [-0.6, 0.6]) k.box(0.3, 0.38, 0.04, -2.7, 0.3, z); k.paint(P.timber).box(0.3, 0.72, 0.05, -3.2, -0.05, 0); k.beam([-3.22, 0.92, 0.0], [-2.1, 1.04, 0.12], 0.045, 0.05); k.paint(P.rope); for (let i = 0; i < 3; i++) k.push().move(-2.28 + i * 0.035, 1.02 + i * 0.004, 0.1 + i * 0.004).turn(PI / 2).torus(0.03, 0.008, 0, 0, 0, 7, 3).pop();
  // The engine lives in a box. The exhaust has a soup tin on it, for the rain.
  k.at(-1.5, FLOOR, -0.06, 0, k => { k.paint({ ...P.teal, c: 0x47635f, vary: 0.03 }).soft(0.78, 0.46, 0.6, 0, 0, 0, 0.03); k.paint({ ...P.teal, c: 0x3c5552 }).box(0.84, 0.05, 0.66, 0, 0.46, 0); k.paint(P.brass).cyl(0.03, 0.06, 0.2, 0.51, 0.1, 7); k.paint({ c: 0x55463e, m: M.metal, vary: 0.05 }); rod(k, [-0.28, 0.5, -0.2], [-0.28, 0.98, -0.2], 0.035, 7); k.paint(P.alloy).push().move(-0.28, 0.97, -0.2).roll(0.35).cyl(0.045, 0.11, 0, 0, 0, 9).pop(); k.paint(P.iron).box(0.5, 0.02, 0.02, 0, 0.28, 0.305); k.paint(P.cream).lathe([[0.034, 0], [0.04, 0.085], [0.034, 0.085], [0.033, 0.03]], 8, -0.06, 0.51, 0.08, { caps: false }); k.solid(0.84, 0.66, 0, 0, 0, 0.55); });
  // Four places. The one in the middle has an umbrella tied to it.
  k.paint({ ...wood, c: 0x8f7450, vary: 0.05 }).box(1.12, 0.05, 0.36, -0.42, 0.66, -0.78).box(1.1, 0.36, 0.04, -0.42, 0.3, -0.64); k.box(0.34, 0.05, 1.7, 1.42, 0.68, 0); for (const z of [-0.45, 0.45]) k.box(0.05, 0.4, 0.05, 1.42, 0.28, z); k.box(0.44, 0.4, 0.48, 0.42, FLOOR, 0);
  k.paint({ c: 0x6e7f86, m: M.glass, vary: 0 }); for (const [x, y, z, a, b] of [[-0.6, 0.7125, -0.8, 0.3, 0.1], [1.42, 0.7325, -0.46, 0.13, 0.2], [1.4, 0.7325, 0.4, 0.12, 0.24]] as const) dip(k).fan(Array.from({ length: 9 }, (_, i): V3 => { const t = -i * 0.698, q = 1 + Math.sin(i * 2.6) * 0.18; return [x + Math.cos(t) * a * q, y, z + Math.sin(t) * b * q]; })); // the river, in instalments
  k.paint({ ...Q.linen, c: 0x9a8a6a }).soft(0.4, 0.06, 0.42, 0.42, 0.68, 0, 0.02); const up: V3 = [0.12, 2.12, -0.05];
  k.paint(P.pale); rod(k, [0.16, FLOOR + 0.05, -0.27], up, 0.013, 5); k.paint(P.rope); for (const y of [0.42, 0.6]) k.push().move(0.16, y, -0.25).pitch(PI / 2).torus(0.03, 0.007, 0, 0, 0, 6, 3).pop();
  k.push().move(...up).roll(-0.2).pitch(0.06); for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = (i + 1) * PI / 4, R = 0.66, p = (t: number, r: number, y: number): V3 => [Math.cos(t) * r, y, Math.sin(t) * r]; k.paint({ ...(i === 3 ? Q.sageCloth : { c: 0x3b4144, m: M.cloth }), vary: 0.04 }); k.sheet(p(b, R * 0.55, 0.0), p(a, R * 0.55, 0.0), p(a, 0.01, 0.13), p(b, 0.01, 0.13)); k.sheet(p(b, R, -0.21), p(a, R, -0.21), p(a, R * 0.55, 0.0), p(b, R * 0.55, 0.0)); if (i % 2) { k.paint(P.steel); rod(k, [0, -0.2, 0], p(a, R * 0.52, -0.01), 0.004, 3); } } k.paint(P.pale); rod(k, [0, 0.12, 0], [0, 0.2, 0], 0.01, 4); k.pop();
  // One life jacket. It is the old sort, with cork in it, and it has been sat on.
  k.at(-2.42, 0.745, 0.5, 0.5, k => { k.paint({ c: 0xb59a6b, m: M.cloth, vary: 0.08 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.soft(0.17, 0.07, 0.115, s * 0.1, 0.01, -0.13 + i * 0.125, 0.02); k.paint({ ...P.paper, c: 0xd8cdb0 }); for (const z of [-0.07, 0.06]) k.box(0.4, 0.012, 0.028, 0, 0.076, z); k.paint(P.rope); rod(k, [0, 0.085, 0.06], [0.06, 0.085, 0.2], 0.006, 3); });
  if (load) crates(k);
  // Lamp, line, and two tyres off something quicker.
  k.paint(P.iron); pipe(k, [[2.3, 0.85, 0.0], [2.3, 1.78, 0], [2.36, 1.88, 0], [2.5, 1.9, 0]], 0.018, 5); k.push().move(2.5, 1.5, 0); lantern(k, lit, { r: 9, p: 0.95, name: 'launch' }); k.pop(); k.anchor('launch.lamp', 2.5, 1.66, 0);
  k.paint(P.iron).box(0.07, 0.05, 0.05, -2.45, 0.84, 0.93).box(0.22, 0.03, 0.035, -2.45, 0.89, 0.93); k.push().move(-2.0, 0.31, 0.62); coil(k, 0.15, 0.016, 3, P.rope); k.pop(); k.anchor('launch.line', -2.45, 0.9, 0.93).anchor('launch.tiller', -2.14, 1.05, 0.12);
  for (const x of [-1.75, 1.15]) { const [b] = rail(x); k.paint({ c: 0x45413c, m: P.rubber.m, vary: 0.1 }).push().move(x, 0.44, b + 0.05).torus(0.19, 0.065, 0, 0, 0, 10, 5).pop(); k.paint(P.rope); rod(k, [x, 0.62, b + 0.05], [x, 0.8, b - 0.02], 0.009, 3); }
  // Her name, on what is left of the good paint.
  k.push().move(-3.004, 0.47, 0).turn(-PI / 2); k.paint({ c: 0xe0d2a6, m: M.paint, vary: 0 }).letters('OTHER', 0.16, -0.4, 0, 0.002, { weight: 0.026, track: 0.28 }).letters('WISE', 0.16, 0.38, 0, 0.002, { weight: 0.026, track: 0.28 }); k.pop();
  places(k); return k.build();
}
/** Low in the water. Two of them are also the way down. */
function crates(k: Kit) {
  const one = (x: number, y: number, z: number, w: number, h: number, d: number, i: number) => { const c: Paint = { ...P.pale, c: [0xb3935f, 0xa5855a, 0xbd9d6b][i % 3], vary: 0.07 }; k.paint(c).box(w, h, d, x, y, z); k.paint({ ...c, c: 0x8c6f48 }); for (const s of [-1, 1]) for (const e of [-1, 1]) k.box(w + 0.016, 0.055, d + 0.016, x, y + (e > 0 ? h - 0.07 : 0.015), z); void i; };
  one(-0.5, FLOOR, 0.75, 0.66, 0.6, 0.5, 0); one(-0.48, FLOOR + 0.6, 0.78, 0.58, 0.5, 0.42, 1); one(-0.52, FLOOR, 0.33, 0.6, 0.58, 0.3, 2); one(1.92, FLOOR, 0.28, 0.4, 0.42, 0.5, 1); one(1.95, FLOOR, -0.26, 0.38, 0.34, 0.46, 0); one(1.94, FLOOR + 0.42, 0.2, 0.34, 0.24, 0.4, 2);
  k.push().move(-0.48, FLOOR + 0.86, 0.997).roll(PI); k.paint({ c: 0x3d3630, m: M.wood, vary: 0 }).letters('THIS WAY UP', 0.062, 0, 0.02, 0, { weight: 0.01 }); mark2(k, [-0.2, -0.09], [-0.2, -0.015], 0.012); mark2(k, [-0.23, -0.045], [-0.2, -0.012], 0.012); mark2(k, [-0.17, -0.045], [-0.2, -0.012], 0.012); k.pop(); void hash;
}
function places(k: Kit) {
  k.floor(5.3, 1.7, -0.3, FLOOR, 0);
  // Down from a high pier over the crates, or across from a low one over the rail.
  k.at(-0.5, 0, 0.88, -PI / 2, k => k.floor(1.66, 0.62, 0, FLOOR + 0.08, 0, 1.95)); k.floor(0.8, 0.62, 0.72, 0.74, 1.13).floor(0.8, 0.26, 0.72, 0.5, 0.7);
  for (let i = 0; i < 6; i++) { const a = LINES[i], b = LINES[i + 1], x = (a[0] + b[0]) / 2, w = b[0] - a[0]; k.solid(w, 0.12, x, -(a[1] + b[1]) / 2, 0, 0.92); if (i !== 2 && i !== 3) k.solid(w, 0.12, x, (a[1] + b[1]) / 2, 0, 0.92); } k.solid(0.75, 0.12, -0.92, 1.08, 0, 0.92).solid(0.12, 1.7, -3.0, 0, 0, 0.92).solid(0.1, 1.5, 2.2, 0, 0, 1.1);
  k.mark('launch.helm', -2.62, FLOOR, -0.36, PI / 2 - 0.2, 'sit', 0.44).mark('launch.seat0', -0.62, FLOOR, -0.76, 0.1, 'sit', 0.4).mark('launch.seat1', 0.42, FLOOR, 0, PI / 2, 'sit', 0.46).mark('launch.seat2', 1.42, FLOOR, -0.45, -PI / 2, 'sit', 0.42).mark('launch.seat3', 1.42, FLOOR, 0.45, -PI / 2, 'sit', 0.42).mark('launch.step', 0.72, 0.5, 0.7, 0).mark('launch.aft', -1.62, FLOOR, 0.62, PI / 2);
  k.zone('launch', 6, 2.2, 2.1, 0, 0, 0, 1, 'wood');
}
