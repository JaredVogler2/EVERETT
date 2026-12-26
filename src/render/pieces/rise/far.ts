// The town side from the yard bank: what somebody waiting for a boat has been
// looking at for thirty years. Same numbers as the street itself, fewer bricks.
import { KIND } from '../../land/kinds.ts';
import { Kit, M, type Mesh, type Paint, type V3 } from '../../kit.ts';
import { coat, keptAt, left, type Kept } from '../kept.ts';
import { P } from '../palette.ts';
import { bench, dip, hash, lit, mix, TAU, tint } from './bits.ts';
import { GROVE } from './gardens.ts';
import { workshopsFar } from '../water/shops.ts';
import { BACK, DELL, GUS, LAMP, LOTS, NELL, RISE, STREET, Y, climbCuts, flag, hillAt, riseAt } from './plan.ts';
import { POLES } from './street.ts';

type Opt = Record<string, string | number | boolean>;
const RED = 0x7d5340, TIN = 0x828d88, SHAKE = 0x6b6258, SLATE = 0x59615f;
/** Ground, eave and ridge heights are world heights. `wins`: z, y, and whether anybody's in. */
type House = readonly [x0: number, x1: number, z0: number, z1: number, y0: number, eave: number, ridge: number, along: 'x' | 'z' | 'flat', wall: number, roof: number, wins?: readonly (readonly [number, number, number, number?])[]];
const HOUSES: readonly House[] = [
  // Front Street, north to south.
  [265.4, 274.4, -57, -37.4, 2.1, 6.45, 8.35, 'z', 0xe0d2ad, SHAKE, [[-54.5, 4.8, 0, 1.4], [-51, 4.8, 0, 1.4], [-47.2, 4.8, 1, 1.4], [-43.4, 4.8, 0, 1.4], [-39.9, 4.8, 0, 1.4]]],
  [253, 261.6, -34.2, -26.62, 2.1, 9.1, 9.1, 'flat', 0x76564a, 0x5a5650, [[-32.6, 6.9, 0], [-30.5, 6.9, 1], [-28, 6.9, 0]]],
  [253, 262.2, -26.6, -17.7, 2.1, 8.05, 10.25, 'x', 0x8d9a7c, TIN, [[-24.6, 3.6, 1, 2.2], [-21.6, 3.6, 1, 1.6], [-24.9, 6.6, 1], [-22.1, 6.6, 0], [-19.3, 6.6, 1]]],
  [254.7, 262, -16.4, -8.7, 2.1, 5.34, 6.75, 'x', 0x8ba6ae, TIN, [[-14.9, 4.1, 1], [-10.1, 4.1, 0]]],
  [NELL.x0, NELL.x1, NELL.z0, NELL.z1, 2.1, NELL.eave, NELL.ridge, 'x', 0xd2c6a9, 0x7b8783, [[NELL.window.z, NELL.window.y + 0.7, 1, 1.15], [5.73, 3.9, 1, 1.0], [5.6, 6.9, 0]]],
  [253, 260.8, 8.7, 14.9, 2.1, 8.2, 9.96, 'x', 0xb98a78, 0x7a5146, [[9.9, 6.4, 1], [12.9, 6.6, 0], [11.7, 3.8, 0], [13.8, 3.8, 1]]],
  [253, 263.2, 15.4, 24.7, 2.1, 8.8, 8.8, 'flat', 0x4c6870, 0x5a605c, [[17.6, 3.8, 1, 2.7], [20.8, 3.8, 1, 2.0], [17.0, 6.7, 1], [19.2, 6.7, 0], [22.8, 6.7, 0, 1.3]]],
  [253, 260.6, 25.3, 32.7, 2.1, 6.08, 8.5, 'z', 0xd2c4a2, SLATE, [[27, 3.9, 0], [30.7, 3.9, 1], [28.7, 6.9, 1]]],
  [253, 263.6, 33.1, 43.1, 2.1, 7.2, 9.7, 'x', 0x86594a, TIN, [[34.4, 4.9, 1, 1.1], [41.8, 4.9, 1, 1.1], [38.1, 3.6, 1, 1.6]]],
  [259.4, 265, 52.4, 59.6, 3.4, 6.05, 7.8, 'z', 0xc7a868, TIN, [[53.6, 4.8, 1], [58.2, 4.8, 0]]], [260.2, 265.4, 77.5, 83.9, 3.2, 5.8, 7.55, 'z', 0x7f9384, RED, [[78.8, 4.5, 1], [82.6, 4.5, 0]]],
  // Up the hill, where the evening gets to last.
  [269.9, 277, -20.4, -13.4, 5.85, 9.05, 10.85, 'x', 0xd8c79d, TIN, [[-18.2, 7.7, 1], [-15.2, 7.7, 0]]], [GUS.x0, GUS.x1, GUS.z0, GUS.z1, 7, GUS.eave, GUS.ridge, 'x', 0x9b9284, 0x6f574a, [[-15.6, 9.1, 1]]], [307.4, 316.2, -20.2, -13.2, 10.8, 14.1, 15.8, 'x', 0x8f9f86, SHAKE, [[-16.7, 12.8, 1]]],
  [268.75, 273.65, 5.3, 8.9, 4.6, 7.36, 8.77, 'z', 0x80594b, 0x5a6160], [277, 284, 4.4, 11, 6.9, 9.95, 11.5, 'x', 0xc0a264, RED, [[6.4, 8.7, 0], [9.2, 8.7, 1]]], [DELL.x0, DELL.x1, DELL.z0, DELL.z1, 9.2, DELL.eave, DELL.ridge, 'x', 0x4d7577, 0x5d5750, [[6.9, 11.7, 1], [9.8, 11.7, 0]]], [312.6, 320, 4.2, 10.8, 12, 15.05, 16.45, 'z', 0xb58474, SLATE, [[7.5, 13.9, 1]]],
  // Behind.
  [268, 275.5, -32, -26, 4.6, 8.3, 9.8, 'x', 0xcdbf9d, RED, [[-30, 7, 1], [-27.7, 7, 0]]], [287, 294, -34, -27.5, 6.6, 10.4, 11.9, 'x', 0x5f7f80, TIN, [[-30.6, 9.2, 1]]], [302, 310, -40, -33.5, 7.6, 11.6, 13.1, 'z', 0xc9c3b2, SHAKE, [[-36.8, 10.4, 0]]], [269, 276, 21, 27.4, 4.8, 8.6, 10.1, 'x', 0x84947c, TIN, [[22.9, 7.3, 1], [25.4, 7.3, 0]]], [284, 291.4, 26, 32, 5.6, 9.5, 11, 'x', 0xa87868, SLATE, [[29, 8.2, 1]]], [301, 308, 20, 26.5, 8, 12, 13.5, 'z', 0xd5c6a0, RED, [[23.2, 10.7, 0]]], [316, 323.5, 24, 30, 9, 13, 14.5, 'x', 0x8399a2, SHAKE, [[27, 11.7, 1]]],
];
/** Which place in the record each of them is, in the order they stand up there. A shop and the rooms over it are two. */
const WHO: readonly (string | readonly [string, string] | null)[] = ['school', 'hats', ['grocer', 'mabel'], 'corner', 'nell', 'rose', 'repair', ['bread', 'breadRooms'], 'club', 'frontSouth.0', 'frontSouth.1', 'riseMid.0', 'gus', 'vane', ['pump', 'pumpRooms'], 'riseMid.1', 'dell', 'top'];
const luma = (c: number) => ((c >> 16) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11) / 255;
const LIT: Paint = { c: 0xe0a95e, m: M.glass, glow: 0.62, vary: 0.05 }, DARK: Paint = { c: 0x38424a, m: M.glass, vary: 0.05 }, BOARD: Paint = { c: 0x8c8172, m: M.wood, v: 2, vary: 0.06 };
/** From over the water a window is a pale edge round a dark place, with a bar across it. Boards have the edge and nothing else. */
function sash(k: Kit, at: (u: number, v: number, out: number) => V3, w: number, h: number, trim: Paint, glass: Paint) {
  const q = (a: number, b: number, c: number, d: number, o: number) => k.quad(at(a, b, o), at(c, b, o), at(c, d, o), at(a, d, o)); k.paint(trim); q(-w / 2 - .13, -h - .17, w / 2 + .13, h + .14, .02); k.paint(glass); q(-w / 2, -h, w / 2, h, .05); if (glass === BOARD) return; k.paint(trim); q(-w / 2, -.045, w / 2, .045, .08); if (w > 1.25) q(-.045, -h, .045, h, .08);
}
function house(k: Kit, [x0, x1, z0, z1, y0, eave, ridge, along, tone, roof, wins]: House, n: number, told: Kept | null = null, up: Kept | null = null) {
  const wall = coat(told ?? up, tone), out = (y: number) => { const h = up && y > 5.4 ? up : told; return h ? !!h.d || left(h) : false; }, shut = (y: number) => (up && y > 5.4 ? up : told)?.u === 'boarded';
  const C: Paint = { c: wall, m: M.wood, vary: 0.04 }, S = tint(C, mix(wall, 0x2a2622, 0.1)), R: Paint = { c: roof, m: M.shingle, vary: 0.05 }, o = 0.35, zm = (z0 + z1) / 2, xm = (x0 + x1) / 2, d = eave - (ridge - eave) * 2 * o / (along === 'x' ? z1 - z0 : x1 - x0);
  k.paint(C).quad([x0, y0, z0], [x0, y0, z1], [x0, eave, z1], [x0, eave, z0]); k.paint(S).quad([x0, y0, z1], [x1, y0, z1], [x1, eave, z1], [x0, eave, z1]).quad([x1, y0, z0], [x0, y0, z0], [x0, eave, z0], [x1, eave, z0]).quad([x1, y0, z1], [x1, y0, z0], [x1, eave, z0], [x1, eave, z1]);
  if (along === 'flat') { k.paint(R).quad([x0, eave - 0.5, z1], [x1, eave - 0.9, z1], [x1, eave - 0.9, z0], [x0, eave - 0.5, z0]); k.paint(tint(C, mix(wall, 0xe0d6bf, 0.4))).quad([x0 - 0.12, eave - 0.24, z0 - 0.1], [x0 - 0.12, eave - 0.24, z1 + 0.1], [x0 - 0.12, eave + 0.02, z1 + 0.1], [x0 - 0.12, eave + 0.02, z0 - 0.1]); }
  else if (along === 'x') { k.paint(C).tri([x0, eave, z0], [x0, eave, z1], [x0, ridge, zm]).tri([x1, eave, z1], [x1, eave, z0], [x1, ridge, zm]); k.paint(R).quad([x0 - o, d, z1 + o], [x1 + o, d, z1 + o], [x1 + o, ridge, zm], [x0 - o, ridge, zm]).quad([x1 + o, d, z0 - o], [x0 - o, d, z0 - o], [x0 - o, ridge, zm], [x1 + o, ridge, zm]); }
  else { k.paint(S).tri([x0, eave, z1], [x1, eave, z1], [xm, ridge, z1]).tri([x1, eave, z0], [x0, eave, z0], [xm, ridge, z0]); k.paint(R).quad([x0 - o, d, z0 - o], [x0 - o, d, z1 + o], [xm, ridge, z1 + o], [xm, ridge, z0 - o]).quad([x1 + o, d, z1 + o], [x1 + o, d, z0 - o], [xm, ridge, z0 - o], [xm, ridge, z1 + o]); }
  const T: Paint = { c: mix(wall, luma(wall) > .62 ? 0x6d6a58 : 0xe6dcc2, luma(wall) > .62 ? .55 : .74), m: M.wood, v: 1, vary: 0.05 }; for (const [z, y, on, w = 0.95] of wins ?? []) sash(k, (u, v, o) => [x0 - o, y + v, z + u], w, 0.75, T, shut(y) ? BOARD : on && !out(y) ? LIT : DARK);
  // One window round the side, or the whole town is a stage set.
  if (n % 3 !== 1) { const x = x0 + (x1 - x0) * (0.3 + 0.4 * hash(n)), y = eave - 1.25, g = shut(y) ? BOARD : hash(n, 4) < 0.5 && !out(y) ? LIT : DARK; sash(k, (u, v, o) => [x + u, y + v, z1 + o], 0.9, 0.7, T, g); sash(k, (u, v, o) => [x - u, y + v, z0 - o], 0.9, 0.7, T, g); }
}
export function riseFar(opt?: Opt): Mesh {
  const k = bench(4860), on = flag(opt, 'lit');
  // The dune, Front Street, and the slot the Rise makes going up.
  const xs = [262, 270, 280, 292, 304, 318, 334, 352, 384, 430], zs = [-150, -118, -92, -70, -48, -32, RISE.z0, RISE.z1, 26, 46, 66, 92, 120, 150]; for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) { if (j === 6 && xs[i] < 330) continue; const [a, b, c, d] = [xs[i], xs[i + 1], zs[j], zs[j + 1]]; k.paint({ c: mix(0x5e6a3c, 0x6c6a48, hash(i, j)), m: M.ground, vary: 0.02 }); k.quad([a, hillAt(a, d), d], [b, hillAt(b, d), d], [b, hillAt(b, c), c], [a, hillAt(a, c), c]); }
  k.paint({ c: 0x6b6155, m: M.ground, vary: 0.03 }); for (const [a, b] of [[STREET.z0, -40], [-40, 0], [0, 48], [48, STREET.z1]]) k.quad([STREET.x0, Y + 0.02, b], [264, Y + 0.04, b], [264, Y + 0.04, a], [STREET.x0, Y + 0.02, a]);
  const cuts = climbCuts(253, 336); k.paint({ c: 0x7a6b5d, m: M.ground, vary: 0.03 }); for (let i = 0; i + 1 < cuts.length; i++) { const a = cuts[i], b = cuts[i + 1]; k.quad([a, riseAt(a) + 0.03, RISE.z1], [b, riseAt(b) + 0.03, RISE.z1], [b, riseAt(b) + 0.03, RISE.z0], [a, riseAt(a) + 0.03, RISE.z0]); }
  // Terraces: every wall on the Rise is holding back somebody's tomatoes.
  for (const l of LOTS) { const z = l.side < 0 ? RISE.z0 : RISE.z1, zb = l.side < 0 ? BACK.n : BACK.s, h = l.y + 0.8, w: Paint = { c: { brick: 0x7e5a4c, stone: 0x857c6d, plaster: 0xbcae8f, timber: 0x6b5c4b, open: 0x857c6d }[l.wall], m: M.stone, vary: 0.05 }, p = (x: number, y: number, zz: number): V3 => [x, y, zz]; k.paint(w); const a = riseAt(l.x0), b = riseAt(l.x1); l.side < 0 ? k.quad(p(l.x0, a, z), p(l.x1, b, z), p(l.x1, h, z), p(l.x0, h, z)) : k.quad(p(l.x1, b, z), p(l.x0, a, z), p(l.x0, h, z), p(l.x1, h, z)); k.quad(p(l.x0, Math.min(a, 2.1 + (l.x0 - 255) * 0.12), Math.min(z, zb)), p(l.x0, Math.min(a, 2.1 + (l.x0 - 255) * 0.12), Math.max(z, zb)), p(l.x0, h, Math.max(z, zb)), p(l.x0, h, Math.min(z, zb))); k.paint({ c: 0x66693f, m: M.ground, vary: 0.05 }).quad(p(l.x0, l.y, Math.max(z, zb)), p(l.x1, l.y, Math.max(z, zb)), p(l.x1, l.y, Math.min(z, zb)), p(l.x0, l.y, Math.min(z, zb))); }
  HOUSES.forEach((h, i) => { const w = WHO[i] ?? (i >= WHO.length ? `riseMid.${i - WHO.length + 2}` : null), [a, b] = typeof w === 'string' ? [w, null] : w ?? [null, null]; house(k, h, i, a ? keptAt(opt, a) : null, b ? keptAt(opt, b) : null); });
  // Bits that make it this street: Mabel's awning, the rose gallery, two porches, a cupola, chimneys.
  k.paint({ c: 0xb8a77c, m: M.cloth }).quad([251.5, 4.5, -26.2], [251.5, 4.5, -18.4], [252.95, 5.2, -18.4], [252.95, 5.2, -26.2]); k.paint({ c: 0x7a5146, m: M.shingle }).quad([251.3, 7.75, 8.3], [251.3, 7.75, 15.2], [252.95, 8.25, 15.2], [252.95, 8.25, 8.3]); k.paint({ c: 0xe0d6bf, m: M.wood }); k.quad([251.7, 5.1, 8.7], [251.7, 5.1, 14.9], [251.7, 5.35, 14.9], [251.7, 5.35, 8.7]); for (const z of [8.8, 10.8, 12.8, 14.8]) k.quad([251.7, 2.2, z - 0.09], [251.7, 2.2, z + 0.09], [251.7, 7.8, z + 0.09], [251.7, 7.8, z - 0.09]); k.paint({ c: TIN, m: M.corrugated }).quad([252.6, 4.95, -16.6], [252.6, 4.95, -8.5], [254.65, 5.4, -8.5], [254.65, 5.4, -16.6]).quad([GUS.x0 - 1.7, 9.7, GUS.porch.z], [GUS.x1, 9.7, GUS.porch.z], [GUS.x1, 10.3, GUS.z1], [GUS.x0 - 1.7, 10.3, GUS.z1]); k.paint({ c: 0xe0d2ad, m: M.wood }).box(1.3, 1.2, 1.3, 269.9, 7.7, -47.2).paint({ c: SHAKE, m: M.shingle }).lathe([[1.15, 9.9], [0.05, 10.9]], 4, 269.9, 0, -47.2, { caps: false }); k.paint({ c: 0xd9d4c4, m: M.wood }).box(1.0, 1.1, 1.0, 269.9, 8.85, -47.2, { bottom: true });
  k.paint({ c: 0x7a5548, m: M.brick, vary: 0.06 }); for (const [x, z, a, b] of [[259.4, 5.6, 8.6, 11.3], [259.9, 9.5, 8.2, 10.4], [256.9, 32.2, 7.6, 9.8], [259.8, -11.2, 5.7, 7.6], [275.4, -17.6, 9, 11.6], [284.3, -17.4, 11, 13.2], [309.6, -16, 14, 16.6], [282.8, 8.2, 9.9, 12.3], [306.6, 9.6, 13.4, 15.7], [318.8, 9, 15, 17.2], [274, -29.5, 8.4, 10.5], [288.6, -30, 10.4, 12.6], [274.6, 24, 8.6, 10.8], [306.5, 24, 12, 14.2]] as const) k.box(0.56, b - a, 0.5, x, a, z, { bottom: true });
  // Workshop Row.
  workshopsFar(k);
  // Everything green. The oak in the corner garden first, because it was.
  const grow = (kind: number, x: number, y: number, z: number, high: number, seed: number) => k.plant(kind, x, y - 0.1, z, high, { wide: hash(seed, 3) < 0.5 ? -1 : 1, tint: hash(seed, 5), deep: 0.1 });
  grow(KIND.spread, 292.4, 7.6, 6.4, 9.6, 1); grow(KIND.oak, 256.4, 2.1, 88, 9.4, 2);
  // The same tree in the same place as when somebody is standing under it (gardens.ts), as near as a picture comes.
  for (const [i, [x, z, h, r]] of GROVE.entries()) { const y = hillAt(x, z); if (i % 3 === 2) grow(i % 2 ? KIND.laurel : KIND.water, x, y, z, h * 0.42 + r * 0.9 + 2.4, i); else if (i % 3 === 1) grow([KIND.pine, KIND.tall, KIND.short][i % 9 % 3], x, y, z, h * 2.45, i); else grow(i % 2 ? KIND.myrtle : KIND.wax, x, y, z, h * 1.24, i); }
  for (const [i, [x, y, z, h]] of ([[278.6, 6.4, -19.8, 5.4], [321.4, 12, 9.6, 6.2], [264.6, 2.1, -39.4, 6.6], [254.6, 2.1, 62.9, 6.4]] as const).entries()) grow(i % 2 ? KIND.palm : KIND.squat, x, y, z, h + 2.3, i);
  // Poles, and the lamps that go up the hill one at a time.
  k.paint({ c: 0x4b4038, m: M.wood }); for (const p of POLES) k.tube([[p.x, Y, p.z], [p.x + p.lean[0], Y + p.h, p.z + p.lean[1]]], 0.12, 3, false); for (const [x, y, z] of [[247.48, 7.92, -30.85], [247.4, 7.92, 14.5], [247.54, 7.92, 39.2], [247.1, 7.92, 63.1], [276.67, 10.76, -2.22], [299.29, 13.76, -2.22], [321.68, 17.38, -2.1]] as const) { k.paint(lit(P.lamp, 0.9)).ball(0.24, 0.2, 0.24, x, y, z, 5, 3); if (x > 260) k.paint({ c: 0x39403f, m: M.metal }).tube([[x, riseAt(x), z + 0.6], [x, y, z + 0.5]], 0.07, 3, false); } k.paint(lit(P.lamp, 0.8)).ball(0.16, 0.18, 0.16, 281, 9.4, -10.6, 5, 3);
  // The Lamp. Square, slightly wrong, visible from everywhere it no longer needs to be.
  { const L = LAMP, H = L.top - L.y, W: Paint = { c: 0xd9d3c4, m: M.wood, vary: 0.03 }, B: Paint = { c: 0x3c5d57, m: M.wood, vary: 0.03 }, half = (y: number) => L.r * (1 - 0.1 * y / H), ring = (y: number, q = half(y)): V3[] => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]): V3 => [L.x + a * q, L.y + y, L.z + b * q]), rows: [number, Paint, number?][] = [[-0.6, W], [4.35, B], [5.75, W], [H - 0.2, W], [H - 0.16, W, L.gallery], [H, W, L.gallery]]; k.skin(rows.map(([y, , q]) => ring(y, q ?? half(y))), { paint: r => rows[r][1] }); k.paint({ c: 0x7f7565, m: M.wood }); dip(k).fan(ring(H, L.gallery)); k.paint({ c: 0x2f3a3c, m: M.metal }); const g = ring(H + 0.98, L.gallery - 0.07); for (let i = 0; i < 4; i++) { const a = g[i], b = g[(i + 1) % 4]; k.beam(a, b, 0.07); for (let j = 0; j < 3; j++) { const t = j / 3, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; k.tube([[x, L.top, z], [x, L.top + 0.98, z]], 0.035, 3, false); } } k.paint(W).lathe([[1.18, 0], [1.18, 0.86]], 8, L.x, L.top, L.z, { caps: false }); k.paint(on ? { c: 0xf6e3b0, m: M.lamp, glow: 0.9 } : { c: 0x6f8a86, m: M.glass }).lathe([[0.5, 0.86], [0.55, 1.5], [0.5, 2.1]], 8, L.x, L.top, L.z, { caps: false }); k.paint({ c: 0x2f3a3c, m: M.metal }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, x = L.x + Math.cos(a) * 1.16, z = L.z + Math.sin(a) * 1.16; k.tube([[x, L.top + 0.86, z], [x, L.top + 2.14, z]], 0.045, 3, false); } k.paint({ c: 0x3c4a48, m: M.metal }).lathe([[1.45, 2.13], [1.2, 2.36], [0.3, 2.85], [0.24, 3.15], [0.04, 3.42]], 8, L.x, L.top, L.z); k.paint(on ? LIT : DARK); for (const [y, z, h] of [[4.6, -0.1, 0.5], [2.9, 1.5, 0.3]] as const) { const q = half(y) + 0.03; k.quad([L.x - q, L.y + y - h, L.z + z - 0.36], [L.x - q, L.y + y - h, L.z + z + 0.36], [L.x - q, L.y + y + h, L.z + z + 0.36], [L.x - q, L.y + y + h, L.z + z - 0.36]); } } return k.build();
}
