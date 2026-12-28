// The landing from the other side of the river, which is how most people know it.
// Same boards, same colours, a bigger brush. Two windows matter more than the rest.
import { Kit, M, type Mesh, type Paint, type V3 } from '../../kit.ts';
import { playgroundFar } from '../added.ts';
import { towels } from './wash.ts';
import { coat, keptAt, left, type Kept } from '../kept.ts';
import { P } from '../palette.ts';
import { finish, HALF, tint } from './bits.ts';
import { along, bareAt, DAMP, lay, PATCH, QUAY, top, WALL, WEED } from './ground.ts';
import { ease, grassC, LAWN, SANDY, spread, thin } from '../../land/spread.ts';
import { BAIT as B, BLINDS, HALL as H, RIVEREND, SITE as S, type Use } from './plan.ts';
import { oak, palmFar } from './trees.ts';

const Y = S.y, UP = S.up, wash = (c: number, vary = 0.05): Paint => ({ c, m: M.paint, vary }), tin = (c: number): Paint => ({ c, m: M.corrugated, vary: 0.08 });
/** Walls by the way they face. */
const west = (k: Kit, x: number, z0: number, z1: number, y0: number, y1: number) => k.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]);
const south = (k: Kit, z: number, x0: number, x1: number, y0: number, y1: number) => k.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
const north = (k: Kit, z: number, x0: number, x1: number, y0: number, y1: number) => k.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]);
/** Same quad from both sides of the sun: an eave you can see under. */
const roof = (k: Kit, top: Paint, under: Paint, a: V3, b: V3, c: V3, d: V3) => { const lo = (p: V3): V3 => [p[0], p[1] - 0.12, p[2]]; k.paint(top).quad(a, b, c, d); k.paint(under).quad(lo(d), lo(c), lo(b), lo(a)); };

export function landingFar(opt: { wren?: boolean; use?: Use; lanterns?: number; stage?: 'before' | 'during' | 'after'; walls?: string } = {}): Mesh {
  const k = new Kit(2140), play = keptAt(opt, 'playSquare'), hall = opt.use !== 'dark' && opt.use !== 'empty';
  land(k); pier(k); rail(k, Math.max(0, Math.min(16, opt.lanterns ?? 9))); furniture(k); bait(k, opt.wren !== false && !left(keptAt(opt, 'wren')), keptAt(opt, 'wren')); club(k, hall); southLot(k); if (play?.a?.length && play.u !== 'never' && play.u !== 'gone') playgroundFar(k, 238.6, Y, 20.6, play); if (opt.stage) sails(k);
  const { x, z } = S.oak; oak(k, x, Y, z, p => p[2] > -4.9 || p[0] > 1.6, true); for (const [i, h, a, b] of [[0, 7.6, -2.3, 0.7], [1, 5.2, -1.0, 0.9]] as const) palmFar(k, S.palms[i].x, Y, S.palms[i].z, h, [a, b]);
  // Only ever seen from out on the river or over it, never with a shadow, and once more upside down in the water.
  return finish(k, undefined, [{ room: [[180, -9, -70], [260, 40, 70]], eyes: [[[-260, -30, -330], [72, 30, 330]]] }]);
}

function land(k: Kit) {
  const x = S.wall, n: number = S.north; let z = n;
  while (z < 60) { const e = Math.min(60, z + 2.6 + k.rand() * 2.2), a = 0.15 + k.rand() * 0.25; k.paint(WALL); west(k, x, z, e, 1.1, 1.78); west(k, x, z, e, a, 1.1); k.paint(tint(WALL, 0x968f82)); west(k, x - 0.05, z, e, 1.78, Y); k.paint(DAMP); west(k, x, z, e, a - 0.32, a); k.paint(WEED); west(k, x, z, e, -1.6, a - 0.32); z = e; }
  k.paint(QUAY); lay(k, x, n, S.quay, 60, Y); k.paint({ c: 0x7a5a52, m: M.ground, vary: 0.05 }); lay(k, S.quay, n, 227, 13.4, Y); lay(k, 227, n, 245, S.laneN.z0, Y); k.paint(PATCH); lay(k, 227, S.laneN.z0, 245, S.laneN.z1, Y); lay(k, 227, S.laneS.z0, 245, S.laneS.z1, Y); k.paint(tint(QUAY, 0x9a8f84)).box(16, 0.1, 8.4, 235, Y, 3.7);
  spread(k, LAWN, [S.quay, 221, 224, 228, 233, 239, 245], [13.4, 17, 21, 25, 31, 38, 44, 51, 60], (x, z) => { const bare = bareAt(x, z); return { y: Y, bare, c: grassC(x, z, bare) }; });
  const xs = [203, 208, 211, 213, 214.7, 216.1, 217.6, 221, 227, 235, 245], zs = [-60, -55, -50, -45, -41, -37, n]; for (const v of [5, 12]) spread(k, { ...(v === 5 ? LAWN : SANDY), v }, xs, zs, (x0, z) => { const x = along(x0, z), h = top(x, z), bare = v === 5 ? Math.max(thin(x, z), 1 - ease(1.45, 1.95, h)) : 1 - ease(0.25, 1.05, h); return { x, y: h - (v === 5 ? 0 : 0.01), bare, c: v === 5 ? grassC(x, z, bare) : undefined, out: v === 5 ? h < 1.05 : h > 1.95 }; });
  for (let i = 0; i < 26; i++) { const a = 208 + k.rand() * 8, b = -59 + k.rand() * 25, h = top(a, b); if (h < -0.4 || Math.abs(b + 40) < 2.6) continue; k.paint(tint(P.reed, i % 3 ? 0x6a6340 : 0x59613c, { wind: 0.3 })).tri([a, h, b - 0.12], [a, h, b + 0.1], [a, h + 0.8 + k.rand() * 0.5, b + 0.25]).tri([a, h, b + 0.2], [a, h, b + 0.42], [a, h + 0.7 + k.rand() * 0.5, b + 0.1]); }
}

function pier(k: Kit) {
  const y = 1.9, w = 2.6, GREY = tint(P.pier, 0x776a5d), WET = tint(P.pile, 0x3c3a2f); k.paint(GREY).box(27.8, 0.32, w * 2, 202, y - 0.32, 0);
  for (const [i, x] of [189, 192.9, 196.6, 201.1, 205.3, 209.2, 212.9].entries()) for (const s of [-1, 1]) { const t = s > 0 && i % 2 === 0; k.paint(P.pile).box(0.3, 1.2 + (t ? 1.35 : 0.25), 0.3, x, 0.45, s * (w - 0.05) + (t ? 0.2 : 0), { bottom: true }).paint(WET).box(0.33, 2, 0.33, x, -1.55, s * (w - 0.05) + (t ? 0.2 : 0), { top: true, bottom: true }); if (t) k.paint(P.white).box(0.34, 0.16, 0.34, x, 3.0, s * (w - 0.05) + 0.2); }
  k.paint(P.white); for (const [a, b] of [[203.35, 213.7], [188.25, 190.2]]) { k.box(b - a, 0.09, 0.12, (a + b) / 2, y + 0.97, -w + 0.12).box(b - a, 0.09, 0.05, (a + b) / 2, y + 0.5, -w + 0.12); for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 2.1))) k.box(0.11, 1, 0.11, x, y, -w + 0.12, { bottom: true, top: true }); }
  for (const z of [-w + 0.12, -0.35]) k.box(0.12, 2.75, 0.12, 188.2, y, z, { bottom: true }); k.paint(P.river).box(0.08, 0.5, 2.85, 188.2, y + 2.18, -1.4); k.push().move(187.85, y + 2.27, -1.4).turn(-HALF).paint(P.cream).letters('BELLWETHER', 0.3, 0, 0, 0, { weight: 0.055, track: 0.3 }).pop();
  for (const [x, z, s] of [[194.1, -w + 0.36, 1], [203.05, -w + 0.28, 1], [211.6, w - 0.3, -1]]) lampOn(k, x, y, z, 2.95, s * 0.5);
  k.paint(tint(P.deck, 0x6f6a55)).box(8.7, 0.2, 1.66, 194.75, 0.5, -3.55).paint(P.pile); for (const [x, h] of [[190.6, 2.75], [196.5, 2.35], [199, 2.9]]) k.box(0.27, h + 1.2, 0.27, x, -1.2, -4.4, { bottom: true });
}
function lampOn(k: Kit, x: number, y: number, z: number, h: number, reach: number) { k.paint(tint(P.riverDark, 0x1c3034)).box(0.13, h, 0.13, x, y, z, { bottom: true }).beam([x, y + h, z], [x, y + h - 0.1, z + reach], 0.07).paint(P.lamp).box(0.2, 0.17, 0.2, x, y + h - 0.36, z + reach); }

function rail(k: Kit, n: number) {
  const x = 215.6; k.paint(tint(P.timber, 0x6a5a4a)); for (const z of [-14.85, -12.3, -9.32, -6.55, -3.75]) k.box(0.2, 2.25, 0.2, x, Y, z, { bottom: true }); k.box(0.16, 0.14, 12, x, Y + 2.2, -9.3).box(0.16, 0.07, 11.2, x, Y + 0.95, -9.3).box(0.08, 0.1, 11.2, x, Y + 0.45, -9.3);
  const c = [0xf0b060, 0xe8963c, 0xd9d0a0, 0xe07a4a, 0xa9c07a, 0xf0c884]; for (let i = 0; i < n; i++) { const z = -14.3 + ((i * 7) % 16) * 0.67 + (i % 3) * 0.1, y = Y + [1.78, 1.5, 0.62, 1.86][i % 4]; k.paint(P.iron).box(0.17, 0.05, 0.17, x - 0.02, y + 0.21, z).paint({ c: c[i % 6], m: M.lamp, glow: 0.75 }).box(0.15, 0.2, 0.15, x - 0.02, y, z); }
}

function furniture(k: Kit) {
  // Fish canopy: an old jib, and the tables under it.
  const C = { c: 0xc8ba98, m: M.cloth, wind: 0.12 } as Paint; k.paint(C).sheet([218.7, Y + 1.92, -11], [221.4, Y + 2.28, -11], [221.4, Y + 2.38, -15.25], [218.7, Y + 2.02, -15.25]); k.paint(tint(P.pale, 0x7a6349)); for (const [x, z] of [[218.6, -15.4], [218.65, -10.9], [221.5, -15.3], [221.45, -10.9]]) k.box(0.08, 2.1, 0.08, x, Y, z, { bottom: true, top: true }); k.paint(P.steel).box(0.95, 0.1, 3.9, 220, Y + 0.8, -13.1).paint(P.timber).box(0.7, 0.8, 3.3, 220, Y, -13.1, { top: true, bottom: true });
  // Clock.
  const { x, z } = S.clock; k.paint(P.riverDark).box(0.4, 0.5, 0.4, x, UP, z).box(0.16, 2.3, 0.16, x, UP + 0.5, z).push().move(x, UP + 3.05, z).turn(HALF).pitch(HALF).cyl(0.39, 0.24, 0, -0.12, 0, 12).pop(); for (const s of [-1, 1]) k.paint(tint(P.cream, 0xe2d6b8)).push().move(x + s * 0.4, UP + 3.05, z).turn(s * HALF).pitch(HALF).lathe([[0.33, 0], [0.001, 0.0002]], 12, 0, 0, 0, { caps: false }).pop(); k.paint(P.lamp).box(0.2, 0.24, 0.2, x, UP + 3.66, z).paint(P.iron).lathe([[0.24, 3.92], [0.01, 4.12]], 6, x, UP, z, { caps: false });
  // Shelter: the deckhouse of the ferry before last, still down by the stern.
  k.push().move(233.32, UP, 4.3).roll(-0.056); const W = 3.62, RED = wash(0x5c413b), PALE = wash(0xd9c8a4); k.paint(RED).box(W, 0.94, 2, -W / 2, 0, 0, { bottom: true, top: true }).paint(PALE).box(W, 1.4, 2, -W / 2, 0.94, 0, { bottom: true, top: true }); k.paint(P.windowDim).quad([-W - 0.3, 1.02, -0.8], [-W - 0.3, 1.02, 0.38], [-W - 0.3, 1.88, 0.38], [-W - 0.3, 1.88, -0.8]).quad([-0.2, 1.02, -1.01], [-1.1, 1.02, -1.01], [-1.1, 1.88, -1.01], [-0.2, 1.88, -1.01]); k.paint(tint(P.timber, 0x4a3a30)).quad([-2.9, 0.1, 1.01], [-0.1, 0.1, 1.01], [-0.1, 2.1, 1.01], [-2.9, 2.1, 1.01]); k.paint(P.cream).box(W + 0.5, 0.13, 2.6, -W / 2, 2.34, 0).pop();
  lampOn(k, 218.7, Y, 13.4, 3.9, 0.5); lampOn(k, 242.4, Y, -8.1, 4.1, 0.5); k.paint(P.iron); for (const q of [3.75, 6.5, 9.15, 11.9]) k.box(0.28, 0.62, 0.28, 215.45, Y, q, { bottom: true });
  k.paint(P.pier).box(0.5, 0.5, 1.9, 217.8, Y, 16.4).box(0.08, 0.5, 1.9, 218, Y + 0.45, 16.4); k.paint(tint(P.timber, 0x6f5a44)).box(2.6, 0.45, 0.4, 231, Y, -9.3).box(0.4, 0.45, 2.6, 229.3, Y, -11);
}

function bait(k: Kit, wren: boolean, told: Kept | null) {
  const LIME = tint(P.white, 0xcfc7b2), BLUE = tint(P.sky, coat(told, 0x7f9aa2)), TRIM = tint(P.cream, 0xd8cbab), T = tin(0x8a7a6c), R = tin(0x7d4a35), { x0, x1, z0, z1, mid } = B;
  k.paint(LIME); west(k, x0, z0, z1, Y - 0.1, B.belt); south(k, z1, x0, x1, Y - 0.1, B.belt); north(k, z0, x0, x1, Y - 0.1, B.belt); k.paint(BLUE); for (let i = 0; i < 4; i++) { const a = B.belt + i * 0.54; k.paint(i % 2 ? BLUE : tint(P.sky, coat(told, 0x76929b))); west(k, x0, z0, z1, a, a + 0.54); south(k, z1, x0, x1, a, a + 0.54); north(k, z0, x0, x1, a, a + 0.54); }
  k.paint(BLUE).tri([x0, B.eave, z1], [x1, B.eave, z1], [mid, B.ridge, z1]).tri([x1, B.eave, z0], [x0, B.eave, z0], [mid, B.ridge, z0]); k.paint(TRIM).box(0.3, 0.14, z1 - z0, x0 - 0.12, B.belt - 0.07, (z0 + z1) / 2).box(x1 - x0, 0.14, 0.06, (x0 + x1) / 2, B.belt - 0.07, z1 + 0.02); for (const z of [z0, z1]) k.box(0.4, B.eave - Y, 0.14, x0 - 0.12, Y, z);
  // The bay is hers. The other lit ones are the kitchen.
  const lit = wren && !told?.d ? P.window : P.windowDark; k.paint(TRIM).box(0.46, 1.5, 1.5, B.bay.out + 0.2, B.bay.sill - 0.16, (B.bay.z0 + B.bay.z1) / 2); const by = B.bay.head - 0.5; k.paint(lit); west(k, B.bay.out - 0.35, B.bay.a - 0.1, B.bay.b + 0.1, by, B.bay.head); k.paint(wren && !told?.d ? P.windowDim : P.windowDark); west(k, B.bay.out - 0.35, B.bay.a - 0.1, B.bay.b + 0.1, B.bay.sill, by); k.paint(TRIM); west(k, x0 - 0.25, B.door.z0 - 0.1, B.door.z1 + 0.1, B.floor, B.door.top + 0.1); k.paint(tint(P.teal, 0x35605e)); west(k, x0 - 0.5, B.door.z0, B.door.z1, B.floor, B.door.top); for (const o of B.south) { k.paint(TRIM); south(k, z1 + 0.02, o.x0 - 0.1, o.x1 + 0.1, B.sill - 0.12, B.head + 0.1); k.paint(lit); south(k, z1 + 0.04, o.x0, o.x1, B.sill, B.head); }
  k.paint(P.riverDark); south(k, z1 + 0.03, 224.3, 230.4, 4.35, 4.85); k.paint(P.window); south(k, z1 + 0.03, 227.3, 230.1, 3.1, 4.2); k.paint(tint(P.riverDark, 0x2f4a44)); south(k, z1 + 0.03, 225.4, 226.4, Y, 4.2); k.paint(P.cream).letters('BAIT · ICE · TACKLE', 0.26, 227.35, 4.47, z1 + 0.045, { weight: 0.05, track: 0.3 });
  const e = 0.42, lo = B.eave - e * (B.ridge - B.eave) / (x1 - mid) + 0.1, hi = B.ridge + 0.1, U = tint(P.timber, 0x5f4a38), n = 6, a0 = z0 - 0.35, st = (z1 - z0 + 0.7) / n; for (let i = 0; i < n; i++) { const a = a0 + i * st, b = a + st, p = i === 1 || i === 4 ? R : T; roof(k, p, U, [x0 - e, lo, a], [x0 - e, lo, b], [mid, hi, b], [mid, hi, a]); roof(k, i === 3 ? R : T, U, [x1 + e, lo, b], [x1 + e, lo, a], [mid, hi, a], [mid, hi, b]); } k.paint(TRIM); for (const z of [z1 + 0.36, z0 - 0.36]) for (const s of [-1, 1]) k.beam([mid + s * (mid - x0 + e), lo - 0.06, z], [mid, hi - 0.06, z], 0.05, 0.16); k.paint(P.steel).cyl(0.09, 1.2, 229.6, B.ridge - 0.9, -24.4, 6);
  // Stair up the river side.
  const q = B.stair, xs = [q.x0, q.x1 - 0.06]; k.paint(tint(P.pale, 0x9a8a70)); for (const x of xs) k.beam([x, Y + 0.05, q.z0 + 0.3], [x, B.floor - 0.1, q.z1], 0.07, 0.24); const rise = (B.floor - Y) / 9; for (let i = 1; i < 9; i++) k.box(1.4, 0.05, 0.26, (q.x0 + q.x1) / 2, Y + rise * i - 0.03, q.z0 - (q.z0 - q.z1) * i / 9); k.box(q.x1 - q.x0 + 0.1, 0.14, q.z1 - q.end, (q.x0 + q.x1) / 2, B.floor - 0.14, (q.z1 + q.end) / 2); k.paint(TRIM); k.beam([q.x0, Y + 1, q.z0 + 0.2], [q.x0, B.floor + 0.95, q.z1], 0.06, 0.07).box(0.06, 0.07, q.z1 - q.end, q.x0, B.floor + 0.92, (q.z1 + q.end) / 2); for (const z of [q.z1, (q.z1 + q.end) / 2, q.end]) k.box(0.07, z === q.z1 ? 0.95 : B.floor + 0.95 - Y, 0.07, q.x0, z === q.z1 ? B.floor : Y, z, { bottom: true }); k.box(0.07, 1.05, 0.07, q.x0, Y, q.z0 + 0.2);
  towels(k, told?.wash ?? 0, true);
  // Ice house.
  const F = tint(P.white, 0xb9c4c0); k.paint(F); south(k, -18, x1, 235, Y, 4.3); north(k, -26, x1, 235, Y, 4.3); k.quad([235, Y, -18], [235, Y, -26], [235, 4.3, -26], [235, 4.3, -18]).tri([x1, 4.3, -18], [235, 4.3, -18], [x1, 5.02, -18]); roof(k, T, U, [235.32, 4.3, -17.75], [235.32, 4.3, -26.2], [x1, 5.14, -26.2], [x1, 5.14, -17.75]);
}

/** The inside of the hall for anybody who is not in it: cream above, green below, and the lamps on. The same from the square and from the other side of the river. */
const inner = (glow: number): [wall: Paint, dado: Paint] => [{ c: 0xd9a560, m: M.paint, glow: 0.085 * glow, vary: 0.01 }, { c: 0x8a7a4c, m: M.paint, glow: 0.05 * glow, vary: 0.01 }], DADO = 3.62;
function within(k: Kit, lit: boolean, x: number, z: number) {
  const glow = lit ? 1 : 0, [wall, dado] = inner(glow), cloth = (c: number): Paint => ({ c, m: M.cloth, glow: BLINDS.glow * glow, vary: 0.02 }); k.openSky(0.05);
  for (const [i, o] of H.west.entries()) { const t = o.head - BLINDS.west[i][0]; k.paint(dado); west(k, x, o.z0, o.z1, H.sill, DADO); k.paint(wall); west(k, x, o.z0, o.z1, DADO, t); k.paint(cloth(BLINDS.west[i][1])); west(k, x, o.z0, o.z1, t, o.head); }
  for (const [i, o] of H.north.entries()) { const t = H.head - BLINDS.north[i][0]; k.paint(dado); north(k, z, o.x0, o.x1, H.sill, DADO); k.paint(wall); north(k, z, o.x0, o.x1, DADO, t); k.paint(cloth(BLINDS.north[i][1])); north(k, z, o.x0, o.x1, t, H.head); }
  k.paint(dado); north(k, z, H.door.x0, H.door.x1, H.floor, DADO); k.paint(wall); north(k, z, H.door.x0, H.door.x1, DADO, H.door.top); k.openSky(1);
}
/** The first meter and a half of the near hall, for its windows and its open door, while the rest of it is not worth drawing. No nearer than that: people sit on the sills and stand in the door. */
export function hallPanes(opt: { use?: Use; live?: number } = {}): Mesh {
  const k = new Kit(2141), glow = opt.use !== 'dark' || opt.live ? 1 : 0, [wall, dado] = inner(glow), n = H.z0 + 1.6, w = H.x0 + 1.6, { floor: f } = H, top = 7.4, x0 = H.x0 + 0.2, x1 = H.x1 - 0.2, z0 = H.z0 + 0.2, z1 = H.z1 - 0.2;
  k.openSky(0.05).paint(dado); north(k, n, x0, x1, f, DADO); west(k, w, z0, z1, f, DADO); k.paint(wall); north(k, n, x0, x1, DADO, top); west(k, w, z0, z1, DADO, top);
  k.paint({ c: 0x8a5430, m: M.wood, glow: 0.035 * glow, vary: 0.02 }); lay(k, x0, z0, x1, n, f); lay(k, x0, n, w, z1, f); return finish(k);
}

function club(k: Kit, lit: boolean) {
  const OX = tint(P.oxblood, 0x5d423b), CR = tint(P.cream, 0xd6c8a6), SL = tint(P.shingle, 0x5c5f64), U = tint(P.timber, 0x6d5a48), WEST = tint(P.oxblood, RIVEREND), { x0, x1, z0, z1, z2, mid } = H, dado = 3.1;
  k.paint(tint(P.concrete, 0x7d766b)); west(k, x0 - 0.02, z0, z2, Y, H.floor); north(k, z0 - 0.02, x0, x1, Y, H.floor); k.paint(WEST); west(k, x0, z0, z1, H.floor, H.eave); k.tri([x0, H.eave, z0], [x0, H.eave, z1], [x0, H.ridge, mid]); k.paint(OX); north(k, z0, x0, x1, H.floor, dado); k.paint(tint(OX, 0x5f443d)); north(k, z0, x0, x1, dado, H.eave); k.tri([x1, H.eave, z1], [x1, H.eave, z0], [x1, H.ridge, mid]); k.quad([x1, H.floor, z2], [x1, H.floor, z0], [x1, H.eave, z0], [x1, H.eave, z1]);
  k.paint(tint(P.white, 0xc4baa2)); west(k, x0 - 0.01, z1, z2, H.floor, H.low); south(k, z2, x0, x1, H.floor, H.low); k.tri([x0 - 0.01, H.low, z1], [x0 - 0.01, H.low, z2], [x0 - 0.01, H.lean, z1]);
  k.push().move(x0 - 0.35, 0, mid).turn(-HALF).paint(CR).letters('BELLWETHER', 0.4, 0, 8.14, 0, { weight: 0.07, track: 0.16 }).letters('HALL', 0.66, 0, 7.22, 0, { weight: 0.12, track: 0.42 }).pop();
  for (const o of H.west) { k.paint(P.white); west(k, x0 - 0.25, o.z0 - 0.14, o.z1 + 0.14, H.sill - 0.18, o.head + 0.16); } k.paint(P.white); for (const z of [30.4, 31.1]) k.box(0.05, H.west[1].head - H.sill, 0.07, x0 - 0.75, H.sill, z); k.box(0.05, 0.07, 5.1, x0 - 0.75, 5.0, mid);
  for (const o of H.north) { k.paint(P.white); north(k, z0 - 0.03, o.x0 - 0.13, o.x1 + 0.13, H.sill - 0.16, H.head + 0.14); k.paint(P.white).box(0.07, H.head - H.sill, 0.05, (o.x0 + o.x1) / 2, H.sill, z0 - 0.06); }
  k.paint(P.white); north(k, z0 - 0.03, H.door.x0 - 0.15, H.door.x1 + 0.15, H.floor, H.door.top + 0.15); within(k, lit, x0 - 0.5, z0 - 0.05); k.paint(SL).quad([H.door.x1 + 0.7, 5.05, z0 - 1.35], [H.door.x0 - 0.7, 5.05, z0 - 1.35], [H.door.x0 - 0.7, 5.7, z0], [H.door.x1 + 0.7, 5.7, z0]); k.paint(CR); for (const x of [H.door.x0 - 0.5, H.door.x1 + 0.5]) k.box(0.13, 2.9, 0.13, x, Y, z0 - 1.2, { bottom: true });
  const o = 0.5, p = (H.ridge - H.eave) / (mid - z0), lo = H.eave + 0.13 - o * p, sag = (x: number) => H.ridge + 0.13 - 0.17 * Math.sin((x - x0) / (x1 - x0) * Math.PI), n = 6; for (let i = 0; i < n; i++) { const a = x0 - o + (x1 - x0 + 2 * o) * i / n, b = x0 - o + (x1 - x0 + 2 * o) * (i + 1) / n, c = i === 2 ? tint(SL, 0x6f6a66) : SL; roof(k, c, U, [b, lo, z0 - o], [a, lo, z0 - o], [a, sag(a), mid], [b, sag(b), mid]); roof(k, c, U, [a, H.eave + 0.13, z1], [b, H.eave + 0.13, z1], [b, sag(b), mid], [a, sag(a), mid]); }
  roof(k, tin(0x6f7a78), U, [x0 - 0.3, H.low + 0.05, z2 + 0.4], [x1 + 0.3, H.low + 0.05, z2 + 0.4], [x1 + 0.3, H.lean + 0.1, z1], [x0 - 0.3, H.lean + 0.1, z1]); k.paint(OX); south(k, z1 + 0.01, x0, x1, H.lean + 0.1, H.eave); k.paint(CR); for (const s of [-1, 1]) k.beam([x0 - o, s < 0 ? lo - 0.08 : H.eave + 0.05, s < 0 ? z0 - o : z1], [x0 - o, sag(x0 - o) - 0.08, mid], 0.06, 0.22);
  k.paint(P.windowDim); south(k, z2 + 0.02, x0 + 8.5, x0 + 9.6, 3.5, 4.35);
  // Cote, horn and vane.
  const cx = x0 + 2.3, cy = H.ridge - 0.42; k.paint(OX).box(1.04, 0.75, 1.04, cx, cy, mid, { bottom: true }).box(0.9, 1, 0.9, cx, cy + 0.8, mid).paint(CR).box(1.2, 0.08, 1.2, cx, cy + 0.75, mid).box(1.2, 0.11, 1.2, cx, cy + 1.77, mid); k.paint(SL); const c = 0.76, q: V3[] = [[cx - c, cy + 1.9, mid + c], [cx + c, cy + 1.9, mid + c], [cx + c, cy + 1.9, mid - c], [cx - c, cy + 1.9, mid - c]]; for (let i = 0; i < 4; i++) k.tri(q[i], q[(i + 1) % 4], [cx, cy + 2.72, mid]); k.paint(P.iron).beam([cx, cy + 2.6, mid], [cx, cy + 3.44, mid], 0.05); k.push().move(cx, cy + 3.44, mid).turn(1.15).beam([-0.55, 0, 0], [0.66, 0, 0], 0.045).beam([0.09, 0, 0], [0.09, 0.68, 0], 0.045).box(0.27, 0.17, 0.05, -0.05, 0.02, 0).sheet([0.09, 0.68, 0], [0.09, 0.5, 0], [0.36, 0.2, 0], [0.34, 0.4, 0]).pop(); k.paint(P.steel).beam([cx - 0.3, cy + 1.28, mid], [cx - 0.75, cy + 1.28, mid], 0.4);
}

function southLot(k: Kit) {
  // Bus shed, tablecloths, the upturned hull with a door in it, two boats, a net drying.
  k.at(238.6, Y, 51.6, 0, k => { k.paint(tin(0x5d6664)); north(k, -2.5, -4.8, 4.8, 0, 3.7); k.paint(tint(P.ironRed, 0x5f544c)); west(k, -4.8, -2.5, 2.5, 0, 3.3); k.paint(P.pile); for (const x of [-4.8, 0, 4.8]) k.box(0.2, 3, 0.2, x, 0, 2.5, { bottom: true }); roof(k, P.iron9, P.timber, [-5.1, 3, 2.9], [5.1, 3, 2.9], [5.1, 3.82, -2.9], [-5.1, 3.82, -2.9]); });
  k.paint(P.timber).box(0.1, 2, 0.1, 223.5, Y, 42.9).box(0.1, 2, 0.1, 229.7, Y, 43.4); for (const [x, c, l] of [[224.5, 0xd8cfb6, 1.2], [226.1, 0xb9a5a0, 1.05], [227.9, 0xd9d6ca, 1.25]] as const) k.paint({ c, m: M.cloth, wind: 0.5 }).sheet([x, Y + 1.85 - l, 43], [x + 1.2, Y + 1.85 - l, 43.1], [x + 1.2, Y + 1.85, 43.1], [x, Y + 1.85, 43]);
  k.at(233.4, Y, -44.6, -0.22, k => { const r = (x: number, w: number, h: number): V3[] => [[x, 0.75, w], [x, 0.75 + h * 0.66, w * 0.86], [x, 0.75 + h, 0.05], [x, 0.75 + h, -0.05], [x, 0.75 + h * 0.66, -w * 0.86], [x, 0.75, -w]]; k.paint(tint(P.riverDark, 0x33443f)).skin([r(-3.3, 1.4, 1.55), r(0, 1.55, 1.68), r(2.2, 1.2, 1.6), r(3.2, 0.15, 1.45)], { closed: false }); k.paint(P.pale); west(k, -3.3, -1.36, 1.36, 0, 1.5); k.tri([-3.3, 1.5, -1.3], [-3.3, 1.5, 1.3], [-3.3, 2.3, 0]).paint(tint(P.mustard, 0xa2803f)); west(k, -3.33, -0.43, 0.43, 0, 1.9); k.paint(tint(P.brick, 0x6d5c50)).box(5.4, 0.78, 2.7, -0.6, 0, 0, { bottom: true, top: true }); });
  for (const [x, y, z, a, l, c] of [[218.2, 1.6, -40.1, 0, 4.2, 0x7f8f78], [226.2, Y + 0.5, -36.2, 0.5, 3.7, 0x8aa0a6]] as const) k.at(x, y, z, a, k => k.paint(wash(c)).skin([[-l / 2, 0.55], [-l * 0.1, 0.72], [l * 0.32, 0.5], [l / 2, 0.04]].map(([u, w]) => [[u, 0.5, w], [u, 0.05, w * 0.6], [u, 0.05, -w * 0.6], [u, 0.5, -w]] as V3[]).reverse(), { closed: false }).paint(P.pale).quad([-l / 2, 0.42, 0.5], [l * 0.32, 0.42, 0.45], [l * 0.32, 0.42, -0.45], [-l / 2, 0.42, -0.5]));
  k.paint(P.pile); for (const x of [222.6, 226, 229.4]) k.box(0.12, 2.1, 0.12, x, Y, -52.4, { bottom: true }); k.box(7.2, 0.08, 0.08, 226, Y + 2, -52.4);
}

/** Fair day. */
function sails(k: Kit) {
  const p: V3[] = [[218.2, Y + 3.55, -9.04], [226.8, Y + 3.67, -8.9], [226.64, Y + 3.55, 1.97], [218.27, Y + 3.67, 1.65]], c = [0xd3c5a0, 0xb58a3c, 0x4f6672, 0x8a5a48]; k.paint(tint(P.pale, 0x8d7250)); for (const q of p) k.box(0.07, 3.6, 0.07, q[0], Y, q[2], { bottom: true });
  for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 2 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; for (let j = 0; j < 7; j++) { const q = at((j + 0.5) / 7); k.paint(P.lamp).box(0.08, 0.1, 0.08, q[0], q[1] - 0.08, q[2]); if (!i) continue; const u = at((j + 0.2) / 7), v = at((j + 0.75) / 7); k.paint({ c: c[(i + j) % 4], m: M.cloth, wind: 0.3 }).sheet([u[0], u[1] - 0.55, u[2]], [v[0], v[1] - 0.55, v[2]], [v[0], v[1] - 0.2, v[2]], [u[0], u[1] - 0.2, u[2]]); } }
  k.paint({ c: 0xd3c5a0, m: M.cloth, wind: 0.08 }).sheet([219.6, Y + 2.1, -8.95], [225.4, Y + 2.1, -8.95], [225.4, Y + 2.95, -8.95], [219.6, Y + 2.95, -8.95]); k.paint(tint(P.timber, 0x55786f)).box(0.8, 0.8, 4.5, 219.55, Y, -5.9);
}
