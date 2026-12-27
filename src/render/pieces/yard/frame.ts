// The big room itself. Timber trusses stand on timber posts, one long iron
// girder carries their middles so nothing has to stand in the way of a wing,
// and the light comes in wherever somebody could afford glass.
import { Kit, type Mesh, type V3 } from '../../kit.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, bars, blot, hash, mix, panel, pendant, rod, sheeted, stripe, tint, weed, type Rect } from './bits.ts';
import { HALL_EYES, fillOf, hallShade, settle } from './light.ts';
import { DOOR, FRAMES, H, HOLES, LINE, MONITOR, OFFICE, RIDGE, ROOFLIGHTS, Y, fourUse, num, slopeAt, type Hole } from './plan.ts';

const T = 0.22, ROOF_DROP = .12, CHORD = 8.32, HALF = (H.z1 - H.z0) / 2;
type Side = 'west' | 'north' | 'south' | 'east';
/** Stand inside and face a wall. s runs left to right. */
const inside: Record<Side, { at: V3; ry: number; w: number; s: (v: number) => number }> = {
  east: { at: [H.x1 - T, 0, H.z0], ry: -Math.PI / 2, w: H.z1 - H.z0, s: z => z - H.z0 }, west: { at: [H.x0 + T, 0, H.z1], ry: Math.PI / 2, w: H.z1 - H.z0, s: z => H.z1 - z },
  north: { at: [H.x0, 0, H.z0 + T], ry: 0, w: H.x1 - H.x0, s: x => x - H.x0 }, south: { at: [H.x1, 0, H.z1 - T], ry: Math.PI, w: H.x1 - H.x0, s: x => H.x1 - x },
};
const rect = (h: Hole, s: (v: number) => number): Rect & { kind: Hole['kind'] } => { const p = s(h.a), q = s(h.b); return { a: Math.min(p, q), b: Math.max(p, q), y0: h.y0, y1: h.y1, kind: h.kind }; };
/** The lamps under the roof. bay 0 hangs over the common floor. */
export const HIGH: { x: number; y: number; z: number; bay: number; p: number }[] = [
  { x: -303.2, y: 6.9, z: -13.6, bay: 1, p: 3.2 }, { x: -278, y: 6.6, z: -25.4, bay: 2, p: 3.2 }, { x: -290, y: 6.6, z: -25.4, bay: 3, p: 3.2 }, { x: -301.6, y: 6.6, z: -26, bay: 4, p: 3.0 },
  { x: -288.5, y: 7.0, z: -13.6, bay: 0, p: 2.6 }, { x: -276.8, y: 7.0, z: -11.4, bay: 0, p: 2.4 }, { x: -292.4, y: 6.2, z: -2.6, bay: 0, p: 3.4 }, { x: -279, y: 6.4, z: 2.2, bay: 0, p: 2.4 },
];
export const working = (o: Options | undefined, bay: number): boolean => { const f = fourUse(o); return bay === 0 ? num(o, 'bays', 3, 0, 4) > 0 || f !== 'shut' : bay === 4 ? f === 'busy' || f === 'club' || f === 'band' || f === 'flats' : num(o, 'bays', 3, 0, 4) >= bay; };
/** Bay Four's big lamp is dear to run. Only people who are paid to be there switch it on. */
export const burning = (o: Options | undefined, bay: number): boolean => bay === 4 ? fourUse(o) === 'busy' : working(o, bay);
/** Before the whistle, and after everybody: only the one over the machine, and whatever people have lit for themselves.
 * The one just inside the doors has been out since the tall ladder was lent to somebody. It gets done the year every bay is full. */
const on = (o: Options | undefined, i: number): boolean => o?.lamps === 'low' ? i === 6 && working(o, 0) : (i !== 5 || num(o, 'bays', 3, 0, 4) > 3) && burning(o, HIGH[i].bay);
export const hallFills = (o?: Options) => HIGH.filter((_, i) => on(o, i)).map(h => fillOf({ at: [h.x, h.y, h.z], p: h.p, r: 15, c: 0 }));

export function hangarFrame(o?: Options): Mesh {
  const k = new Kit(407);
  floor(k, o);
  k.ground(Y, 0.9, 0.58);
  for (const side of ['east', 'north', 'south', 'west'] as const) {
    const f = inside[side], gable = side === 'east' || side === 'west', holes = HOLES[side].map(h => rect(h, f.s)), seed = side.length * 13 + (gable ? 5 : 0), sill = Y + 1.16;
    k.at(...f.at, f.ry, k => {
      // Boards to the height of a sill, then limewashed iron.
      const doors = holes.filter(h => h.kind === 'door');
      sheeted(k, f.w, [Y, sill], () => sill, doors, { sheet: 0.27, lap: 0, raw: true, paint: c => ({ ...tint(hash(Math.floor(c / 14), seed) < 0.3 ? Q.dadoOld : Q.dado, 0x2f3f38, hash(c, seed) * 0.32) }) });
      // The lining is a wall thickness in from the eaves. Meet the
      // underside of the roof here so sky can't show above the rafters.
      const top = (s: number) => slopeAt(gable ? H.z0 + s : f.at[2]) - ROOF_DROP;
      sheeted(k, f.w, gable ? [sill, 5.7, 8.3, 10.4, 12] : [sill, 5.7, H.eave], top, holes, { sheet: 2.1, lap: 0.01, split: gable ? [HALF - 5, HALF, HALF + 5] : [], paint: (c, r) => tint(Q.lime, r > 1 ? 0xa08e70 : 0x8f8a70, hash(c, r, seed) * 0.42 + (r > 1 ? 0.1 : 0)) });
      k.paint(P.timber); let from = 0; for (const h of [...doors.sort((a, b) => a.a - b.a), { a: f.w, b: f.w }]) { if (h.a - from > 0.1) k.box(h.a - from, 0.07, 0.07, (from + h.a) / 2, sill - 0.03, 0.03).box(h.a - from, 0.14, 0.03, (from + h.a) / 2, Y, 0.015, { bottom: true }); from = h.b; }
      for (const h of holes) if (h.kind === 'door') jamb(k, h); else if (h.kind !== 'bay') light(k, h, seed);
      // Posts and rails. A rail stops where an opening starts.
      const posts = side === 'west' ? [-29.75, -25.5, -21, -17, -13, -9, -5, 2.7] : side === 'east' ? [-30, -14.05, -9.95, -5.6, -1.5, 2.7] : FRAMES.slice(1, -1);
      for (const v of posts) { const s = f.s(v), top = gable ? slopeAt(v) - 0.5 : 8.5; k.paint(Q.beam).box(0.24, top - Y - 0.2, 0.22, s, Y + 0.2, 0.11, { top: true, bottom: true }); k.paint(P.concrete).box(0.34, 0.24, 0.32, s, Y, 0.15, { bottom: true }); if (!gable && Math.abs(v - (SIDE_MID)) > 1.4) k.solid(0.3, 0.3, s, 0.15, Y, 3); }
      k.paint(Q.beam); for (const y of gable ? [5.62, 8.72] : [5.62]) { let at = 0; for (const h of [...holes.filter(h => h.y0 < y && h.y1 > y - 0.1).sort((a, b) => a.a - b.a), { a: f.w, b: f.w }]) { if (h.a - at > 0.3) k.box(h.a - at, 0.13, 0.1, (at + h.a) / 2, y - 0.1, 0.05); at = h.b; } }
    });
  }
  roofInside(k);
  for (const x of FRAMES.slice(1, -1)) truss(k, x);
  girder(k);
  header(k);
  HIGH.forEach((h, i) => pendant(k, h.x, h.y, h.z, h.bay ? CHORD : slopeAt(h.z) - 0.4, { r: 0.4, lit: on(o, i), light: { c: h.bay === 0 ? 0xffc88a : 0xffbf7c, r: 15, p: h.p } }));
  dust(k);
  k.floor(H.x1 - H.x0 + 0.6, H.z1 - H.z0 - 0.3, (H.x0 + H.x1) / 2, Y, RIDGE); k.zone('hangar', H.x1 - H.x0, 11, H.z1 - H.z0, (H.x0 + H.x1) / 2, Y, RIDGE, 0.34, 'iron');
  return settle(k.build(), { fills: hallFills(o), dim: hallShade, eyes: HALL_EYES, floor: Y - 0.01 });
}
const SIDE_MID = -284.5;

/** Where oil has gone into the wood: x, z, how far across, and how much longer than that. */
const SOAKED = [[-289.8, -24.2, 0.9, 1.2], [-278.3, -24, 1.0, 1.1], [-302.4, -24.6, 0.8, 1.3], [-292.2, -30.6, 0.5, 2]] as const;
/** How much of it is in the wood here, 0 to 1. It has a ragged edge, runs along the boards farther than across them, and a few drips got away. */
const soaked = (x: number, z: number): number => SOAKED.reduce((most, [cx, cz, r, l], i) => {
  const dx = (x - cx) / l, dz = z - cz, a = Math.atan2(dz, dx), d = Math.hypot(dx, dz) / r, rag = 0.13 * Math.sin(a * 2 + i * 2.1) + 0.09 * Math.sin(a * 5 + i * 4.7) + 0.05 * Math.sin(a * 11 + i) + 0.10 * (hash(Math.floor(z / 0.232), i) - 0.5);
  let s = Math.max(0, Math.min(1, (1.08 + rag - d) / 0.62)); s = s * s * (3 - 2 * s) * (0.8 + 0.2 * hash(Math.round(x * 6), Math.round(z * 6)));
  for (let j = 0; j < 4; j++) { const b = hash(i, j) * 6.28, q = r * (1.2 + hash(j, i) * 0.55); s = Math.max(s, 0.7 * Math.max(0, 1 - Math.hypot(x - cx - Math.cos(b) * q * l, z - cz - Math.sin(b) * q) / (0.05 + 0.08 * hash(i, j, 2)))); }
  return Math.max(most, s);
}, 0);

/** Concrete where things roll, end-grain blocks where people kneel, and yellow lines that have been argued with. */
function floor(k: Kit, o?: Options) {
  k.noGround();
  k.paint({ c: 0x4c473f, m: Q.slab.m, vary: 0 }).quad([H.x0, Y - 0.018, H.z1], [H.x1, Y - 0.018, H.z1], [H.x1, Y - 0.018, LINE.z], [H.x0, Y - 0.018, LINE.z]); k.paint({ c: 0x3a3029, m: Q.block.m, vary: 0 }).quad([H.x0, Y - 0.012, LINE.z], [H.x1, Y - 0.012, LINE.z], [H.x1, Y - 0.012, H.z0], [H.x0, Y - 0.012, H.z0]);
  for (let x = H.x0; x < H.x1 - 0.1; x += 2) for (let z = LINE.z; z < H.z1 - 0.1; z += 29 / 14) {
    const r = hash(x, z), c = r < 0.08 ? Q.slabPale : r > 0.94 ? tint(Q.slab, Q.tar.c, 0.42) : tint(Q.slab, 0x6e6a60, hash(z, x) * 0.5), e = (n: number) => Y + (hash(x, z, n) - 0.5) * 0.006, q = 0.008;
    k.paint({ ...c, vary: 0.03 }).quad([x + q, e(1), z + 29 / 14 - q], [x + 2 - q, e(2), z + 29 / 14 - q], [x + 2 - q, e(3), z + q], [x + q, e(4), z + q]);
  }
  for (let i = 0; i < 56; i++) { const z = H.z0 + (LINE.z - H.z0) * i / 56, d = (LINE.z - H.z0) / 56; let x = H.x0 as number; while (x < H.x1 - 0.05) { const l = Math.min(H.x1 - x, 2.0 + hash(x, i) * 1.9); k.paint({ ...tint(Q.block, hash(x, i, 4) < 0.5 ? 0x4b3f35 : 0x8d7a64, hash(i, x) * 0.45), vary: 0.04 }); const x0 = x, near = SOAKED.some(([cx, cz, r, w]) => Math.abs(z + d / 2 - cz) < r * 2 && x0 < cx + r * w * 2 && x0 + l > cx - r * w * 2);
    if (!near) k.quad([x + 0.004, Y, z + d - 0.004], [x + l - 0.004, Y, z + d - 0.004], [x + l - 0.004, Y, z + 0.004], [x + 0.004, Y, z + 0.004]);
    else { // the board itself, cut fine enough to be darker here than there
      const n = Math.ceil(l / 0.09), from = k.vertices, a = l - 0.008, b = d - 0.008, o = hash(i, x0, 7) * 40; k.net(2, n, (r, c) => ({ p: [x0 + 0.004 + a * c / n, Y, z + d - 0.004 - b * r / 2], n: [0, 1, 0], u: o + a * c / n, v: b * r / 2 }));
      const col = k['col'], pos = k['pos'], rim = k['rim']; for (let v = from; v < k.vertices; v++) { const r = Math.floor((v - from) / (n + 1)), c = (v - from) % (n + 1), s = 0.74 * soaked(pos[v * 3], pos[v * 3 + 2]); for (let j = 0; j < 3; j++) col[v * 4 + j] += (((0x2f251d >> (16 - j * 8)) & 255) - col[v * 4 + j]) * s; rim.set([(c / n - 0.5) * a * 1000, (r / 2 - 0.5) * b * 1000, a * 500, b * 500], v * 4); }
    }
    x += l; } }
  // Lines round the bays, thinned by forty years of wheels.
  k.paint(Q.line); const worn = (a: [number, number], b: [number, number], w = 0.1) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.3)); for (let i = 0; i < n; i++) { if (hash(a[0] + i, a[1], b[1]) < 0.13) continue; const p = (t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; stripe(k, p((i + 0.02 + hash(i, a[0]) * 0.1) / n), p((i + 0.98 - hash(i, b[1]) * 0.1) / n), w, Y + 0.006); } };
  for (const [x0, x1] of [[-307.8, -296.3], [-295.7, -284.3], [-283.7, -272.9]]) { worn([x0, LINE.z + 0.35], [x1, LINE.z + 0.35]); worn([x0, LINE.z + 0.35], [x0, H.z0 + 1.6]); worn([x1, LINE.z + 0.35], [x1, H.z0 + 1.6]); }
  worn([-297.4, -19.4], [-297.4, -7.2]); worn([-297.4, -19.4], [-307.8, -19.4]); worn([-297.4, -7.2], [-307.4, -7.2]);
  worn([-296.6, -7.0], [-273.4, -7.0], 0.07); k.paint({ ...Q.line, vary: 0.05 });
  for (const [n, x] of [['4', -302.2], ['3', -290], ['2', -278]] as const) k.push().move(x, Y + 0.007, LINE.z + 1.75).pitch(-Math.PI / 2).letters(n, 1.15, 0, 0, 0, { weight: 0.17 }).pop();
  k.push().move(-296.1, Y + 0.007, -13.3).turn(Math.PI / 2).pitch(-Math.PI / 2).letters('1', 1.15, 0, 0, 0, { weight: 0.17 }).pop();
  // What has dripped, been dragged, and never quite come up.
  for (const [x, z, r, l] of [[-302.6, -13.2, 1.5, 1.4], [-299.4, -15.8, 0.6, 1], [-288, -17.4, 0.9, 1.6], [-280.5, -11.5, 0.7, 1.2], [-276.2, -18.6, 1.1, 1.8], [-292.2, -5.8, 1.0, 2.4], [-286, 2.6, 0.5, 1.2], [-297.6, 1.6, 0.6, 1.4], [-274.6, -4, 0.7, 1]] as const) blot(k, x, Y + 0.003, z, r, Q.oil, Q.slab, l);
  // Tracks from the doors, where the dollies turn.
  k.paint({ ...Q.oil, c: 0x625d55, vary: 0.04 }); for (const o of [-1.25, 1.25]) { let p: [number, number] = [H.x1 + 0.1, -22 + o]; for (let i = 1; i <= 9; i++) { const t = i / 9, q: [number, number] = [H.x1 - t * 15, -22 + o + 6.4 * t * t]; if (hash(i, o) > 0.18) stripe(k, p, q, 0.15, Y + 0.0045); p = q; } }
  // The clean rectangle by the south wall where something large used to be.
  k.paint(Q.ghost).quad([-300.6, Y + 0.004, 7.3], [-298.4, Y + 0.004, 7.3], [-298.4, Y + 0.004, 5.9], [-300.6, Y + 0.004, 5.9]);
  if (num(o, 'bays', 3, 0, 4) === 0) for (let i = 0; i < 26; i++) weed(k, H.x1 - 0.4 - hash(i, 3) * 9, Y, -21 + Math.floor(hash(i, 9) * 8) * 29 / 14 * 0.99, 0.2, 4);
}
/** Glazing bars and the thickness of the wall around them. */
function light(k: Kit, h: Rect & { kind: Hole['kind'] }, seed: number) {
  const w = h.b - h.a, hh = h.y1 - h.y0, nx = Math.max(3, Math.round(w / 0.72)), ny = Math.max(1, Math.round(hh / 0.66)), a = h.a, b = h.b;
  k.paint(P.cream); k.quad([a, h.y0, 0], [b, h.y0, 0], [b, h.y0, -T], [a, h.y0, -T]).quad([a, h.y1, -T], [b, h.y1, -T], [b, h.y1, 0], [a, h.y1, 0]).quad([a, h.y0, 0], [a, h.y0, -T], [a, h.y1, -T], [a, h.y1, 0]).quad([b, h.y0, -T], [b, h.y0, 0], [b, h.y1, 0], [b, h.y1, -T]);
  k.box(w + 0.18, 0.05, 0.16, (a + b) / 2, h.y0 - 0.05, 0.06); k.push().move(a, h.y0, -T * 0.6); bars(k, w, hh, nx, ny, 0.032, 0.04, 0.06); k.pop();
  // A pane that was painted over, a pane that is plywood. Both face in and both stop the sun.
  k.push().move(a, h.y0, -T * 0.62); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const r = hash(seed * 31 + i, j, Math.round(h.a * 3 + h.y0)); if (r > 0.085) continue; k.paint(r < 0.04 ? Q.ply : { ...P.creamPlaster, c: 0xb8ae94 }).quad([w * i / nx, hh * j / ny, 0], [w * (i + 1) / nx, hh * j / ny, 0], [w * (i + 1) / nx, hh * (j + 1) / ny, 0], [w * i / nx, hh * (j + 1) / ny, 0]); } k.pop();
}
function jamb(k: Kit, h: Rect) { k.paint(P.timber).quad([h.a, h.y0, 0], [h.a, h.y0, -T], [h.a, h.y1, -T], [h.a, h.y1, 0]).quad([h.b, h.y0, -T], [h.b, h.y0, 0], [h.b, h.y1, 0], [h.b, h.y1, -T]).quad([h.a, h.y1, -T], [h.b, h.y1, -T], [h.b, h.y1, 0], [h.a, h.y1, 0]); }

const PURLINS = 8;
function roofInside(k: Kit) {
  k.noGround();
  const drop = ROOF_DROP;
  for (const south of [true, false]) {
    const lo = south ? H.z1 - T : H.z0 + T, hi = south ? MONITOR.z1 : MONITOR.z0, zs = Array.from({ length: PURLINS + 1 }, (_, i) => lo + (hi - lo) * i / PURLINS), cuts = ROOFLIGHTS.filter(r => (r.z0 > RIDGE) === south);
    const zz = [...new Set([...zs, ...cuts.flatMap(r => [r.z0, r.z1])])].sort((a, b) => a - b), xx = [...new Set([...FRAMES, ...cuts.flatMap(r => [r.x0, r.x1])])].sort((a, b) => a - b), y = (z: number) => slopeAt(z) - drop;
    for (let i = 0; i + 1 < xx.length; i++) for (let j = 0; j + 1 < zz.length; j++) {
      const x0 = xx[i], x1 = xx[i + 1], z0 = zz[j], z1 = zz[j + 1], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (cuts.some(r => mx > r.x0 && mx < r.x1 && mz > r.z0 && mz < r.z1)) continue;
      k.paint({ ...tint(Q.lime, 0x8b7758, 0.1 + hash(Math.floor((mx - H.x0) / 4), j, south ? 1 : 2) * 0.42), vary: 0.02 });
      if (south) panel(k, [x1, y(z1), z1], [x0, y(z1), z1], [x0, y(z0), z0], [x1, y(z0), z0]); else panel(k, [x0, y(z0), z0], [x1, y(z0), z0], [x1, y(z1), z1], [x0, y(z1), z1]);
    }
    for (const r of cuts) { k.paint(P.cream); for (const x of [r.x0, r.x0 + (r.x1 - r.x0) / 3, r.x1 - (r.x1 - r.x0) / 3, r.x1]) k.beam([x, y(r.z0) + 0.06, r.z0], [x, y(r.z1) + 0.06, r.z1], 0.05, 0.14); for (let i = 0; i <= 4; i++) { const z = r.z0 + (r.z1 - r.z0) * i / 4; k.beam([r.x0, y(z) + 0.05, z], [r.x1, y(z) + 0.05, z], 0.05, 0.1); } }
    k.paint(Q.beam); for (let i = 1; i <= PURLINS; i++) { const z = zs[i] + (south ? 0.06 : -0.06); k.beam([H.x0 + T, y(z) - 0.09, z], [H.x1 - T, y(z) - 0.09, z], 0.09, 0.17); }
  }
  // The monitor from below: two rows of glass and a small bright roof.
  const sill = slopeAt(MONITOR.z1), head = 12.8, X0 = H.x0 + T, X1 = H.x1 - T;
  for (const south of [true, false]) k.at(south ? H.x1 : H.x0, 0, south ? MONITOR.z1 - 0.06 : MONITOR.z0 + 0.06, south ? Math.PI : 0, k => {
    const W = H.x1 - H.x0; k.paint(P.cream).box(W, 0.2, 0.08, W / 2, sill - 0.16, 0).box(W, 0.12, 0.08, W / 2, head - 0.14, 0);
    for (let i = 0; i < 10; i++) { k.push().move(i * 4 + 0.1, sill + 0.04, 0); bars(k, 3.8, head - sill - 0.18, 5, 1, 0.035, 0.05, 0.06); k.pop(); }
  });
  const peak = H.ridge - 0.14; for (const south of [true, false]) for (let i = 0; i < 10; i++) { const x0 = FRAMES[i], x1 = FRAMES[i + 1], ze = south ? RIDGE + 5.2 : RIDGE - 5.2; k.paint({ ...tint(Q.lime, 0x9a8a6a, hash(i, south ? 4 : 8) * 0.3), vary: 0.02 }); if (south) panel(k, [x1, head, ze], [x0, head, ze], [x0, peak, RIDGE], [x1, peak, RIDGE]); else panel(k, [x0, head, ze], [x1, head, ze], [x1, peak, RIDGE], [x0, peak, RIDGE]); }
  k.paint(Q.beam); for (const z of [RIDGE - 2.6, RIDGE, RIDGE + 2.6]) { const y = head + (peak - head) * (1 - Math.abs(z - RIDGE) / 5.2) - 0.1; k.beam([X0, y, z], [X1, y, z], 0.09, 0.15); }
  for (const e of [true, false]) k.at(e ? X1 : X0, 0, e ? MONITOR.z0 : MONITOR.z1, e ? -Math.PI / 2 : Math.PI / 2, k => sheeted(k, 10, [sill - 0.12, 12.2, 13.4], s => head + (peak - head) * (1 - Math.abs(s - 5) / 5), e ? [] : [{ a: MONITOR.z1 + 10.6, b: MONITOR.z1 + 15.4, y0: 12, y1: 12.78 }], { sheet: 2.1, lap: 0, split: [5], paint: () => Q.lime }));
}

/** One frame. Compression in timber, tension in iron, and a shoe wherever they meet. */
function truss(k: Kit, x: number) {
  const top = (z: number) => slopeAt(z) - 0.44, M0 = MONITOR.z0, M1 = MONITOR.z1, wn = H.z0 + T + 0.12, ws = H.z1 - T - 0.12, low = CHORD, t = 0.2;
  const N = [wn, -30.4, -27.2, -24.1, LINE.z, M0], S = [ws, 3.6, -0.3, -4.2, M1];
  k.paint({ ...Q.beam, vary: 0.1 });
  k.beam([x, top(wn), wn], [x, top(M0), M0], t, 0.26).beam([x, top(ws), ws], [x, top(M1), M1], t, 0.26).beam([x, top(M0), M0], [x, top(M1), M1], t, 0.24);
  k.beam([x, low, wn], [x, low, LINE.z], t, 0.26).beam([x, low, LINE.z], [x, low, ws], t, 0.26);
  for (const z of [M0, M1]) k.beam([x, low, z], [x, 12.8, z], 0.17, 0.2); for (const s of [-1, 1]) { k.beam([x, 12.7, RIDGE + s * 5.1], [x, 13.2, RIDGE], 0.13, 0.17); k.beam([x, low, RIDGE], [x, top(M0) - 0.08, RIDGE + s * 4.9], 0.13, 0.17); k.beam([x, 6.75, s < 0 ? wn : ws], [x, low - 0.1, s < 0 ? wn + 1.35 : ws - 1.35], 0.13, 0.15); }
  for (const line of [N, S]) for (let i = 0; i + 1 < line.length; i++) { if (i) k.beam([x, low + 0.08, line[i]], [x, top(line[i + 1]) - 0.08, line[i + 1]], 0.12, 0.15); }
  k.paint(P.iron); for (const z of [...N.slice(1, -1), ...S.slice(1, -1)]) rod(k, [x, low, z], [x, top(z), z], 0.022); rod(k, [x, low, RIDGE], [x, 13.2, RIDGE], 0.026);
  for (const z of [M0, M1, RIDGE, -4.2, -27.2]) k.box(t + 0.03, 0.34, 0.3, x, low - 0.17, z, { top: true });
}
/** Riveted lattice, painted the same red as everything else that week. */
function girder(k: Kit) {
  const z = LINE.z, { top, low } = LINE, x0 = H.x0 + T, x1 = H.x1 - T; k.ground(Y, 1, 0.6);
  k.paint(Q.steelRed); for (const y of [top, low]) { k.beam([x0, y, z], [x1, y, z], 0.24, 0.05); for (const s of [-1, 1]) k.beam([x0, y + (y === top ? -0.07 : 0.07), z + s * 0.05], [x1, y + (y === top ? -0.07 : 0.07), z + s * 0.05], 0.025, 0.13); }
  const n = 26, w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + w * i, b = a + w; k.beam([a, low + 0.1, z - 0.03], [b, top - 0.1, z - 0.03], 0.018, 0.075).beam([a, top - 0.1, z + 0.03], [b, low + 0.1, z + 0.03], 0.018, 0.075); if (i % 2 === 0 && i) k.beam([a, low, z], [a, top, z], 0.1, 0.06); }
  for (const x of LINE.posts) {
    k.at(x, Y, z, 0, k => {
      k.paint(P.concrete).box(0.62, 0.3, 0.62); k.paint(Q.steelRed); const h = low - Y, r = 0.17; for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.075, h - 0.3, 0.075, a * r, 0.3, b * r, { top: true, bottom: true });
      const m = 9, q = (h - 0.36) / m; for (let i = 0; i < m; i++) { const y0 = 0.34 + q * i, y1 = y0 + q, f = i % 2 ? 1 : -1; for (const s of [-1, 1]) { k.beam([-r * f, y0, s * r], [r * f, y1, s * r], 0.05, 0.014); k.beam([s * r, y0, -r * f], [s * r, y1, r * f], 0.014, 0.05); } }
      // Fenders, where the lesson about wing tips was learnt.
      for (let i = 0; i < 4; i++) k.paint(i % 2 ? P.black : { ...P.mustard, vary: 0.12 }).box(0.46, 0.25, 0.46, 0, 0.42 + i * 0.25, 0, { top: true, bottom: true });
      k.paint(P.iron).box(0.5, 0.07, 0.5, 0, h - 0.05, 0); k.solid(0.6, 0.6, 0, 0, 0, 4);
    });
  }
  // Numbers over the bays, on boards that swing a little when the doors are open.
  for (const [n, x] of [['4', -302.2], ['3', -290], ['2', -278]] as const) sign(k, n, x, low - 0.2, z + 0.02, 0); sign(k, '1', -297.6, 6.65, -13.3, Math.PI / 2);
}
function sign(k: Kit, n: string, x: number, y: number, z: number, ry: number) { k.at(x, y, z, ry, k => { k.paint(P.iron); for (const e of [-0.3, 0.3]) rod(k, [e, -0.02, 0], [e, ry ? CHORD - y : 0.2, 0], 0.008, 3); k.paint(P.river).box(0.92, 0.82, 0.045, 0, -0.84, 0); for (const f of [0, Math.PI]) { k.push().turn(f); k.paint(P.cream).box(0.8, 0.7, 0.004, 0, -0.78, 0.024); k.paint(Q.wine).letters(n, 0.48, 0, -0.67, 0.032, { weight: 0.09 }); k.pop(); } }); }
function header(k: Kit) {
  const x = H.x1 - 0.42; k.paint(Q.beam); for (const z of [DOOR.z0 - 0.35, DOOR.z1 + 0.35]) { k.box(0.34, DOOR.top - Y + 0.1, 0.3, x, Y, z, { bottom: true }); k.solid(0.4, 0.36, x, z, Y, 5.4); }
  k.beam([x, DOOR.top + 0.18, DOOR.z0 - 0.9], [x, DOOR.top + 0.18, DOOR.z1 + 0.9], 0.3, 0.42); for (const s of [0, 1]) { const z = s ? DOOR.z1 : DOOR.z0, d = s ? -1 : 1; k.beam([x, DOOR.top - 1.1, z], [x, DOOR.top, z + d * 1.2], 0.16, 0.18); }
  k.paint(P.cream).push().move(x - 0.16, DOOR.top + 0.06, (DOOR.z0 + DOOR.z1) / 2).turn(-Math.PI / 2).letters('COUNT YOUR TOOLS', 0.25, 0, 0, 0, { weight: 0.045, track: 0.5 }).pop();
}
/** Motes. They only show where the sun is actually coming in. */
function dust(k: Kit) {
  k.paint(Q.dust).openSky(0.25);
  for (let i = 0; i < 460; i++) { const x = -311 + k.rand() * 37, z = -33 + k.rand() * 38, y = Y + 0.9 + k.rand() * 6.2, s = 0.0035 + k.rand() * 0.005, a = k.rand() * 6.28, c = Math.cos(a) * s, d = Math.sin(a) * s; if (x < OFFICE.x1 && z > OFFICE.z0) continue; k.tri([x - c, y - s * 0.6, z - d], [x + c, y - s * 0.4, z + d], [x, y + s, z]); }
  k.openSky(1);
}
export const dimmer = (c: number, t: number) => mix(c, 0x2b2422, t);
