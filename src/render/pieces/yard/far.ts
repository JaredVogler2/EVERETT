// The works from the other side of the river, which is how the town knows it.
// Same measurements as the real thing, same tins of paint, a bigger brush.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { LAND } from '../../../core/places.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, hash, mix, panel, plate, tint } from './bits.ts';
import { OUT, POLES, slipAt } from './ground.ts';
import { DOOR, H, HOLES, LOOKOUT, MONITOR, RIDGE, ROOFLIGHTS, SIGNS, UP, Y, num, shutUp, slopeAt, word, type Hole, type Sign } from './plan.ts';

const { PI } = Math, GX = LAND.gate, SHORE = LAND.westShore, K = LAND.kitchen, EAVE = 4.72, PEAK = 6.45, MID = (K.z0 + K.z1) / 2;
/** The one that matters: Linus's end of the long window, seen through the east wall. */
const OFFICE_PANE: Hole = HOLES.east.find(h => h.a === -1.0)!;
const GRASS: Paint = { c: 0x767350, m: M.ground, v: 5 }, REED = tint(P.reed, 0x6f6a44, 0.55), WORN = tint(P.pier, 0x4b4238, 0.45);
const DUSK: Paint = { c: 0x6d4b30, m: M.glass, vary: 0.02 }, DARK: Paint = { c: 0x4b4f55, m: M.glass, vary: 0.03 };

/** Same quad facing a chosen way. `s` runs left to right as you look at it from outside. */
const east = (k: Kit, x: number, z0: number, z1: number, y0: number, y1: number) => k.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]);
const south = (k: Kit, z: number, x0: number, x1: number, y0: number, y1: number) => k.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
const north = (k: Kit, z: number, x0: number, x1: number, y0: number, y1: number) => k.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]);
const flat = (k: Kit, x0: number, z0: number, x1: number, z1: number, y: number) => k.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);

export function yardFar(o?: Options): Mesh {
  const k = new Kit(3303), sign = word<Sign>(o, 'sign', 'works', SIGNS), shut = shutUp(o), kept = num(o, 'kept', shut || sign === 'none' ? 0.2 : 0.62, 0, 1), lit = num(o, 'lit', shut || sign === 'none' ? 0 : 1, 0, 1); k.ground(Y, 0.6, 0.62);
  land(k); pier(k); works(k, sign, kept, lit); if (shut) doors(k); else inside(k, lit); canteen(k, o?.mess === 0 ? 0 : lit); gate(k, sign, lit); odds(k, lit);
  return k.build();
}

/** The office, late. A window's worth of light, and what it does to the iron round it. Put it with yardFar and switch it by hand. Only ever seen across four hundred yards of water, where a light in the dark looks a good deal bigger than the window it is in. */
export function yardLamp(): Mesh {
  const k = new Kit(5), h = OFFICE_PANE, x = H.x1 + 0.06, w = (h.b - h.a) / 4, t = (h.y1 - h.y0) / 3, y = (h.y0 + h.y1) / 2, z = (h.a + h.b) / 2;
  k.push().move(x, y, z).size(1, 2.3, 2.3).move(-x, -y, -z);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.paint({ c: mix(0xd98a3c, 0xf0b862, hash(i, j)), m: M.lamp, glow: 0.55 + hash(j, i) * 0.25, vary: 0 }), east(k, x, h.a + w * i + 0.035, h.a + w * (i + 1) - 0.035, h.y0 + t * j + 0.035, h.y0 + t * (j + 1) - 0.035);
  k.paint({ ...P.white, c: 0x4a3f33 }); for (let i = 1; i < 4; i++) east(k, x + 0.005, h.a + w * i - 0.035, h.a + w * i + 0.035, h.y0, h.y1); for (let j = 1; j < 3; j++) east(k, x + 0.005, h.a, h.b, h.y0 + t * j - 0.035, h.y0 + t * j + 0.035);
  // Somebody is standing in it. Just the one.
  k.paint({ c: 0x2c211b, m: M.paint, vary: 0 }); k.push().move(x + 0.01, h.y0, h.a + 1.1).turn(PI / 2); plate(k, [[-0.26, 0], [0.26, 0], [0.25, 0.42], [0.1, 0.56], [-0.1, 0.56], [-0.25, 0.42]]); plate(k, Array.from({ length: 8 }, (_, i): V2 => [Math.cos(i * PI / 4) * 0.11, 0.7 + Math.sin(i * PI / 4) * 0.14])); k.pop().pop();
  k.light(x + 0.5, (h.y0 + h.y1) / 2, (h.a + h.b) / 2, { r: 14, p: 2.2, name: 'officeLamp', c: 0xffc06a }); k.anchor('office.far', x, (h.y0 + h.y1) / 2, (h.a + h.b) / 2);
  return k.build();
}

function land(k: Kit) {
  for (const [x0, z0, x1, z1, c] of [[-330, -60, -272, -34, GRASS], [-272, -60, -247, -34, GRASS], [-330, 14, -292, 45, GRASS], [-292, 25, -258, 45, GRASS], [-272, -34, -247, -11, OUT.slab], [-272, -11, -247, 14, OUT.pale], [-292, 8, -272, 25, OUT.slab], [-272, 14, -247, 40, OUT.slab], [-247, -60, SHORE, -27.8, GRASS], [-247, 2.9, SHORE, 21, OUT.ballast], [-247, 21, SHORE, 45, GRASS], [-247, -16.2, SHORE, -2.9, OUT.ballast]] as const) { k.paint({ ...c, vary: 0.05 }); flat(k, x0, z0, x1, z1, Y); }
  k.paint(P.iron); for (const s of [-0.72, 0.72]) k.box(0.07, 0.12, 105, LAND.track + s, Y, -7.5, { bottom: true });
  // Timber where boats come alongside, mud where they do not.
  const wall = (z0: number, z1: number) => { const n = Math.round((z1 - z0) / 2.6); for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, h = 0.45 + hash(i, 4) * 0.2; k.paint({ ...P.slime, vary: 0.12 }); east(k, SHORE, a, b, -0.6, h); k.paint({ ...P.pile, vary: 0.14 }); east(k, SHORE, a, b, h, Y); k.paint(P.pile).box(0.26, 2.6, 0.26, SHORE + 0.24, Y - 2.3, (a + b) / 2, { bottom: true }); } k.paint(P.timber).box(0.34, 0.24, z1 - z0, SHORE - 0.1, Y - 0.08, (z0 + z1) / 2); }; wall(-16.2, -2.75); wall(2.75, 21);
  for (const [z0, z1] of [[-60, -27.8], [21, 45]] as const) { const n = Math.round((z1 - z0) / 4), at = (z: number, t: number): V3 => [SHORE - 1.4 + t * 4.4 + (t > 0.2 ? Math.sin(z * 0.7) * 0.5 + (hash(z, 6) - 0.5) * 0.9 : 0), t < 0.05 ? Y - 0.02 : Y - 0.12 - 2.5 * t * t - 0.35 * t, z]; for (let i = 0; i < n; i++) for (const [a, b, c] of [[0, 0.35, GRASS], [0.35, 0.72, P.mud], [0.72, 1.05, P.slime]] as const) { const p = z0 + (z1 - z0) * i / n, q = z0 + (z1 - z0) * (i + 1) / n; k.paint({ ...c, vary: 0.13 }).quad(at(q, a), at(q, b), at(p, b), at(p, a)); }
    k.paint({ ...REED, wind: 0.3 }); for (let i = 0; i < n * 5; i++) { const z = z0 + k.rand() * (z1 - z0), p = at(z, 0.55 + k.rand() * 0.4), h = 1 + k.rand() * 0.6; k.tri([p[0], p[1] - 0.1, z + 0.16], [p[0], p[1] - 0.1, z - 0.16], [p[0] + 0.1, p[1] + h, z + (k.rand() - 0.5) * 0.5]); } }
  // The slip.
  const { z, w } = LAND.slipway, c0 = -242.6, c1 = -229.4; k.paint({ ...OUT.slab, c: 0x7b7568 }); flat(k, -247, z - w / 2, c0, z + w / 2, Y); for (const [a, b, c] of [[0, 0.45, WORN], [0.45, 0.72, P.slime], [0.72, 1, P.slime]] as const) { const x0 = c0 + (c1 - c0) * a, x1 = c0 + (c1 - c0) * b; k.paint({ ...c, vary: 0.05 }).quad([x0, slipAt(x0), z + w / 2], [x1, slipAt(x1), z + w / 2], [x1, slipAt(x1), z - w / 2], [x0, slipAt(x0), z - w / 2]); }
  for (const s of [-1, 1]) { k.paint(P.concrete).beam([-247, Y + 0.02, z + s * (w / 2 + 0.14)], [c0, Y + 0.02, z + s * (w / 2 + 0.14)], 0.3, 0.24).beam([c0, Y + 0.02, z + s * (w / 2 + 0.14)], [c1, slipAt(c1) + 0.05, z + s * (w / 2 + 0.14)], 0.3, 0.24); k.paint(P.iron).beam([c0, Y + 0.04, z + s * 1.25], [c1, slipAt(c1) + 0.05, z + s * 1.25], 0.08, 0.05); }
}

function pier(k: Kit) {
  const { x0, x1, z } = LAND.yardPier, y = LAND.pierDeck, w = x1 - x0; k.paint(tint(P.pier, 0x776a5d, 0.4)); for (let i = 0; i < 8; i++) k.box(w / 8 - 0.02, 0.05, z * 2, x0 + w * (i + 0.5) / 8, y, 0, { bottom: true }); k.box(13, 0.05, 3.1, x1 - 6.5, y, -z - 1.55, { bottom: true });
  k.paint(P.timber); for (const q of [-z + 0.1, z - 0.1]) k.box(w, 0.26, 0.2, (x0 + x1) / 2, y - 0.26, q); k.box(0.2, 0.26, z * 2, x1 - 0.05, y - 0.26, 0).box(13, 0.26, 0.2, x1 - 6.5, y - 0.26, -z - 2.95).box(0.2, 0.26, 3, x1 - 0.05, y - 0.26, -z - 1.5);
  for (let x = x0 + 7.95; x <= x1 + 0.1; x += 4.55) for (const q of [-z + 0.1, z - 0.1]) { k.paint(P.slime).box(0.32, 1.0, 0.32, x, -0.5, q, { bottom: true, top: true }); k.paint(P.pile).box(0.29, 1.5 + (q > 0 && hash(x) > 0.55 ? 0.9 : 0), 0.29, x, 0.45, q, { bottom: true }); } for (const x of [x1 - 12.6, x1 - 8.4, x1 - 4.2, x1 - 0.2]) k.paint(P.pile).box(0.33, 3.2, 0.33, x, -0.6, -z - 2.95, { bottom: true });
  k.paint(P.white).box(w - 15, 0.06, 0.12, x0 + 0.6 + (w - 14) / 2, y + 1.0, -z + 0.12).box(w - 15, 0.1, 0.04, x0 + 0.6 + (w - 14) / 2, y + 0.5, -z + 0.12); for (let x = x0 + 1.2; x < x1 - 14; x += 4.9) k.box(0.09, 1.02, 0.09, x, y, -z + 0.12, { bottom: true });
  for (const x of [x0 + 8, x0 + 24, x0 + 40, x1 - 1.4]) { const e = x > x1 - 5, q = -z + (e ? -2.7 : 0.32), a = e ? -0.52 : 0.52; k.paint(P.iron).box(0.11, 3.2, 0.11, x, y, q, { bottom: true }).beam([x, y + 3.2, q], [x + a, y + 3.3, q], 0.05); k.box(0.34, 0.12, 0.34, x + a, y + 3.12, q); k.paint(P.lamp).box(0.17, 0.12, 0.17, x + a, y + 3.0, q); }
  k.paint(P.river).box(1.35, 1.1, 0.08, x1 - 17.5, y + 0.95, -z + 0.2); k.paint(P.timber).box(0.1, 2.1, 0.1, x1 - 18.1, y, -z + 0.2).box(0.1, 2.1, 0.1, x1 - 16.9, y, -z + 0.2).box(1.75, 0.5, 0.45, x1 - 9.6, y, -z + 0.5);
  k.paint(P.black); for (const x of [LAND.berthWest.x + 8.6, LAND.berthWest.x - 7.4]) k.box(0.3, 0.48, 0.3, x, y, z - 0.42, { bottom: true });
}

function works(k: Kit, sign: Sign, kept: number, lit: number) {
  const iron = (c: number, seed: number): Paint => { const r = hash(c, seed), v = hash(c + 40, seed) - 0.5; return { ...(r < 0.07 + (1 - kept) * 0.1 ? Q.zinc : r < 0.1 ? Q.primer : r > 0.94 ? tint(Q.red, 0x9b5f4a, 0.5) : tint(Q.red, v > 0 ? 0xa56a55 : 0x55332a, Math.abs(v) * 0.42 + (1 - kept) * 0.2)), vary: 0.02 }; };
  const up = (a: V3, b: V3, ya: number, yb: number) => panel(k, a, b, [b[0], yb, b[2]], [a[0], ya, a[2]]);
  // Front, sheet by sheet. Then the two long sides.
  const cuts = [8, 5.2, 2.4, -0.4, -3.2, -6, -8.8, -11.6, DOOR.z1, -18.2, -22, -25.8, DOOR.z0, -31.7, -34];
  for (let i = 0; i + 1 < cuts.length; i++) { const a = cuts[i], b = cuts[i + 1], over = a <= DOOR.z1 && b >= DOOR.z0, y0 = over ? DOOR.top : Y; k.paint(iron(i, 3)); if (!over) { up([H.x1, Y, a], [H.x1, Y, b], 6.2, 6.2); k.paint(iron(i, 4)); } up([H.x1, over ? y0 : 6.2, a], [H.x1, over ? y0 : 6.2, b], slopeAt(a), slopeAt(b)); }
  for (const s of [1, -1]) for (let i = 0; i < 10; i++) { const a = H.x0 + i * 4, b = a + 4, z = s > 0 ? H.z1 : H.z0; k.paint(iron(i, s > 0 ? 7 : 9)); if (s > 0) up([a, Y, z], [b, Y, z], H.eave, H.eave); else up([b, Y, z], [a, Y, z], H.eave, H.eave); }
  k.paint(P.concrete).box(0.12, 0.34, 22.5, H.x1 + 0.02, Y, -3.25, { bottom: true }).box(40, 0.34, 0.12, -292, Y, H.z1 + 0.02, { bottom: true });
  const pane = (h: Hole, side: 'east' | 'south' | 'north', i: number) => { const put = (a: number, b: number, y0: number, y1: number, d: number) => side === 'east' ? east(k, H.x1 + d, a, b, y0, y1) : side === 'south' ? south(k, H.z1 + d, a, b, y0, y1) : north(k, H.z0 - d, a, b, y0, y1); k.paint(P.white); put(h.a - 0.09, h.b + 0.09, h.y0 - 0.12, h.y1 + 0.09, 0.03); const n = 4, m = 3, w = (h.b - h.a) / n, t = (h.y1 - h.y0) / m; for (let c = 0; c < n; c++) for (let r = 0; r < m; r++) { const v = hash(c + i * 7, r, side.length); k.paint(v < 0.07 ? Q.ply : h === OFFICE_PANE ? DARK : { ...DUSK, c: mix(DUSK.c, 0x565a60, 0.35 + v * 0.4), glow: lit * (0.1 + v * 0.16) }); put(h.a + w * c + 0.035, h.a + w * (c + 1) - 0.035, h.y0 + t * r + 0.035, h.y0 + t * (r + 1) - 0.035, 0.045); } };
  HOLES.east.forEach((h, i) => { if (h.kind === 'high') pane(h, 'east', i); }); HOLES.south.forEach((h, i) => { if (h.kind === 'high') pane(h, 'south', i); }); HOLES.north.forEach((h, i) => { if (h.kind === 'high' || h.kind === 'tall') pane(h, 'north', i); });
  k.paint(tint(P.teal, 0x23383a, 0.4)).box(1.1, 0.9, 1.0, (LOOKOUT.x0 + LOOKOUT.x1) / 2, UP, H.z1 + 0.5).paint(P.white).box(1.2, 1.2, 1.05, (LOOKOUT.x0 + LOOKOUT.x1) / 2, UP + 0.95, H.z1 + 0.5);
  // The doors stand open whenever there is anybody to open them.
  k.paint(P.white).box(0.3, DOOR.top - Y, 0.24, H.x1, Y, DOOR.z1 + 0.1).box(0.3, DOOR.top - Y, 0.24, H.x1, Y, DOOR.z0 - 0.1).box(0.62, 0.05, 24.6, H.x1 + 0.28, DOOR.top + 0.72, -22); const L = 3.8, tall = DOOR.top - Y;
  for (const [z, x] of [[DOOR.z1 + L / 2 + 0.1, 0.3], [DOOR.z0 - L / 2 - 0.1, 0.3]] as const) { k.paint(tint(P.teal, 0x23383a, 0.6)); east(k, H.x1 + x, z - L / 2, z + L / 2, Y, Y + tall); k.paint(P.white); const X = H.x1 + x + 0.02; for (const y of [0.05, 2.05, tall - 1.55, tall - 0.1]) east(k, X, z - L / 2, z + L / 2, Y + y, Y + y + 0.16); for (const e of [-1, 1]) east(k, X, z + e * (L / 2 - 0.08) - 0.08, z + e * (L / 2 - 0.08) + 0.08, Y, Y + tall); k.beam([X, Y + 2.2, z - L / 2 + 0.1], [X, Y + tall - 1.6, z + L / 2 - 0.1], 0.03, 0.13); k.paint(P.glass); for (let i = 0; i < 4; i++) east(k, X + 0.01, z - L / 2 + 0.2 + i * 0.87, z - L / 2 + 1.0 + i * 0.87, Y + tall - 1.35, Y + tall - 0.15); }
  k.paint(P.teal); east(k, H.x1 + 0.08, 4.6, 5.6, Y + 0.1, Y + 2.2); k.paint(P.white).box(0.06, 2.3, 1.2, H.x1 + 0.01, Y, 5.1);
  name(k, sign, kept);
  // Roof, lights and all, and the little roof on top of it.
  const roof = (s: number, z0: number, y0: number, z1: number, y1: number, x0: number, x1: number, n: number, seed: number) => { for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, v = hash(i, seed); k.paint({ ...(v < 0.2 ? tint(Q.roofRust, 0x5d4030, v) : v > 0.92 ? Q.zinc : tint(Q.roof, v > 0.5 ? 0x969a92 : 0x64685f, Math.abs(v - 0.5) * 0.6)), vary: 0.03 }); if (s > 0) panel(k, [a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1]); else panel(k, [b, y0, z0], [a, y0, z0], [a, y1, z1], [b, y1, z1]); } };
  const M0 = MONITOR.z0, M1 = MONITOR.z1, sill = slopeAt(M1), head = 12.86, low = H.eave - 0.08; roof(1, H.z1 + 0.42, low, M1, sill + 0.06, H.x0 - 0.45, H.x1 + 0.45, 11, 5); roof(-1, H.z0 - 0.42, low, M0, sill + 0.06, H.x0 - 0.45, H.x1 + 0.45, 11, 9); roof(1, RIDGE + 5.45, head, RIDGE, H.ridge + 0.04, H.x0 - 0.5, H.x1 + 0.5, 7, 21); roof(-1, RIDGE - 5.45, head, RIDGE, H.ridge + 0.04, H.x0 - 0.5, H.x1 + 0.5, 7, 27);
  k.paint({ ...DUSK, glow: lit * 0.12 }); for (const r of ROOFLIGHTS) { const s = r.z0 > RIDGE ? 1 : -1, a = s > 0 ? r.z1 : r.z0, b = s > 0 ? r.z0 : r.z1, y = (z: number) => slopeAt(z) + 0.12; if (s > 0) k.quad([r.x0, y(a), a], [r.x1, y(a), a], [r.x1, y(b), b], [r.x0, y(b), b]); else k.quad([r.x1, y(a), a], [r.x0, y(a), a], [r.x0, y(b), b], [r.x1, y(b), b]); }
  for (const s of [1, -1]) { const z = s > 0 ? M1 : M0; for (let i = 0; i < 10; i++) { const a = H.x0 + i * 4 + 0.16, b = a + 3.68, v = hash(i, s); k.paint({ ...DUSK, c: mix(DUSK.c, 0x565a60, 0.3 + v * 0.4), glow: lit * (0.06 + v * 0.12) }); if (s > 0) south(k, z, a, b, sill, head); else north(k, z, a, b, sill, head); } k.paint(P.white).box(40, 0.14, 0.1, -292, sill - 0.05, z + s * 0.03).box(40, 0.12, 0.1, -292, head - 0.12, z + s * 0.03); for (let i = 0; i <= 10; i++) k.box(0.22, head - sill, 0.08, H.x0 + i * 4, sill, z + s * 0.02, { top: true, bottom: true }); }
  k.paint(iron(3, 88)); up([H.x1, sill - 0.05, M1], [H.x1, sill - 0.05, RIDGE], head, H.ridge); k.paint(iron(5, 88)); up([H.x1, sill - 0.05, RIDGE], [H.x1, sill - 0.05, M0], H.ridge, head); k.paint(P.white); east(k, H.x1 + 0.03, RIDGE - 0.8, RIDGE + 0.8, 12.1, 12.9);
  const x = H.x1 + 0.45; for (const [z0, y0, z1, y1] of [[H.z1 + 0.42, low, M1, sill + 0.06], [M0, sill + 0.06, H.z0 - 0.42, low], [RIDGE + 5.45, head, RIDGE, H.ridge + 0.04], [RIDGE, H.ridge + 0.04, RIDGE - 5.45, head]] as const) k.paint(P.white).beam([x, y0 - 0.06, z0], [x, y1 - 0.06, z1], 0.06, 0.2); k.paint(Q.galv).box(41, 0.08, 0.34, -292, H.ridge, RIDGE).box(40.9, 0.12, 0.16, -292, H.eave - 0.2, H.z1 + 0.5).box(40.9, 0.12, 0.16, -292, H.eave - 0.2, H.z0 - 0.5).box(0.1, 6.6, 0.1, H.x1 - 0.3, Y + 0.2, H.z1 + 0.09);
  k.paint(Q.galv); for (const q of [-303, -289.5]) k.lathe([[0.22, 0], [0.22, 0.44], [0.36, 0.6], [0.02, 0.92]], 7, q, H.ridge, RIDGE, { caps: false }); k.paint(P.black).cyl(0.11, 2.5, -310.2, slopeAt(4.6), 4.6, 5);
  const mx = H.x1 - 1.2, my = H.ridge; k.paint(P.white).box(0.08, 3.6, 0.08, mx, my, RIDGE, { bottom: true }); for (let i = 0; i < 3; i++) { const g = (t: number): V3[] => { const r = 0.27 - 0.15 * t; return Array.from({ length: 5 }, (_, j): V3 => { const a = -j / 5 * 2 * PI; return [mx + 0.08 + t * 1.95 - 0.37 * Math.cos(a) * r, my + 3.28 - 0.34 * t * t + Math.sin(a) * r, RIDGE + t * 0.78 + 0.93 * Math.cos(a) * r]; }); }; k.paint({ ...(i % 2 ? P.cream : P.mustard), m: M.cloth, wind: 0.32 + i * 0.2 }).skin([g(i / 3), g((i + 1) / 3)]); }
  // Lamps by the doors.
  for (const z of [DOOR.z1 + 4.6, DOOR.z0 - 3.8]) { k.paint(P.iron).beam([H.x1, 6.5, z], [H.x1 + 1.2, 6.75, z], 0.05); k.paint(Q.enamel).box(0.5, 0.16, 0.5, H.x1 + 1.25, 6.34, z); if (lit > 0) k.paint(P.lamp).box(0.18, 0.1, 0.18, H.x1 + 1.25, 6.24, z); }
}
/** Read by everybody on the ferry, twice a day, for free. */
function name(k: Kit, sign: Sign, kept: number) {
  k.push().move(H.x1, 0, H.z1).turn(PI / 2); const mid = (H.z1 - H.z0) / 2, cream = mix(P.cream.c, Q.red.c, 0.1 + (1 - kept) * 0.42), gap = mid + 0.95;
  if (sign === 'astley' || sign === 'outside' || sign === 'none') k.paint({ c: sign === 'astley' ? 0xb9bdb6 : sign === 'outside' ? 0xd3d6d0 : 0x8c6d60, m: M.paint, vary: 0.02 }).quad([mid - 11.6, 9.12, 0.03], [mid + 11.6, 9.12, 0.03], [mid + 11.6, 10.62, 0.03], [mid - 11.6, 10.62, 0.03]);
  if (sign !== 'astley' && sign !== 'outside' && sign !== 'none') { k.paint({ c: cream, m: M.paint, vary: 0.015 }).letters('BELLWETHER', 1.3, gap, 9.2, 0.045, { weight: 0.21, align: 'right' }); k.paint({ c: mix(cream, 0xfff6de, sign === 'closed' ? 0 : 0.55), m: M.paint, vary: 0.015 }).letters('AIR WORKS', 1.3, gap + 1.35, 9.2, 0.045, { weight: 0.21, align: 'left' }); }
  if (sign === 'cooperative') { k.paint({ ...P.river, vary: 0.05 }).box(7.6, 0.72, 0.05, mid + 6.6, 8.56, 0.05); k.paint({ c: 0xe2b04a, m: M.paint, vary: 0 }).letters('COOPERATIVE', 0.42, mid + 6.6, 8.71, 0.105, { weight: 0.075 }); }
  if (sign === 'outside') k.paint({ c: 0x24435e, m: M.paint, vary: 0 }).letters('NORTHWATER AIR', 0.98, mid, 9.38, 0.048, { weight: 0.15, track: 0.4 });
  if (sign === 'astley') k.paint({ c: 0x31473f, m: M.paint, vary: 0 }).letters('ASTLEY ESTATES', 0.74, mid, 9.52, 0.048, { weight: 0.09, track: 0.42 }); k.pop();
}
/** Pulled to, and a chain on them. */
function doors(k: Kit) { const n = 4, w = (DOOR.z1 - DOOR.z0) / n; for (let i = 0; i < n; i++) { const a = DOOR.z0 + w * i, b = a + w; k.paint(tint(P.teal, 0x23383a, 0.55 + hash(i, 5) * 0.2)); east(k, H.x1 + 0.12, a, b, Y, DOOR.top); k.paint(P.white); for (const y of [Y + 0.05, Y + 2.05, DOOR.top - 1.55, DOOR.top - 0.2]) east(k, H.x1 + 0.14, a, b, y, y + 0.16); for (const z of [a, b - 0.15]) east(k, H.x1 + 0.14, z, z + 0.15, Y, DOOR.top); } }
/** What shows through the doors. Floor, dark, and the far windows with the sky in them. */
function inside(k: Kit, lit: number) {
  k.openSky(0.4); k.paint({ ...OUT.slab, c: 0x77716a }); flat(k, H.x0 + 0.3, -33.8, H.x1, -4, Y + 0.02); k.openSky(0.2); k.paint({ c: 0x4a4038, m: M.wood, vary: 0.04 }); east(k, H.x0 + 0.3, -33.8, -4, Y, H.eave); k.paint(Q.dado); east(k, H.x0 + 0.34, -33.8, -4, Y, 3.3);
  k.openSky(1); for (const h of HOLES.west) if ((h.kind === 'low' || h.kind === 'high') && h.a < -5) for (let i = 0; i < 2; i++) { const w = (h.b - h.a) / 2; k.paint({ c: hash(h.a, i, h.y0) < 0.12 ? 0x8a7552 : 0xb4c0c4, m: M.paint, vary: 0.04 }); east(k, H.x0 + 0.36, h.a + w * i + 0.05, h.a + w * (i + 1) - 0.05, h.y0, h.y1); }
  k.openSky(0.3); k.paint(Q.steelRed); for (const x of [-300, -288, -276]) { k.box(0.24, H.eave - Y - 0.5, 0.24, x, Y, -33.6, { bottom: true, top: true }); k.box(0.16, 0.2, 30, x, 8.4, -19); } k.box(38, 0.24, 0.2, -291, 8.1, -21);
  // The one that is nearly ready.
  k.openSky(0.5); const { c: body } = { ...P.cream }; k.push().move(-278, Y + 0.26, -26.6).turn(-PI / 2); k.paint({ c: body, m: M.metal, vary: 0.03 }); k.box(3.4, 1.15, 1.0, 0.6, 1.5, 0); k.beam([-1.0, 2.1, 0], [-5.2, 2.35, 0], 0.5, 0.75); k.box(1.5, 0.16, 10.8, 0.7, 2.95, 0).box(0.7, 1.3, 0.08, -5.1, 2.4, 0).box(0.8, 0.07, 3.0, -5.0, 2.5, 0); k.paint(Q.enamel).box(0.8, 0.95, 0.95, 2.7, 1.55, 0); k.paint(P.alloy); for (const s of [-1, 1]) k.box(6.0, 0.42, 0.5, 0.2, 0.15, s * 1.3).beam([1.8, 0.6, s * 1.3], [1.6, 1.5, s * 0.42], 0.08); k.pop();
  if (lit > 0) { k.paint({ ...P.lamp, glow: 0.5 }); for (const [x, z] of [[-278, -24.2], [-290, -24.2], [-302, -12]] as const) k.box(0.3, 0.12, 0.3, x, 6.2, z); } k.openSky(1);
}

function canteen(k: Kit, lit: number) {
  const wall: Paint = { c: 0xd2bd8c, m: M.wood, vary: 0.05 }, trim: Paint = { c: 0x46655a, m: M.wood, vary: 0.03 }; k.paint(P.brick).box(K.x1 - K.x0, 0.34, K.z1 - K.z0, (K.x0 + K.x1) / 2, Y, MID, { bottom: true, top: true }); k.paint(wall).box(K.x1 - K.x0 - 0.04, EAVE - Y - 0.3, K.z1 - K.z0 - 0.04, (K.x0 + K.x1) / 2, Y + 0.3, MID, { bottom: true, top: true });
  k.push().move(K.x1 - 0.02, 0, MID).turn(PI / 2); plate(k.paint(wall), [[-5.5, EAVE], [5.5, EAVE], [0, PEAK]]); k.paint({ c: 0x46655a, m: M.paint, vary: 0 }).letters('UNION KITCHEN', 0.42, 0, EAVE + 0.17, 0.03, { weight: 0.08, track: 0.34 }); k.pop();
  const light = (g: number): Paint => ({ ...DUSK, c: 0x7a5430, glow: lit * g }); for (const [a, b, y0, y1, g] of [[19.4, 22.4, 0.95, 2.15, 0.42]] as const) { k.paint(trim); east(k, K.x1 + 0.02, a - 0.12, b + 0.12, Y + y0 - 0.12, Y + y1 + 0.12); for (let i = 0; i < 3; i++) { k.paint(light(g * (0.7 + hash(i) * 0.5))); east(k, K.x1 + 0.04, a + (b - a) * i / 3 + 0.03, a + (b - a) * (i + 1) / 3 - 0.03, Y + y0, Y + y1); } }
  k.paint(trim); east(k, K.x1 + 0.02, 16.35, 17.6, Y, Y + 2.2); k.paint({ c: 0xa0874f, m: M.wood }); east(k, K.x1 + 0.05, 16.5, 17.45, Y + 0.05, Y + 2.05); for (const [a, b] of [[-286.5, -284.7], [-283.3, -281.5], [-280.1, -278.3]] as const) { k.paint(trim); south(k, K.z1 + 0.02, a - 0.1, b + 0.1, Y + 0.85, Y + 2.25); k.paint(light(0.36)); south(k, K.z1 + 0.04, a, b, Y + 0.95, Y + 2.15); } for (const [a, b] of [[-282.9, -280.9], [-290.7, -289.1]] as const) { k.paint(trim); north(k, K.z0 - 0.02, a - 0.1, b + 0.1, Y + 0.88, Y + 2.2); k.paint(light(0.36)); north(k, K.z0 - 0.04, a, b, Y + 0.98, Y + 2.1); }
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const a = K.x0 - 0.35 + i * 2.62, b = a + 2.62, z = MID + s * 5.92, y = EAVE - 0.13, v = hash(i, s, 2); k.paint({ ...(v < 0.2 ? Q.zinc : v > 0.85 ? Q.primer : Q.roofRust), vary: 0.05 }); if (s > 0) panel(k, [a, y, z], [b, y, z], [b, PEAK + 0.06, MID], [a, PEAK + 0.06, MID]); else panel(k, [b, y, z], [a, y, z], [a, PEAK + 0.06, MID], [b, PEAK + 0.06, MID]); k.paint(trim); if (i === 0) k.beam([K.x1 + 0.36, y, z], [K.x1 + 0.36, PEAK + 0.04, MID], 0.05, 0.18); }
  k.paint(P.brick).box(0.6, 1.2, 0.6, -290.6, PEAK - 0.7, 20.6); k.paint(Q.galv).lathe([[0.18, 0], [0.18, 0.4], [0.3, 0.52], [0.02, 0.75]], 7, -285, PEAK - 0.05, MID, { caps: false }); k.paint(P.iron).box(0.03, 1.5, 0.03, -278.2, PEAK - 0.1, MID, { bottom: true });
}

function gate(k: Kit, sign: Sign, lit: number) {
  k.paint(P.timber); for (const s of [-1, 1]) k.box(0.3, 4.3, 0.3, GX, Y, s * 3.56, { bottom: true }).beam([GX + 1.2, Y, s * 3.56], [GX + 0.1, Y + 2.7, s * 3.56], 0.16); k.box(0.28, 0.26, 8.3, GX, Y + 3.3, 0);
  const base: Paint = sign === 'cooperative' ? P.teal : sign === 'astley' ? { ...P.white, c: 0xc4c8c0 } : sign === 'outside' ? { ...P.white, c: 0xd8dbd6 } : sign === 'closed' || sign === 'none' ? { ...P.river, c: 0x3a4a46 } : P.river; k.paint(base).box(0.05, 0.8, 7.9, GX + 0.2, Y + 3.6, 0); k.paint(P.white).box(0.18, 0.05, 8.1, GX + 0.17, Y + 4.4, 0);
  k.push().move(GX + 0.232, Y + 3.6, 0).turn(PI / 2); if (sign === 'works' || sign === 'closed') { k.paint({ c: sign === 'closed' ? mix(P.cream.c, 0x3a4a46, 0.6) : P.cream.c, m: M.paint, vary: 0 }).letters('AIR WORKS', 0.4, -1.5, 0.21, 0, { weight: 0.07 }); k.box(2.3, 0.1, 0.004, 1.95, 0.46, 0).box(1.0, 0.1, 0.004, 1.95, 0.18, 0); } else if (sign === 'cooperative') k.paint({ c: 0xf4e6c4, m: M.paint }).letters('COOPERATIVE', 0.42, 0, 0.2, 0, { weight: 0.075 }); else if (sign === 'astley') k.paint({ c: 0x31473f, m: M.paint }).letters('ASTLEY ESTATES', 0.36, 0, 0.25, 0, { weight: 0.055 }); k.pop();
  // Fence: runs of pales, no two the same height.
  for (const [z0, z1] of [[-15.3, -4.96], [3.75, 39.6], [-45, -29.2]] as const) { const n = Math.round((z1 - z0) / 1.35); for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, h = Y + 1.34 + (hash(i, z0) - 0.5) * 0.14, c = hash(i, 2, z0), pale = tint(P.pier, c < 0.1 ? P.teal.c : 0x7a6a58, 0.3 + c * 0.3); k.paint({ ...pale, vary: 0.1 }); const m = 4, w = (b - a) / m; for (let j = 0; j < m; j++) { const p = a + w * j, q = p + w * 0.72, t = h + (hash(i, j, 4) - 0.5) * 0.2; east(k, GX + 0.06, p, q, Y + 0.12, t); if (j % 2 === 0) k.quad([GX + 0.05, Y + 0.12, p], [GX + 0.05, Y + 0.12, q], [GX + 0.05, t, q], [GX + 0.05, t, p]); } if (i % 2 === 0) k.paint(P.pile).box(0.14, 1.62, 0.14, GX, Y, a, { bottom: true }); } k.paint(P.pier); for (const y of [0.42, 1.24]) k.box(0.05, 0.08, z1 - z0, GX + 0.1, Y + y, (z0 + z1) / 2, { top: true, bottom: true }); }
  // The watchman, and his chimney.
  k.paint(P.sage).box(2.6, 2.2, 2.6, -258.45, Y, 7.65, { bottom: true, top: true }); k.paint(Q.zincOld).push().move(-258.45, Y + 2.2, 7.7).pitch(0.085).box(3.0, 0.08, 3.1).pop(); k.paint(P.white); east(k, -257.13, 7.38, 8.52, Y + 0.95, Y + 1.95); k.paint({ ...DUSK, c: 0x7a5430, glow: lit * 0.4 }); east(k, -257.11, 7.45, 8.45, Y + 1.0, Y + 1.88); k.paint(P.black).cyl(0.06, 1.3, -257.57, Y + 2.1, 8.45, 5); if (lit > 0) k.paint(P.lamp).box(0.14, 0.18, 0.14, -258.35, Y + 1.76, 5.2);
  // Two crossed boards, each side.
  for (const [x, z, f] of [[-247.05, 5.2, PI / 2], [-252.0, -5.2, -PI / 2]] as const) { k.paint(P.white).box(0.12, 2.75, 0.12, x, Y, z, { bottom: true }); k.push().move(x, Y + 2.4, z).turn(f); for (const s of [-1, 1]) k.push().move(0, 0, 0.08 + s * 0.015).roll(s * 0.72).box(1.25, 0.18, 0.025, 0, -0.1, 0).pop(); k.pop(); }
}
/** Things you would only miss if they were gone. */
function odds(k: Kit, lit: number) {
  k.paint({ c: 0x6f8f8a, m: M.metal }).box(1.7, 1.5, 1.2, -270.9, Y + 0.6, 16.0).paint({ c: 0x8f7350, m: M.metal }).box(1.1, 0.7, 1.3, -270.9, Y + 0.6, 17.2).paint(P.timber).box(1.9, 0.5, 2.9, -270.9, Y + 0.75, 13.85).paint(P.mustard).beam([-271.7, Y + 0.8, 14.45], [-271.7, Y + 2.35, 14.45], 0.08).beam([-271.7, Y + 2.32, 14.45], [-271.3, Y + 2.5, 13.28], 0.07);
  for (const { x, z, lamp: [a, b] } of POLES) { k.paint(P.pile).box(0.2, 5.9, 0.2, x, Y, z, { bottom: true }); k.box(0.1, 0.1, 0.9, x, 7.6, z); k.paint(P.iron).beam([x, 5.8, z], [a, 5.85, b], 0.05); k.paint(Q.enamel).box(0.5, 0.16, 0.5, a, 5.36, b); if (lit > 0) k.paint(P.lamp).box(0.16, 0.1, 0.16, a, 5.27, b); }
  k.paint(P.concrete).box(0.5, 0.6, 0.5, -246.2, Y, -29.5); k.paint(P.pale).box(1.1, 0.6, 0.9, -262, Y, -31.5).box(0.8, 0.5, 0.7, -263.2, Y, -31.2); k.paint({ ...Q.rust, c: 0x64473a }).box(0.7, 0.5, 0.6, -260.7, Y, -31.8)
}
