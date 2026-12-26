// Kit's heron. Printed in one evening on a kitchen table that rocks, out of
// the reddest plastic in the shop. Everything that makes it go can be seen.
// He was going to be a flamingo, and he still has the knees.
import { P } from '../pieces/palette.ts';
import type { Options } from '../pieces/index.ts';
import { M, Shop, TAU, circle, curve, curve3, mix, type Mesh, type Paint, type V2, type V3, type Wear } from './shop.ts';

/** Worked out standing on a table with the feet at y = 0, in millimetres. The grip is the middle of the body. */
export const BIRD = {
  grip: [-4, 60, 0] as V3, hinge: [18, 60, 0] as V3, cam: [2.6, 61.4, 12.9] as V3, post: [-16.5, 57.6, 11.9] as V3, heel: [-7, 0, 0] as V3,
  /** The end of the bill, measured from the hinge with the bird at rest. */
  tip: [63, 31, 0] as V3,
  /** Seconds at which the bill meets the table, and how long the cam takes to come round. */
  strikes: [0, 0.34, 1.76] as const, turn: 2.9,
};
const RED = P.vermilion, SANDED: Paint = { ...RED, c: 0xee7a5c }, SHADE: Paint = { ...RED, c: 0x8e2412 }, PINK: Paint = { c: 0xee9aa0, m: M.paint, vary: 0 }, HOLE: Paint = { c: 0x2a0d08, m: M.paint, vary: 0 };
const BRASS: Paint = { ...P.brass, vary: 0.04 }, STEEL: Paint = { c: 0xb9bfc0, m: M.metal, vary: 0.04 }, RIVET: Paint = { c: 0xdfe3e2, m: M.brass, vary: 0 };
const WORN = 0xefb0a6;

/** Stations along the back: x, middle, half height, half width. */
const HULL: [number, number, number, number][] = [[-41, 48.6, 0.8, 3.4], [-35, 51, 3.2, 4.8], [-27, 54, 6.8, 7.2], [-17, 57.2, 10.2, 9.4], [-6, 60.2, 12.1, 10.4], [4, 61.8, 11.6, 10.2], [10.5, 62, 9.6, 9], [13, 61.8, 8.4, 8]];
const beam = (x: number) => { for (let i = 1; i < HULL.length; i++) if (x <= HULL[i][0]) { const a = HULL[i - 1], b = HULL[i]; return mix(a[3], b[3], Math.max(0, (x - a[0]) / (b[0] - a[0]))); } return HULL[HULL.length - 1][3]; };

function body(o: Options = {}, age = 0): Mesh {
  const k = new Shop(34); k.move(-BIRD.grip[0], -BIRD.grip[1], 0);
  // Two halves, glued down the middle. The seam has been sanded, and sanding turns this plastic pale.
  const d = 0.05, half = [-Math.PI / 2 + d, -1.05, -0.62, -0.2, 0.2, 0.62, 1.05, Math.PI / 2 - d], ang = [...half, ...half.map(a => Math.PI - a).reverse()], pow = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
  const rings = HULL.map(([x, y, h, w]) => ang.map((a): V3 => [x, y + h * pow(Math.sin(a), 0.86), -w * pow(Math.cos(a), 0.7)]));
  k.paint(RED).loft(rings, { caps: true, paint: (_, i) => i === 7 || i === 15 ? SANDED : undefined });
  // Cheeks either side of the slot the neck swings in.
  const breast: V2[] = [[8, 70.6], [13, 70.4], [18, 68.6], [22, 65.2], [24, 60.8], [22.8, 56], [19, 52.6], [13, 51.6], [8, 52]];
  for (const s of [1, -1]) k.push().size(1, 1, s).paint(RED).plate(curve(breast, 2, false), 4.4, { z: 3.6, bevel: 1.9, round: true }).pop();
  k.paint(BRASS); for (const s of [1, -1]) k.push().move(18, 60, s * 8).turn(s > 0 ? 0 : Math.PI).screw(2.5, 'slot', 0.7).pop();
  // The wing on this side unscrews. Behind it is the clockwork.
  const wing: V2[] = [[10.5, 54.4], [2, 51], [-8, 49.4], [-18, 49.2], [-28, 48.8], [-40, 46], [-33.6, 50.6], [-37.6, 51.6], [-28, 55.4], [-31.4, 57.4], [-20.6, 62.2], [-13, 66.8], [-4, 70], [4, 70.6], [10.4, 68.4], [13, 63.4], [12.8, 58]];
  for (const s of [1, -1]) {
    k.push().size(1, 1, s).paint(RED);
    const lift = (p: V3): V3 => [p[0], p[1], p[2] + beam(p[0])];
    k.plate(wing, 3.2, { z: -1.6, bevel: 0.8, back: false, lift });
    // Two shallow grooves where the long feathers part.
    k.paint(SHADE); for (const g of [[[-32.6, 51.2], [-22, 53.2], [-11, 54.4]], [[-27, 56], [-18, 58.6], [-9.5, 59.6]]] as V2[][]) k.ink(curve(g, 3), 0.55, { z: 1.68, soft: 0.5, lift });
    k.paint(STEEL); for (const [x, y] of [[-29.6, 50.6], [-9, 67], [7.6, 55]] as const) k.push().move(x, y, beam(x) + 1.6).screw(1.25, 'cross', x).pop();
    k.pop();
  }
  // A window for the cam, because Wren asked what was in there.
  const [cx, cy] = BIRD.cam; k.push().move(cx, cy, 11.7).pitch(Math.PI / 2);
  k.paint(HOLE).openSky(0.4).spin([[6.9, 0.35], [1e-3, 0.35]], 16); k.paint(SHADE).spin([[6.9, 3.2], [6.9, 0.2]], 16); k.openSky(1).paint(RED).spin([[8.6, -1.4], [8.6, 2.5], [7.7, 3.2], [6.9, 3.2]], 16);
  k.pop(); k.paint(STEEL).wire([[cx + 8.2, cy, 14.1], [cx + 5.9, cy, 14.1], [cx + 5.2, cy, 13.4]], 0.55, 5);
  // The post it winds by: square, brass, five millimetres. The same five millimetres as a key they both know.
  const [px, py, pz] = BIRD.post; k.push().move(px, py, pz).pitch(Math.PI / 2).paint(BRASS).spin([[5, -0.6], [5, 0.4], [4.2, 0.9], [3.2, 0.9]], 12); k.block(4.8, 7.4, 4.8, 0, 0.4, 0, { r: 0.6, b: 0.7, n: 1, base: false }); k.pop();
  // Legs. Bolted through the knee so they stop doing what they did.
  for (const s of [1, -1]) {
    const z = s * 6.1, brass = age > 0 && s > 0, knee: V3 = [-8.4, 28.6, z], foot: V3 = [-1.6, 1.6, z];
    k.paint(RED).tube([[1.4, 55, z * 0.86], [-1.2, 48, z * 0.94], [-3.8, 41.4, z]], t => mix(5.4, 2.3, t ** 0.8), 8);
    if (brass) {
      // One of them went down a grating. This one is eighth-inch rod and it will outlast the bird.
      k.paint(BRASS).wire([[-3.2, 43, z], knee, foot], 1.5, 8).push().move(-3.4, 0, z).spin([[1e-3, 38.6], [2.6, 38.7], [2.9, 39.6], [2.9, 42.8], [2.4, 43.6], [1e-3, 43.6]], 10).pop();
      k.push().move(...knee).ball(2.5, 2.1, 2.3, 0, 0, 0, 9, 6).pop(); k.push().move(foot[0], 2.2, z).ball(2.6, 1.1, 2.4, 0, 0, 0, 9, 4).pop();
    } else {
      k.tube([[-3.2, 43, z], knee], t => mix(2.4, 2.1, t), 7).tube([knee, foot], t => mix(2.1, 2, t), 7);
      k.paint(PINK).push().move(knee[0], knee[1], z).pitch(Math.PI / 2).spin([[1e-3, -3.5], [3.2, -3.3], [4.8, -1.4], [4.8, 1.4], [3.2, 3.3], [1e-3, 3.5]], 12).pop();
      k.paint(STEEL).push().move(knee[0], knee[1], z + s * 3.3).turn(s > 0 ? 0 : Math.PI).screw(1.9, 'hex').pop();
    }
    // Webbed, which no heron is.
    const web: V2[] = [[-7.4, 0.9], [-7.4, -0.9], [-1.6, -2.4], [8.6, -5.6], [13.2, -7], [14.2, -5.9], [12.4, -2.6], [16.4, -0.9], [17, 0], [16.4, 0.9], [12.4, 2.6], [14.2, 5.9], [13.2, 7], [8.6, 5.6], [-1.6, 2.4]];
    const filed = s > 0 && !brass;
    k.push().move(0, 0, z * 1.12).pitch(-Math.PI / 2).paint(brass ? BRASS : RED).plate(web, brass ? 1.1 : 2.1, { z: 0, bevel: brass ? 0.3 : 0.7, round: true, edge: filed ? SANDED : undefined });
    if (filed) { k.paint(SANDED); k.fill([[2, -4.05], [8.8, -5.9], [13, -7.1], [13.9, -6], [12, -2.8], [6, -1.6]], 2.16); k.paint({ ...SANDED, c: 0xd9583c }); for (let i = 0; i < 5; i++) k.ink([[4.2 + i * 1.7 + k.rand(), -4.4 - i * 0.36], [5.4 + i * 1.7, -2.2 - i * 0.2]], 0.22, { z: 2.24 }); }
    k.paint(brass ? BRASS : SHADE); if (!brass) for (const y of [-1, 1]) k.ink([[1, y * 1], [11, y * 4.6]], 0.4, { z: 2.3 });
    k.pop();
  }
  k.anchor('post', px, py, pz + 7).anchor('grip2', px, py, pz + 12).anchor('neck', ...BIRD.hinge).anchor('cam', ...BIRD.cam).anchor('back', -4, 73, 0).anchor('heel', ...BIRD.heel);
  const at = (x: number, y: number, z: number): V3 => [x - BIRD.grip[0], y - BIRD.grip[1], z], w = Math.min(1, age / 30);
  const marks: Wear[] = age ? [{ at: at(-8, 68, 12), r: [19, 13, 9], c: WORN, k: 0.7 + 0.3 * w }, { at: at(-12, 59, -15), r: [13 + 6 * w, 10 + 4 * w, 9], c: WORN, k: 0.78 + 0.22 * w }, { at: at(-8, 66, -12), r: [18, 11, 9], c: WORN, k: 0.5 + 0.4 * w }, { at: at(-4, 74, 0), r: [22, 8, 11], c: WORN, k: 0.7 * w + 0.2 }, { at: at(-39, 48, 0), r: 9, c: 0xf0b8a8, k: 0.8 }, { at: at(4, 61, 15), r: [11, 11, 4], c: WORN, k: 0.7 }] : [];
  return k.finish({ layers: 1.25, stand: true, rest: [2 - BIRD.grip[0], -BIRD.grip[1], 0], cell: 1.7, wear: marks });
}

/** Everything above the hinge, turning about Z. At rest he is looking for something in the water. */
function neck(age = 0): Mesh {
  const k = new Shop(35);
  const S: [number, number, number, number][] = [[0.6, 0, 4.9, 3.1], [3.6, 6, 4.6, 3.1], [6.6, 13, 4.1, 3], [6.2, 20.4, 3.6, 2.9], [2.4, 27, 3.3, 2.8], [-1.6, 33, 3.2, 2.8], [-1.6, 39, 3.3, 2.9], [2.6, 44.4, 3.9, 3.2], [8.4, 47.4, 4.7, 3.7], [14.4, 47.4, 4.7, 3.7], [19.4, 45.6, 3.6, 3], [23.4, 43.8, 2.5, 2.2]];
  const path = curve3(S.map(([x, y]) => [x, y, 0]), 2), size = curve3(S.map(([, , a, b]) => [a, b, 0]), 2);
  const rings = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: V2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return Array.from({ length: 9 }, (_, j): V3 => { const t = j / 9 * TAU + TAU / 18, u = Math.sin(t) * size[i][0], w = -Math.cos(t) * size[i][1]; return [p[0] + n[0] * u, p[1] + n[1] * u, w]; }); });
  k.paint(RED).loft(rings, { caps: true });
  k.push().pitch(Math.PI / 2).spin([[4.2, -3.2], [5, -2.4], [5, 2.4], [4.2, 3.2]], 14).pop();
  // The bill. Straight, plain and much too long, with a pale end from the kitchen table.
  const [tx, ty] = BIRD.tip, bx = 21, by = 44.9, n = 6, dx = (tx - bx), dy = (ty - by), L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  const bill = Array.from({ length: n + 1 }, (_, i) => { const t = [0, 0.18, 0.45, 0.75, 0.9, 0.975, 1][i], a = [2.7, 2.35, 1.75, 1.15, 0.85, 0.65, 0.3][i], b = [2.4, 2, 1.45, 0.98, 0.75, 0.6, 0.25][i]; return Array.from({ length: 8 }, (_, j): V3 => { const q = j / 8 * TAU, u = Math.sin(q) * a, w = -Math.cos(q) * b; return [bx + dx * t + nx * u, by + dy * t + ny * u, w]; }); });
  k.loft(bill, { caps: 'last', paint: r => r >= 4 ? SANDED : undefined });
  k.paint(SHADE); for (const s of [1, -1]) k.tube([[23, 44, s * 2.05], [52, 34.5, s * 1.1]], 0.26, 3);
  // Two long plumes off the back of the head. One of them has already met a pocket.
  k.paint(RED).tube(curve3([[9, 50.6, 0.9], [1, 50.8, 1.1], [-8, 47.6, 1.3], [-16.5, 42, 1.4]], 2), t => mix(1.7, 0.4, t), 5);
  if (age < 30) k.tube(curve3([[8, 50.4, -0.9], [0, 49.6, -1.2], [-7, 45.8, -1.6], [-11.6, 41.4, -1.9]], 2), t => mix(1.6, 0.45, t), 5); else k.tube([[8, 50.4, -0.9], [2, 50, -1.2]], t => mix(1.6, 1.2, t), 6);
  // His eyes are flush rivets.
  for (const s of [1, -1]) k.push().move(12.6, 48.7, s * 3.55).turn(s > 0 ? 0 : Math.PI).paint({ c: 0x1a0c0a, m: M.paint, vary: 0 }).plate(circle(2.4, 10), 0.6, { z: -0.2, back: false }).paint(RIVET).push().move(0, 0, 0.3).screw(1.5, 'rivet').pop().pop();
  if (age >= 30) { k.paint(BRASS); for (let i = 0; i < 5; i++) { const y = 21 + i * 1.5; k.push().move(5.4 - i * 0.75, y + 1, 0).pitch(Math.PI / 2).roll(0).turn(0.45).torus(3.5, 0.5, 0, 0, 0, 12, 5).pop(); } }
  k.anchor('tip', ...BIRD.tip).anchor('head', 12, 49, 0);
  const w = age / 30, marks: Wear[] = age ? [{ at: [8, 52, 0], r: [12, 6, 8], c: WORN, k: 0.6 + 0.35 * w }, { at: [6, 14, 4], r: [6, 12, 4], c: WORN, k: 0.55 * w + 0.2 }, { at: [6, 14, -4], r: [6, 12, 4], c: WORN, k: 0.55 * w + 0.2 }, { at: [63, 31, 0], r: 22, c: 0xf0c0b0, k: 0.75 }] : [];
  return k.finish({ layers: 1.25, cell: 1.5, wear: marks });
}

/** A brass snail with three drops in it. Two small ones close together, then a long climb and a cliff. */
export function heronCam(): Mesh {
  const k = new Shop(36), at = BIRD.strikes.map(t => t / BIRD.turn * TAU), rim: V2[] = [];
  const legs: [number, number, number, number][] = [[at[0], at[1], 3.9, 5], [at[1], at[2], 3.7, 6.2], [at[2], TAU, 3.2, 5]];
  for (const [a, b, lo, hi] of legs) { const n = Math.max(4, Math.round((b - a) / 0.32)); for (let i = 0; i <= n; i++) { const t = i / n, q = -mix(a + 0.02, b - 0.02, t), r = mix(lo, hi, t ** 0.8); rim.push([r * Math.cos(q), r * Math.sin(q)]); } }
  k.paint(BRASS).plate(rim.reverse(), 1.3, { z: 0, back: false, holes: [0, 1, 2, 3, 4].map(i => circle(0.62, 6, 2.45 * Math.cos(i * TAU / 5), 2.45 * Math.sin(i * TAU / 5))) });
  k.paint(STEEL).push().move(0, 0, 1.2).screw(1.5, 'slot', 0.3).pop();
  return k.finish({ rest: [0, 0, 0], shade: 0.4 });
}
/** A butterfly filed out of brass plate, pushed on a square post. Axis along Z, sitting on the bird's side. */
export function heronKey(): Mesh {
  const k = new Shop(37);
  k.push().pitch(Math.PI / 2).paint(BRASS).spin([[1e-3, 1.6], [3.8, 1.8], [3.8, 7.4], [1.7, 9.4], [1.7, 11]], 12);
  const ear = curve([[1.4, 8.4], [4.8, 7.4], [9.2, 8.2], [12.6, 11.8], [12.4, 16.4], [8.8, 19.2], [4.6, 17.8], [1.9, 14.4]], 2, false), bow = [...ear, ...ear.map(([x, y]): V2 => [-x, y]).reverse()];
  k.pitch(0).paint(BRASS).plate(bow, 2.2, { bevel: 0.7, round: true, holes: [circle(2.4, 9, 7.8, 13.2), circle(2.4, 9, -7.8, 13.2)] }).pop();
  k.anchor('grip', 0, 0, 13);
  return k.finish({ rest: [0, 0, 0], cell: 0.9 });
}
export const heron = (o?: Options): Mesh => body(o);
export const heronNeck = (): Mesh => neck();
const years = (o?: Options) => Number(o?.years ?? 18);
/** Eighteen years on, or thirty. */
export const heronOld = (o?: Options): Mesh => body(o, years(o));
export const heronOldNeck = (o?: Options): Mesh => neck(years(o));
