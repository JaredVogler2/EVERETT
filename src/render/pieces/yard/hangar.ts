// Bellwether Air Works from outside. Oxblood iron with other people's sheets
// let into it, a name that has been painted three times, and doors that need
// two people and a word of encouragement.
import { Kit, weld, type Mesh, type Paint, type V3 } from '../../kit.ts';
import type { Options } from '../index.ts';
import { laidUp } from '../added.ts';
import { GRAB, grab, padlock } from './lock.ts';
import { atWork, regrown } from './gone.ts';
import { P } from '../palette.ts';
import { Q, bars, hash, mark2, mix, panel, rod, sheeted, tint, weed, type Rect } from './bits.ts';
import { BENCH, STEP, DOOR, FRAMES, H, HOLES, LINE, LOOKOUT, MONITOR, RIDGE, ROOFLIGHTS, SIGNS, STOVE, UP, Y, num, roofAt, chained, shutUp, slopeAt, word, type Hole, type Sign } from './plan.ts';
import { hallFills } from './frame.ts';
import { hallShade, settle } from './light.ts';
import { airscrew, firePoint, smallDoor, yardBench } from './buckets.ts';
import { thrift } from './thrift.ts';

const PLINTH = Y + 0.34, LAP = 4.72, SHEET = 1.05, HALF = (H.z1 - H.z0) / 2, RUN = HALF - 5, RISE = 2.9, SLOPE = Math.atan2(RISE, RUN);
/** Dark glass by day, somebody still at it by night. */
const AMBER: Paint = { c: 0x96683a, m: 3 }, AMBER_DIM: Paint = { c: 0x6d4b30, m: 3 };
type Side = 'west' | 'north' | 'south' | 'east';
/** Stand outside a wall and face it. s runs left to right. */
const outside: Record<Side, { at: V3; ry: number; w: number; s: (v: number) => number }> = {
  east: { at: [H.x1, 0, H.z1], ry: Math.PI / 2, w: H.z1 - H.z0, s: z => H.z1 - z }, west: { at: [H.x0, 0, H.z0], ry: -Math.PI / 2, w: H.z1 - H.z0, s: z => z - H.z0 },
  north: { at: [H.x1, 0, H.z0], ry: Math.PI, w: H.x1 - H.x0, s: x => H.x1 - x }, south: { at: [H.x0, 0, H.z1], ry: 0, w: H.x1 - H.x0, s: x => x - H.x0 },
};
const rect = (h: Hole, s: (v: number) => number): Rect & { kind: Hole['kind'] } => { const p = s(h.a), q = s(h.b); return { a: Math.min(p, q), b: Math.max(p, q), y0: h.y0, y1: h.y1, kind: h.kind }; };

/** Which sheet went on when. Mostly oxblood, here and there whatever was in the rack that week. */
const ironwork = (seed: number, kept: number) => (col: number, row: number): Paint => {
  const r = hash(col, row, seed), v = hash(col + 40, row, seed) - 0.5, old = row === 0 ? 0.35 : 0.12;
  if (r < 0.05 + (1 - kept) * 0.1) return tint(Q.zinc, 0x6b5544, v * 0.3 + (1 - kept) * 0.35);
  if (r < 0.08 + (1 - kept) * 0.12) return tint(Q.primer, 0x6b5544, (1 - kept) * 0.4);
  if (r > 0.94) return tint(Q.red, 0x9b5f4a, 0.55);
  return tint(Q.red, v > 0 ? 0xa56a55 : 0x55332a, Math.abs(v) * 0.42 + old * (1 - kept) * 0.9);
};

export function hangar(o?: Options): Mesh {
  const k = new Kit(611), sign = word<Sign>(o, 'sign', 'works', SIGNS), shut = shutUp(o), years = num(o, 'since', 0, 0, 60), kept = num(o, 'kept', shut || sign === 'none' ? 0.2 : 0.62, 0, 1), lit = num(o, 'lit', shut || sign === 'none' ? 0 : o?.lamps === 'low' ? 0.4 : 1, 0, 1), open = chained(o) ? 0 : num(o, 'doors', shut ? 0 : 1, 0, 1);
  k.ground(Y, 1.1, 0.6);
  const rows = [PLINTH, LAP, 6.98, 9.0, 10.5, 12.0];
  for (const side of ['east', 'north', 'south', 'west'] as const) {
    const f = outside[side], gable = side === 'east' || side === 'west', holes = HOLES[side].map(h => rect(h, f.s)), seed = side.length * 7 + (gable ? 3 : 0);
    k.at(...f.at, f.ry, k => {
      sheeted(k, f.w, gable ? rows : rows.slice(0, 4), gable ? s => slopeAt(H.z0 + s) : () => H.eave, holes, { sheet: SHEET, paint: ironwork(seed, kept), split: gable ? [HALF - 5, HALF, HALF + 5] : [] });
      // Footing.
      k.paint(P.concrete); let from = 0; for (const h of [...holes.filter(h => h.kind === 'door').sort((a, b) => a.a - b.a), { a: f.w, b: f.w }]) { if (h.a - from > 0.05) k.box(h.a - from, PLINTH - Y + 0.05, 0.16, (from + h.a) / 2, Y - 0.05, 0.05, { bottom: true }); from = h.b; }
      for (const s of [0, f.w]) k.paint(P.white).box(0.2, H.eave - PLINTH, 0.07, s === 0 ? 0.1 : s - 0.1, PLINTH, 0.03, { bottom: true });
      holes.forEach((h, i) => { if (h.kind === 'bay') lookout(k, h); else if (h.kind !== 'door') window_(k, h, seed * 31 + i, lit, kept, shut && chained(o)); });
      if (side === 'east') { front(k, f.s, sign, kept, open, shut, lit, chained(o)); }
      if (side === 'south') sideDoor(k, holes.find(h => h.kind === 'door')!);
    });
  }
  roof(k, kept, lit); if (shut) { regrown(k, years); if (chained(o)) k.at(H.x1 + .4, Y + 1.25, (DOOR.z0 + DOOR.z1) / 2, Math.PI / 2, padlock); } else if (o?.bays !== undefined) atWork(k, num(o, 'bays', 3, 0, 4)); if (o?.boats === true) { laidUp(k, -264.6, Y, -39.2, 0.12, 6.4, 5); laidUp(k, -263.8, Y, -43.6, -0.06, 5.2, 8); laidUp(k, -257.4, Y, -41.2, 0.2, 4.6, 3); }
  // Where a body cannot go.
  k.solid(0.3, DOOR.z0 - H.z0, H.x1 - 0.1, (H.z0 + DOOR.z0) / 2, Y, 6.5).solid(0.3, H.z1 - DOOR.z1, H.x1 - 0.1, (H.z1 + DOOR.z1) / 2, Y, 6.5).solid(0.3, H.z1 - H.z0, H.x0 + 0.1, RIDGE, Y, 6.5).solid(H.x1 - H.x0, 0.3, (H.x0 + H.x1) / 2, H.z0 + 0.1, Y, 6.5);
  { const d = HOLES.south[0], l = LOOKOUT; for (const [a, b, h] of [[H.x0, l.x0 - 0.02, 6.5], [l.x0 - 0.02, l.x1 + 0.02, 3.6], [l.x1 + 0.02, d.a, 6.5]] as const) k.solid(b - a, 0.3, (a + b) / 2, H.z1 - 0.1, Y, h); k.solid(H.x1 - d.b, 0.3, (H.x1 + d.b) / 2, H.z1 - 0.1, Y, 6.5); }
  return weld([thrift(k.build(), { floor: Y, away: { x0: H.x0 + 0.1, x1: 400, y0: 2, y1: 40, z0: H.z0 + 0.1, z1: 400 } }), hollow(o)]);
}

/**
 * What shows through the doors from the pier, when nobody is near enough for
 * the room itself to be standing. A plain lining between the iron and the
 * boards, a little inside everything it stands for, so that nobody indoors ever
 * meets it.
 */
function hollow(o?: Options): Mesh {
  const k = new Kit(613), D = 0.09, X0 = H.x0 + D, X1 = H.x1 - D, PI = Math.PI, wood: Paint = { ...Q.beam, vary: 0 };
  for (const [side, at, ry, w, s] of [['west', [X0, 0, H.z1], PI / 2, H.z1 - H.z0, (z: number) => H.z1 - z], ['north', [H.x0, 0, H.z0 + D], 0, H.x1 - H.x0, (x: number) => x - H.x0], ['south', [H.x1, 0, H.z1 - D], PI, H.x1 - H.x0, (x: number) => H.x1 - x]] as const) k.at(...at as unknown as V3, ry, k => {
    const gable = side === 'west', holes = HOLES[side].map(h => rect(h, s)), row = (y0: number, y1: number, q: Paint, sheet = 99) => sheeted(k, w, [y0, y1], gable ? s => slopeAt(H.z0 + s) - 0.06 : () => H.eave - 0.06, holes.filter(h => h.y1 > y0 + 0.02 && h.y0 < y1 - 0.02), { sheet, lap: 0, raw: true, paint: () => q, split: gable && y0 > 8 ? [HALF - 5, HALF, HALF + 5] : [] });
    row(Y, 3.29, Q.dado, 7); row(3.29, 5.68, tint(Q.lime, 0x8f8a70, 0.3)); row(5.68, gable ? 8.3 : 8.95, tint(Q.lime, 0xa08e70, 0.35)); if (gable) row(8.3, 12, tint(Q.lime, 0xa08e70, 0.42));
  });
  k.paint({ ...tint(Q.lime, 0x8b7758, 0.32), vary: 0 });
  for (const south of [true, false]) {
    const lo = south ? H.z1 - D : H.z0 + D, hi = south ? MONITOR.z1 : MONITOR.z0, cuts = ROOFLIGHTS.filter(r => r.z0 > RIDGE === south), xx = [X0, ...cuts.flatMap(r => [r.x0, r.x1]), X1].sort((a, b) => a - b), zz = [lo, cuts[0].z0, cuts[0].z1, hi].sort((a, b) => a - b), y = (z: number) => slopeAt(z) - 0.06;
    const lid = (x0: number, x1: number, a: number, b: number) => k.quad([x0, y(a), a], [x1, y(a), a], [x1, y(b), b], [x0, y(b), b]);
    for (let i = 0; i + 1 < xx.length; i++) if (cuts.some(r => r.x0 === xx[i])) { lid(xx[i], xx[i + 1], zz[0], zz[1]); lid(xx[i], xx[i + 1], zz[2], zz[3]); } else lid(xx[i], xx[i + 1], zz[0], zz[3]);
    const e = south ? MONITOR.z1 : MONITOR.z0, m = (X0 + X1) / 2; for (const [a, b] of [[X0, m], [m, X1]]) if (south) k.quad([a, H.ridge - 0.08, RIDGE], [b, H.ridge - 0.08, RIDGE], [b, 12.8, e], [a, 12.8, e]); else k.quad([a, 12.8, e], [b, 12.8, e], [b, H.ridge - 0.08, RIDGE], [a, H.ridge - 0.08, RIDGE]);
  }
  // Only the sides the river sees.
  k.paint(wood); for (const x of FRAMES.slice(1, -1)) { k.quad([x + 0.07, 8.24, H.z1 - 0.4], [x + 0.07, 8.24, H.z0 + 0.4], [x + 0.07, 8.4, H.z0 + 0.4], [x + 0.07, 8.4, H.z1 - 0.4]).quad([x - 0.07, 8.24, H.z0 + 0.4], [x + 0.07, 8.24, H.z0 + 0.4], [x + 0.07, 8.24, H.z1 - 0.4], [x - 0.07, 8.24, H.z1 - 0.4]); const z = H.z0 + 0.4; k.quad([x - 0.09, Y, z], [x + 0.09, Y, z], [x + 0.09, 8.24, z], [x - 0.09, 8.24, z]).quad([x + 0.09, Y, z], [x + 0.09, Y, z - 0.18], [x + 0.09, 8.24, z - 0.18], [x + 0.09, 8.24, z]); }
  k.paint({ ...Q.steelRed, vary: 0 }); for (const y of [LINE.top, LINE.low]) k.quad([X0 + 0.3, y - 0.09, LINE.z + 0.045], [X1 - 0.3, y - 0.09, LINE.z + 0.045], [X1 - 0.3, y + 0.05, LINE.z + 0.045], [X0 + 0.3, y + 0.05, LINE.z + 0.045]);
  for (const [z1, z0, q, n] of [[LINE.z, H.z0, Q.block, 5], [-7, LINE.z, Q.slab, 5], [H.z1, -7, Q.slab, 3]] as const) for (let i = 0; i < n; i++) { const a = H.x0 + (H.x1 - H.x0) * i / n, b = H.x0 + (H.x1 - H.x0) * (i + 1) / n; k.paint({ ...q, vary: 0 }).quad([a, Y - 0.03, z1], [b, Y - 0.03, z1], [b, Y - 0.03, z0], [a, Y - 0.03, z0]); }
  return settle(k.build(), { fills: hallFills(o), dim: hallShade });
}

/** Old glass, no two panes quite in the same plane. Some of them are not glass any more. */
function window_(k: Kit, h: Rect & { kind: Hole['kind'] }, seed: number, lit: number, kept: number, shut: boolean) {
  const w = h.b - h.a, hh = h.y1 - h.y0, nx = Math.max(3, Math.round(w / 0.72)), ny = Math.max(1, Math.round(hh / 0.66)), blind = shut && h.kind === 'low';
  k.push().move(h.a, h.y0, 0.015);
  if (blind) { k.paint({ ...Q.ply, vary: 0.12 }); for (let i = 0; i < 3; i++) k.push().move(w * (i + 0.5) / 3, 0, 0.03).roll((hash(seed, i) - 0.5) * 0.03).box(w / 3 - 0.02, hh, 0.02).pop(); }
  else for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const r = hash(seed, i, j), e = (n: number) => (hash(seed + n, i, j) - 0.5) * 0.018, x0 = w * i / nx, x1 = w * (i + 1) / nx, y0 = hh * j / ny, y1 = hh * (j + 1) / ny;
    const c = r < 0.035 + (1 - kept) * 0.06 ? { ...Q.ply, vary: 0.2 } : r < 0.05 + (1 - kept) * 0.14 ? { ...P.black } : r > 0.955 ? { ...P.sage } : lit > 0.02 ? { ...(r > 0.72 ? AMBER : AMBER_DIM), glow: (r > 0.72 ? 0.95 : 0.85) * lit * (0.8 + r * 0.2) } : P.windowDark;
    k.paint({ vary: 0.1, ...c }).quad([x0, y0, e(1)], [x1, y0, e(2)], [x1, y1, e(3)], [x0, y1, e(4)]);
  }
  k.paint(P.white); const f = 0.085;
  for (const x of [f / 2 - 0.03, w - f / 2 + 0.03]) k.box(f, hh, 0.07, x, 0, 0.02, { top: true, bottom: true });
  k.box(w + 0.02, f, 0.08, w / 2, hh - f + 0.03, 0.02).box(w + 0.16, 0.06, 0.17, w / 2, -0.05, 0.05);
  if (!blind) { for (let i = 1; i < nx; i++) mark2(k, [w * i / nx, 0], [w * i / nx, hh], 0.034, 0.03); for (let i = 1; i < ny; i++) mark2(k, [0, hh * i / ny], [w, hh * i / ny], 0.034, 0.031); }
  k.pop();
}

/** Whoever is not speaking to the other one stands in here. It was put up without drawings and has never moved. */
function lookout(k: Kit, h: Rect) {
  const w = h.b - h.a, D = LOOKOUT.z1 - H.z1, x = (h.a + h.b) / 2, s = LOOKOUT.sill - UP, t = LOOKOUT.head - LOOKOUT.sill, deck = tint(P.teal, 0x23383a, 0.45);
  k.paint(P.timber); for (const e of [-1, 1]) k.beam([x + e * (w / 2 - 0.02), UP - 0.1, D - 0.1], [x + e * (w / 2 - 0.02), UP - 1.25, 0.03], 0.09, 0.12).beam([x + e * (w / 2 - 0.02), UP - 0.14, 0], [x + e * (w / 2 - 0.02), UP - 0.14, D + 0.06], 0.09, 0.12); k.box(w + 0.16, 0.06, D + 0.06, x, UP - 0.09, D / 2 + 0.01);
  k.paint({ ...deck, vary: 0.06 }); for (let i = 0; i < 5; i++) k.box((w + 0.1) / 5 - 0.008, s, 0.035, h.a - 0.05 + (w + 0.1) * (i + 0.5) / 5, UP - 0.03, D, { top: true }); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) k.box(0.035, s, D / 4 - 0.008, x + e * (w / 2 + 0.03), UP - 0.03, D * (i + 0.5) / 4, { top: true });
  k.paint(P.white); for (const e of [-1, 1]) k.box(0.1, LOOKOUT.head - UP + 0.05, 0.1, x + e * (w / 2 + 0.02), UP - 0.03, D, { bottom: true }); k.box(w + 0.26, 0.05, 0.16, x, UP + s - 0.05, D + 0.03); for (const e of [-1, 1]) k.box(0.16, 0.05, D, x + e * (w / 2 + 0.05), UP + s - 0.05, D / 2);
  k.push().move(h.a, UP + s, D); bars(k, w, t, 3, 2, 0.028, 0.03, 0.05); k.pop(); k.push().move(h.a - 0.03, UP + s, 0).turn(-Math.PI / 2); bars(k, D - 0.04, t, 2, 2, 0.028, 0.03, 0.05); k.pop();
  // This side looks at the yard, and the sash has never quite shut since the time it was slammed.
  k.push().move(h.b + 0.03, UP + s, D - 0.04).turn(Math.PI / 2 - 0.24); bars(k, D - 0.04, t, 2, 2, 0.028, 0.03, 0.05); k.pop();
  k.paint({ ...Q.zinc, vary: 0.06 }).push().move(x, LOOKOUT.head + 0.02, D + 0.12).pitch(0.3); for (let i = 0; i < 3; i++) k.box((w + 0.5) / 3 - 0.004, 0.03, D + 0.3, (i - 1) * (w + 0.5) / 3, 0, -(D + 0.3) / 2 + 0.02); k.pop(); k.paint(P.white).box(w + 0.3, 0.1, 0.05, x, LOOKOUT.head - 0.02, D + 0.04); for (const e of [-1, 1]) k.beam([x + e * (w / 2 + 0.04), LOOKOUT.head + 0.02, D], [x + e * (w / 2 + 0.04), LOOKOUT.head + 0.16, 0.02], 0.05, 0.2);
}
/** The river side: doors, header, the name over them, and the small life along the foot of the wall. */
function front(k: Kit, s: (z: number) => number, sign: Sign, kept: number, open: number, shut: boolean, lit: number, locked: boolean) {
  const a = s(DOOR.z1), b = s(DOOR.z0), w = b - a, top = DOOR.top;
  // Header and jambs.
  k.paint(P.white).box(0.24, top - Y, 0.3, a - 0.1, Y, 0.0).box(0.24, top - Y, 0.3, b + 0.1, Y, 0.0); k.paint(Q.steelRed).box(w + 0.7, 0.34, 0.2, (a + b) / 2, top, 0.06); k.paint(P.iron).box(b - a + 9.4, 0.09, 0.42, (a + b) / 2 + 0.0, top + 0.34, 0.2).box(b - a + 9.4, 0.05, 0.05, (a + b) / 2, top + 0.24, 0.24).box(b - a + 9.4, 0.05, 0.05, (a + b) / 2, top + 0.24, 0.4);
  for (let x = a - 4.4; x < b + 4.6; x += 1.9) k.beam([x, top + 0.75, 0], [x, top + 0.36, 0.38], 0.05);
  k.paint(P.white).box(b - a + 9.6, 0.03, 0.62, (a + b) / 2, top + 0.72, 0.28);
  // Four leaves on two tracks. They stack in pairs.
  const foot = Y + 0.05, tall = top + 0.2 - foot;
  for (let i = 0; i < 4; i++) {
    // Only the outer pair can lap their neighbours on the other track.
    // The two meeting stiles close against a stop on the back of one.
    const L = w / 4 + (i === 1 || i === 2 ? -.008 : .06);
    const shut = a + w * (i + 0.5) / 4, away = i < 2 ? a - L / 2 - 0.02 - (i ? 0.1 : 0) : b + L / 2 + 0.02 + (i === 2 ? 0.1 : 0), x = shut + (away - shut) * open, z = i === 0 || i === 3 ? 0.24 : 0.4, wicket = i === 1, walk = wicket && !locked && open === 0;
    k.push().move(x, foot, z);
    const boards = 11, bw = L / boards;
    for (const face of [1, -1]) { k.push(); if (face < 0) k.turn(Math.PI); for (let j = 0; j < boards; j++) { const bx = -L / 2 + bw * (j + 0.5), gone = wicket && j >= 4 && j <= 6, y0 = gone ? 2.05 : 0.08; k.paint({ ...tint(P.teal, 0x23383a, 0.55 + hash(j, i) * 0.25), vary: 0.07 }).quad([bx - bw / 2 + 0.006, y0, 0.03], [bx + bw / 2 - 0.006, y0, 0.03], [bx + bw / 2 - 0.006, tall - 1.5, 0.03], [bx - bw / 2 + 0.006, tall - 1.5, 0.03]); } k.pop(); }
    // Frame, braces that run to the hanging corner, and lights along the top.
    for (const e of [-1, 1]) k.paint(P.white).box(0.15, tall, 0.09, e * (L / 2 - 0.075), 0, 0);
    const clear = L - .3;
    for (const y of [tall - .13, tall - 1.56, 2.05]) k.box(clear, .13, .086, 0, y, 0);
    if (wicket) {
      const end = clear / 2, jamb = .57;
      for (const e of [-1, 1]) k.box(end - jamb, .2, .086, e * (end + jamb) / 2, 0, 0);
      k.seeded(724, k => k.paint(P.iron).box(.09, tall, .02, L / 2 - .004, 0, -.054));
    } else k.box(clear, .2, .086, 0, 0, 0);
    k.paint(P.white);
    k.beam([-L / 2 + 0.12, 2.16, 0.02], [L / 2 - 0.12, tall - 1.58, 0.02], 0.07, 0.12); if (!wicket) k.beam([-L / 2 + 0.12, 0.2, 0.02], [L / 2 - 0.12, 2.04, 0.02], 0.07, 0.11);
    k.push().move(-L / 2 + 0.15, tall - 1.43, 0); bars(k, L - 0.3, 1.3, 5, 2, 0.04, 0.05, 0.02); k.pop();
    for (const face of [1, -1]) { k.push(); if (face < 0) k.turn(Math.PI); for (let c = 0; c < 5; c++) for (let r = 0; r < 2; r++) { const q = (L - 0.3) / 5; if (hash(c, r, i) < 0.12) k.paint(Q.ply); else k.paint(face > 0 ? P.glass : { c: 0x6f7d80, m: 3 }); k.quad([-L / 2 + 0.15 + q * c, tall - 1.43 + r * 0.65, 0.004], [-L / 2 + 0.15 + q * (c + 1), tall - 1.43 + r * 0.65, 0.004], [-L / 2 + 0.15 + q * (c + 1), tall - 0.78 + r * 0.65, 0.004], [-L / 2 + 0.15 + q * c, tall - 0.78 + r * 0.65, 0.004]); } k.pop(); }
    if (wicket) {
      // Fold the small leaf flush before sliding the big one. In an
      // unused but unboarded shop it stands open towards the apron.
      k.paint(P.white);
      for (const e of [-.535, .535]) k.box(.07, 2.05, .09, e, 0, 0);
      k.seeded(725, k => k.paint(P.iron).box(1, .03, .14, 0, 0, .02));
      k.push().move(-.5, .03, .05).turn(walk ? -Math.PI / 2 : 0);
      k.paint(tint(P.teal, 0x23383a, .3)).box(1, 2.01, .04, .5, 0, 0);
      k.seeded(726, k => {
        // Lapped boards, a scarred kick plate and three strap hinges.
        for (let j = 0; j < 5; j++) {
          k.paint(tint(P.teal, 0x23383a, .16 + hash(j, 86) * .28))
            .box(.196, 2, .009, .1 + j * .2, .006, .023);
        }
        k.paint(Q.zincOld).box(.955, .147, .006, .5, .027, .03);
        for (const y of [.32, 1.08, 1.8]) {
          k.paint(P.iron).box(.21, .041, .009, .088, y, .031)
            .cyl(.015, .1, -.006, y - .03, .034, 6);
          k.near(k => {
            for (const x of [.045, .16]) k.paint(Q.galv).push().move(x, y + .02, .035)
              .pitch(Math.PI / 2).cyl(.008, .005, 0, 0, 0, 6).pop();
          });
        }
        k.paint(P.iron).box(.072, .182, .008, .9, .871, .03);
        k.paint(P.brass).push().move(.9, 1, .033).pitch(Math.PI / 2).cyl(.021, .031, 0, 0, 0, 8).pop();
        k.paint(P.black).box(.01, .024, .003, .9, .9, .035);
      });
      k.paint(P.brass).ball(.033, .033, .03, .9, 1, .078, 8, 5);
      if (walk) k.solid(1, .08, .5, 0, 0, 2);
      k.pop();
    }
    k.paint(P.iron); for (const e of [-1, 1]) { k.push().move(e * (L / 2 - 0.5), tall + 0.1, 0).pitch(Math.PI / 2).cyl(0.13, 0.05, 0, -0.025, 0, 10).pop(); k.box(0.07, 0.24, 0.02, e * (L / 2 - 0.5), tall - 0.12, 0.05); }
    if (i === 1 || i === 2) k.seeded(911 + i, k => k.at((i === 1 ? 1 : -1) * (w / 8 - GRAB), 1.2, 0, 0, grab));
    else k.box(.05, .34, .05, L / 2 - .3, 1, .07);
    k.pop();
    if (walk) {
      for (const side of [-1, 1]) k.solid(L / 2 - .52, .2, x + side * (L / 4 + .26), z, Y, 5.6);
    } else k.solid(L, .2, x, z, Y, 5.6);
  }
  k.paint(P.iron).box(b - a + 0.2, 0.03, 0.05, (a + b) / 2, Y - 0.012, 0.24).box(b - a + 0.2, 0.03, 0.05, (a + b) / 2, Y - 0.012, 0.4);
  // The name.
  const mid = HALF, y = 9.2, h = 1.3, cream = mix(P.cream.c, Q.red.c, 0.1 + (1 - kept) * 0.42), z = 0.045;
  if (sign === 'astley' || sign === 'outside' || sign === 'none') { k.paint({ ...Q.red, c: sign === 'astley' ? 0xb9bdb6 : sign === 'outside' ? 0xd3d6d0 : 0x8c6d60, vary: 0.02 }); for (const [x0, x1] of [[-11.6, -3.8], [-3.8, 4.2], [4.2, 11.6]]) panel(k, [mid + x0, 9.12, 0.03], [mid + x1, 9.12, 0.03], [mid + x1, 10.62, 0.022], [mid + x0, 10.62, 0.022]); }
  // Two partners could not agree whose name came first, so in the end neither did.
  k.paint({ ...Q.red, c: mix(Q.red.c, P.cream.c, sign === 'astley' ? 0.5 : sign === 'outside' ? 0.66 : 0.15), vary: 0 }).letters('MARROW & VANE', 1.5, mid - 0.35, 9.12, sign === 'astley' || sign === 'outside' ? 0.034 : 0.026, { weight: 0.2 });
  if (sign === 'works' || sign === 'cooperative' || sign === 'closed') {
    // The second half was done on a different ladder, some years later, from a better tin.
    const gone = shut ? Math.min(0.34, 0.06 + kept * 0.1 + (0.62 - kept) * 0.5) : kept < 0.35 ? 0.1 : 0, gap = mid + 0.95;
    for (const [text, align, x, c] of [['BELLWETHER', 'right', gap, cream], ['AIR WORKS', 'left', gap + 1.35, mix(cream, 0xfff6de, shut ? 0 : 0.55)]] as const) {
      const worn = [...text].map((c, i) => c !== ' ' && hash(i, text.length, 5) < gone);
      k.paint({ c: mix(0x3a1f1a, Q.red.c, 0.35), m: Q.red.m, vary: 0 }).letters(text, h, x + 0.05, y - 0.06, z - 0.006, { weight: 0.22, align });
      k.paint({ c, m: 0, vary: 0.015 }).letters(text, h, x, y, z, { weight: 0.21, align });
      if (gone) k.paint({ ...Q.red, vary: 0.05 }); if (gone) worn.forEach((w, i) => { if (!w) return; const u = align === 'left' ? x + 0.4 + i * 1.12 : x - (text.length - i - 0.5) * 1.12, v = y + 0.15 + hash(i, 8) * 0.6; panel(k, [u - 0.45, v, z + 0.004], [u + 0.5, v + 0.1, z + 0.004], [u + 0.4, v + 0.55, z + 0.004], [u - 0.5, v + 0.42, z + 0.004]); });
    }
  }
  if (sign === 'cooperative') { k.paint({ ...P.river, vary: 0.05 }).box(7.6, 0.72, 0.05, mid + 6.6, 8.56, 0.05); k.paint({ c: 0xe2b04a, m: 0, vary: 0.04 }).letters('COOPERATIVE', 0.42, mid + 6.6, 8.71, 0.105, { weight: 0.075, hand: 0.05 }); k.paint(P.iron); for (const e of [-3.3, 3.3]) rod(k, [mid + 6.6 + e, 9.26, 0.06], [mid + 6.6 + e, 9.6, 0.02], 0.015); }
  if (sign === 'outside') k.paint({ c: 0x24435e, m: 0, vary: 0 }).letters('NORTHWATER AIR', 0.98, mid, 9.38, 0.048, { weight: 0.15, track: 0.4 });
  if (sign === 'astley') k.paint({ c: 0x31473f, m: 0, vary: 0 }).letters('ASTLEY ESTATES', 0.74, mid, 9.52, 0.048, { weight: 0.09, track: 0.42 });
  // Wall lamps on swan necks, one each side of the doors, and one over the door for people.
  for (const [x, on] of [[a - 4.6, true], [b + 3.8, kept > 0.3]] as const) swan(k, x, 6.35, 1.25, on && !shut && sign !== 'none');
  k.seeded(728, k => laps(k, a - .21, kept));
  const px = s(STEP.z);
  k.seeded(724, k => smallDoor(k, px, shut, kept, lit));
  // An old airscrew over it, because it was a good one.
  k.seeded(727, k => airscrew(k, px, kept));
  swan(k, px - 1.2, 5.05, 0.7, !shut && sign !== 'none');
  // Fire bucket rail, hose, and a bench for the sunny half of the morning.
  firePoint(k, s, shut, kept);
  k.seeded(725, k => yardBench(k, s(BENCH.z), kept));
}
function laps(k: Kit, end: number, kept: number) {
  // A turned lip keeps runoff out of the lower course.
  const left = .19;
  k.paint(tint(Q.steelRed, 0x724c32, 1 - kept));
  k.quad([left, LAP - .025, .041], [end, LAP - .025, .041], [end, LAP + .016, .012], [left, LAP + .016, .012]);
  k.paint(Q.rust).quad([left, LAP - .025, 0], [end, LAP - .025, 0], [end, LAP - .025, .041], [left, LAP - .025, .041]);
  for (let x = SHEET; x < end; x += SHEET) {
    k.paint(tint(Q.steelRed, 0x4c3026, k.rand() * .52));
    k.quad([x - .012, PLINTH, .015], [x, PLINTH, .029], [x, LAP, .015], [x - .012, LAP, .001]);
    k.paint(Q.rust).quad([x, PLINTH, .029], [x + .009, PLINTH, .014], [x + .009, LAP, 0], [x, LAP, .015]);
  }
  for (let x = SHEET / 4; x < end; x += SHEET / 2) for (const high of [true, false]) {
    const y = (high ? LAP + .095 : PLINTH + .112) + .017 * (k.rand() - .5);
    // The lower screws catch the spray from the paving and bleed first.
    const stain = k.rand() - kept * .4;
    if (stain > (high ? .58 : .31)) {
      const tip = y - (.028 + .057 * stain);
      k.paint(tint(Q.rust, 0x572f1b, stain)).tri([x - .012, y, .017], [x + .006, tip, .017], [x + .014, y, .017]);
    }
    // Square heads between the seams. Only the face reads from the apron.
    k.paint(stain > .31 ? Q.rust : Q.galv);
    k.quad([x - .016, y - .008, .02], [x + .008, y - .016, .024], [x + .016, y + .008, .023], [x - .008, y + .016, .019]);
  }
}

/** A lamp on a bent pipe with a shade like a hat. */
function swan(k: Kit, x: number, y: number, out: number, lit: boolean) {
  k.paint(P.iron).tube([[x, y, 0.02], [x, y + 0.34, out * 0.18], [x, y + 0.48, out * 0.55], [x, y + 0.32, out * 0.92], [x, y + 0.16, out]], 0.024, 6); k.box(0.13, 0.2, 0.03, x, y - 0.1, 0.02);
  k.paint(Q.enamel).lathe([[0.3, -0.1], [0.26, -0.02], [0.1, 0.08], [0.04, 0.16]], 12, x, y, out, { caps: false }); k.paint(lit ? { ...Q.enamelIn, glow: 0.35 } : Q.enamelIn).lathe([[0.1, 0.06], [0.29, -0.1]], 12, x, y, out, { caps: false }); k.paint(lit ? P.lamp : P.cream).ball(0.07, 0.085, 0.07, x, y - 0.03, out, 7, 5);
  if (lit) k.light(x, y - 0.12, out, { r: 13, p: 2.3, c: 0xffc27c });
}
function sideDoor(k: Kit, h: Rect) {
  const w = h.b - h.a, x = (h.a + h.b) / 2; k.paint(P.white).box(0.14, h.y1 - Y, 0.16, h.a - 0.06, Y, 0.02).box(0.14, h.y1 - Y, 0.16, h.b + 0.06, Y, 0.02).box(w + 0.4, 0.15, 0.18, x, h.y1, 0.02);
  // Propped open with a crankcase since about February.
  k.push().move(h.b + 0.02, Y + 0.03, 0.08).turn(-1.52); k.paint(tint(P.teal, 0x23383a, 0.3)).box(w - 0.06, h.y1 - Y - 0.1, 0.05, (w - 0.06) / 2, 0, 0); k.paint(P.white).box(w - 0.4, 0.09, 0.07, w / 2, 0.9, 0).box(w - 0.4, 0.09, 0.07, w / 2, 0.2, 0); k.pop(); k.paint(P.steel).push().move(h.b + 0.32, Y, 1.05).cyl(0.13, 0.2, 0, 0, 0, 9).cyl(0.06, 0.12, 0, 0.2, 0, 7).pop();
  k.paint(P.concrete).box(w + 0.3, 0.05, 0.9, x, Y - 0.02, 0.3); swan(k, x - 1.4, 4.75, 0.6, true);
  k.floor(w, 1.6, x, Y, 0);
}

function roof(k: Kit, kept: number, lit: number) {
  const L = (RUN + 0.42) / Math.cos(SLOPE), W = H.x1 - H.x0, over = 0.45, paint = (seed: number) => (c: number, r: number): Paint => { const v = hash(c, r, seed); return v < 0.12 + (1 - kept) * 0.25 ? tint(Q.roofRust, 0x5d4030, v * 2) : v > 0.93 ? Q.zinc : tint(Q.roof, v > 0.5 ? 0x969a92 : 0x64685f, Math.abs(v - 0.5) * 0.7); };
  for (const south of [true, false]) {
    k.push().move(south ? H.x0 - over : H.x1 + over, H.eave + 0.06 - 0.42 * Math.tan(SLOPE), south ? H.z1 + 0.42 : H.z0 - 0.42); if (!south) k.turn(Math.PI); k.pitch(-(Math.PI / 2 - SLOPE));
    const lights = ROOFLIGHTS.filter(r => (r.z0 > RIDGE) === south).map((r): Rect => { const u = south ? r.x0 - H.x0 + over : H.x1 + over - r.x1, d0 = (south ? H.z1 + 0.42 - r.z1 : r.z0 - H.z0 + 0.42) / Math.cos(SLOPE), d1 = (south ? H.z1 + 0.42 - r.z0 : r.z1 - H.z0 + 0.42) / Math.cos(SLOPE); return { a: u, b: u + r.x1 - r.x0, y0: d0, y1: d1 }; });
    sheeted(k, W + over * 2, [0, L * 0.26, L * 0.52, L * 0.77, L], () => L, lights, { sheet: 1.9, lap: 0.02, paint: paint(south ? 5 : 9) });
    for (const r of lights) { for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const w = (r.b - r.a) / 3, h = (r.y1 - r.y0) / 4, e = (n: number) => 0.03 + hash(i, j, n) * 0.02; k.paint({ ...(hash(i, j, 77) < 0.1 ? Q.zincOld : P.glass), ...(hash(i, j, 77) >= 0.1 && lit > 0 ? { ...AMBER_DIM, glow: 0.3 * lit } : {}) }).quad([r.a + w * i, r.y0 + h * j, e(1)], [r.a + w * (i + 1), r.y0 + h * j, e(2)], [r.a + w * (i + 1), r.y0 + h * (j + 1), e(3)], [r.a + w * i, r.y0 + h * (j + 1), e(4)]); } k.paint(P.white); for (let i = 0; i <= 3; i++) k.box(0.06, r.y1 - r.y0, 0.05, r.a + (r.b - r.a) * i / 3, r.y0, 0.04, { bottom: true }); }
    // Edge of the roof, and the gutter with its lean.
    k.paint(P.white).box(W + over * 2, 0.2, 0.05, W / 2 + over, -0.03, -0.1); for (const x of [0.02, W + over * 2 - 0.02]) k.box(0.05, L, 0.2, x, 0, -0.08);
    k.pop();
    const gz = south ? H.z1 + 0.5 : H.z0 - 0.5; k.paint(Q.galv); k.beam([H.x0 - over, H.eave - 0.12, gz], [H.x1 + over, H.eave - 0.2, gz], 0.15, 0.11); for (const x of [H.x0 + 0.3, H.x1 - 0.3, ...(south ? [-291.9] : [-292.2])]) { const w = south ? H.z1 + 0.09 : H.z0 - 0.09; k.tube([[x, H.eave - 0.2, gz], [x, H.eave - 0.55, w], [x, Y + 0.3, w], [x, Y + 0.1, w + (south ? 0.18 : -0.18)]], 0.055, 6); }
  }
  // Monitor: sill, lights, a small roof of its own and two gable ends.
  const M0 = MONITOR.z0, M1 = MONITOR.z1, sill = slopeAt(M1) + 0.02, head = 12.86;
  for (const south of [true, false]) k.at(south ? H.x0 : H.x1, 0, south ? M1 : M0, south ? 0 : Math.PI, k => {
    const W = H.x1 - H.x0; k.paint(P.white).box(W, 0.1, 0.12, W / 2, sill - 0.04, 0.03).box(W, 0.12, 0.12, W / 2, head - 0.12, 0.03);
    for (let i = 0; i < 10; i++) window_(k, { a: i * 4 + 0.14, b: i * 4 + 3.86, y0: sill + 0.04, y1: head - 0.1, kind: 'high' }, 700 + i + (south ? 20 : 0), lit * 0.8, kept, false);
    for (let i = 0; i <= 10; i++) k.paint(P.white).box(0.2, head - sill, 0.08, Math.max(0.1, Math.min(W - 0.1, i * 4)), sill, 0.02);
  });
  const ry = 0.68, rl = Math.hypot(5.45, ry), ra = Math.atan2(ry, 5.45);
  for (const south of [true, false]) { k.push().move(south ? H.x0 - 0.5 : H.x1 + 0.5, head - 0.03, south ? RIDGE + 5.45 : RIDGE - 5.45); if (!south) k.turn(Math.PI); k.pitch(-(Math.PI / 2 - ra)); sheeted(k, W + 1, [0, rl], () => rl, [], { sheet: 1.9, paint: paint(south ? 21 : 27) }); k.paint(P.white).box(W + 1, 0.16, 0.05, W / 2 + 0.5, -0.02, -0.09); for (const x of [0.02, W + 0.98]) k.box(0.05, rl, 0.16, x, 0, -0.07); k.pop(); }
  k.paint(Q.galv).box(W + 1, 0.07, 0.34, (H.x0 + H.x1) / 2, H.ridge - 0.02, RIDGE);
  for (const east of [true, false]) k.at(east ? H.x1 : H.x0, 0, east ? M1 : M0, east ? Math.PI / 2 : -Math.PI / 2, k => {
    sheeted(k, 10, [sill - 0.05, 12.2, 13.45], s => roofAt(M0 + s) - 0.03, east ? [] : [{ a: M0 * -1 - 15.4, b: M0 * -1 - 10.6, y0: 12.0, y1: 12.78 }], { sheet: 1.05, paint: ironwork(east ? 88 : 91, kept), split: [5] });
    if (!east) window_(k, { a: -M0 - 15.4, b: -M0 - 10.6, y0: 12.0, y1: 12.78, kind: 'gable' }, 901, lit, kept, false);
    else { k.paint(P.white); for (let i = 0; i < 5; i++) k.push().move(5, 12.1 + i * 0.16, 0.03).pitch(0.5).box(1.8 - i * 0.12, 0.13, 0.02).pop(); }
  });
  // Cowls, the office stovepipe, and a sock that tells you what the water will be like.
  for (const x of [-303, -289.5]) { k.paint(Q.galv).lathe([[0.24, 0], [0.22, 0.4]], 10, x, H.ridge, RIDGE, { caps: false }).lathe([[0.3, 0.44], [0.36, 0.62], [0.2, 0.86], [0.02, 0.92]], 10, x, H.ridge, RIDGE, { caps: false }).lathe([[0.02, 0.45], [0.3, 0.44]], 10, x, H.ridge, RIDGE, { caps: false }); }
  k.paint(P.black).cyl(0.11, 2.4, -310.2, slopeAt(4.6) - 0.1, 4.6, 9).lathe([[0.2, 0], [0.02, 0.14]], 9, -310.2, slopeAt(4.6) + 2.42, 4.6, { caps: false });
  // The stove downstairs, whose flue came off a boat and still has her number on it, on the side nobody can see.
  k.paint({ c: 0x57504b, m: 2, vary: 0.05 }).lathe([[0.2, -0.04], [0.13, 0.1]], 9, STOVE.x + 0.12, slopeAt(STOVE.z - 0.18) + 0.06, STOVE.z - 0.18, { caps: false }); k.paint({ c: 0x4a4542, m: 2, vary: 0.05 }).cyl(0.085, 1.35, STOVE.x + 0.12, slopeAt(STOVE.z - 0.18), STOVE.z - 0.18, 9).lathe([[0.19, 1.42], [0.02, 1.58]], 9, STOVE.x + 0.12, slopeAt(STOVE.z - 0.18), STOVE.z - 0.18, { caps: false }).lathe([[0.02, 1.43], [0.19, 1.42]], 9, STOVE.x + 0.12, slopeAt(STOVE.z - 0.18), STOVE.z - 0.18, { caps: false }); for (const s of [-1, 1]) rod(k, [STOVE.x + 0.12 + s * 0.08, slopeAt(STOVE.z - 0.18) + 1.3, STOVE.z - 0.18], [STOVE.x + 0.12 + s * 0.12, slopeAt(STOVE.z - 0.18) + 1.45, STOVE.z - 0.18], 0.008, 3);
  const mx = H.x1 - 1.2, my = H.ridge; k.paint(P.white).lathe([[0.05, 0], [0.03, 3.6]], 7, mx, my - 0.1, RIDGE); k.paint(P.iron); rod(k, [mx, my + 1.6, RIDGE], [mx - 1.6, my, RIDGE], 0.01, 3); rod(k, [mx, my + 1.6, RIDGE], [mx, my - 0.3, RIDGE - 1.8], 0.01, 3); rod(k, [mx, my + 1.6, RIDGE], [mx, my - 0.3, RIDGE + 1.8], 0.01, 3);
  { const d: V3 = [0.93, 0, 0.37]; const ring = (t: number): V3[] => { const r = 0.27 - 0.15 * t, c: V3 = [mx + 0.08 + d[0] * t * 2.1, my + 3.28 - 0.34 * t * t, RIDGE + d[2] * t * 2.1]; return Array.from({ length: 9 }, (_, i): V3 => { const a = -i / 9 * 6.2832; return [c[0] - d[2] * Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + d[0] * Math.cos(a) * r]; }); };
    for (let i = 0; i < 5; i++) { const q = { ...(i % 2 ? P.cream : P.mustard), m: 5 as const, wind: 0.32 + i * 0.13, vary: 0.02 }; k.paint(q).skin([ring(i / 5), ring((i + 1) / 5)]); k.skin([ring((i + 1) / 5), ring(i / 5)]); } }
}
