// The union kitchen. Soup from eleven, pie until it is gone, dominoes until
// somebody has to catch something. The fan was bent by a ladder in the spring
// and has been about to be mended ever since.
import { Kit, M, weld, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { LAND } from '../../../core/places.ts';
import type { Options } from '../index.ts';
import { keptAt, left, living } from '../kept.ts';
import { P } from '../palette.ts';
import { Q, bars, bleed, chair, coat, crate, dip, disc, gasBottle, hash, mark2, mix, pendant, pipe, plate, rod, scrawl, sheeted, slab2, tin, tint, weed, type Rect } from './bits.ts';
import { yardFills } from './ground.ts';
import { settle, type Fill } from './light.ts';
import { Y, num } from './plan.ts';

const { PI } = Math, K = LAND.kitchen, EAVE = 4.72, PEAK = 6.45, MID = (K.z0 + K.z1) / 2, T = 0.14;
/** The wall with the hole in it. */
const PART = -287.6, HATCH = { z0: 16.7, z1: 20.3, y0: Y + 1.02, y1: Y + 2.2 }, GAP = { z0: 21.35, z1: 22.4 };
const FAN: V3 = [-281.5, Y + 2.5, 21.65], TABLE = { x: -282.6, l: 6, a: 20.3, b: 23.05 };
const roof = (z: number) => EAVE + (1 - Math.abs(z - MID) / (MID - K.z0)) * (PEAK - EAVE);
interface Win { a: number; b: number; y0: number; y1: number; door?: boolean }
/** Openings along each wall, in world x or z. */
const OPEN: Record<'north' | 'east' | 'south' | 'west', Win[]> = {
  north: [{ a: -285.02, b: -283.98, y0: Y, y1: Y + 2.1, door: true }, { a: -282.9, b: -280.9, y0: Y + 0.98, y1: Y + 2.1 }, { a: -290.7, b: -289.1, y0: Y + 1.3, y1: Y + 2.15 }],
  east: [{ a: 16.45, b: 17.5, y0: Y, y1: Y + 2.1, door: true }, { a: 19.4, b: 22.4, y0: Y + 0.95, y1: Y + 2.15 }],
  south: [{ a: -286.5, b: -284.7, y0: Y + 0.95, y1: Y + 2.15 }, { a: -283.3, b: -281.5, y0: Y + 0.95, y1: Y + 2.15 }, { a: -280.1, b: -278.3, y0: Y + 0.95, y1: Y + 2.15 }],
  west: [{ a: 17.1, b: 19.5, y0: Y + 1.1, y1: Y + 2.15 }],
};
/** Stand outside and face a wall. s runs left to right. */
const FACE = { north: { at: [K.x1, 0, K.z0] as V3, ry: PI, w: K.x1 - K.x0, s: (v: number) => K.x1 - v }, east: { at: [K.x1, 0, K.z1] as V3, ry: PI / 2, w: K.z1 - K.z0, s: (v: number) => K.z1 - v }, south: { at: [K.x0, 0, K.z1] as V3, ry: 0, w: K.x1 - K.x0, s: (v: number) => v - K.x0 }, west: { at: [K.x0, 0, K.z0] as V3, ry: -PI / 2, w: K.z1 - K.z0, s: (v: number) => v - K.z0 } };
const cut = (h: Win, s: (v: number) => number): Rect & { door?: boolean } => ({ a: Math.min(s(h.a), s(h.b)), b: Math.max(s(h.a), s(h.b)), y0: h.y0, y1: h.y1, door: h.door });

export function kitchen(o?: Options): Mesh {
  const told = keptAt(o, 'kitchen'), gone = left(told), lit = gone ? 0 : num(o, 'lit', 1, 0, 1), out = new Kit(1402), k = new Kit(1403); living(out, told, 0x46655a, out => { shell(out, lit, told?.u === 'boarded'); yard(out, lit); });
  k.ground(Y, 0.7, 0.62); room(k); tables(k); tennis(k); walls(k); works(k, lit);
  // Setting the table mustn't change the shade of all the boards after it.
  if (o?.soup === true && !gone) serve(k);
  const panes = (Object.keys(OPEN) as (keyof typeof OPEN)[]).flatMap(side => OPEN[side].map(h => { const f = FACE[side], n: V3 = [-Math.sin(f.ry), 0, -Math.cos(f.ry)], m = (h.a + h.b) / 2, ns = side === 'north' || side === 'south'; return { x: ns ? m : f.at[0], y: (h.y0 + h.y1) / 2, z: ns ? f.at[2] : m, nx: n[0], ny: n[1], nz: n[2], a: (h.b - h.a) * (h.y1 - h.y0) }; }));
  const fills: Fill[] = lit ? [{ at: [-284.4, Y + 1.9, TABLE.a], p: 1.5 * lit, r: 6.5 }, { at: [-280.6, Y + 1.9, 21.9], p: 1.5 * lit, r: 6.5 }, { at: [-281.25, Y + 1.9, 15.95], p: 1.3 * lit, r: 5.5 }, { at: [-289.6, Y + 2.0, 19.2], p: 1.7 * lit, r: 6 }, { at: [-291, Y + 0.6, 20.9], p: 0.5, r: 2.4 }] : [];
  k.floor(K.x1 - K.x0 + 0.5, K.z1 - K.z0 + 0.4, (K.x0 + K.x1) / 2, Y + 0.1, MID); k.zone('kitchen', K.x1 - K.x0, 4, K.z1 - K.z0, (K.x0 + K.x1) / 2, Y, MID, 0.34, 'wood');
  return weld([settle(out.build(), { floor: Y, panes: [], base: 1, fills: yardFills(lit), glow: 0.8 }), settle(k.build(), { eyes: { x0: K.x0 - 0.5, x1: K.x1 + 0.5, y0: Y + 0.12, y1: Y + 2.2, z0: K.z0 - 0.5, z1: K.z1 + 0.5 }, floor: Y + 0.05, panes, fills, base: 0.07, gain: 3.0, dim: x => x < PART ? 0.8 : 1 })]);
}
const F = Y + 0.1;

/** Boards outside, painted by a different shift each year. */
function shell(k: Kit, lit: number, boarded = false) {
  k.ground(Y, 0.6, 0.62); const rows = Array.from({ length: 12 }, (_, i) => Y + 0.16 + i * (EAVE - Y - 0.16) / 11);
  for (const side of ['north', 'east', 'south', 'west'] as const) { const f = FACE[side], holes = OPEN[side].map(h => cut(h, f.s)), gable = side === 'east' || side === 'west'; k.at(...f.at, f.ry, k => {
    k.paint({ ...P.brickDark, vary: 0.05 }); let at = 0; for (const h of [...holes.filter(h => h.door).sort((a, b) => a.a - b.a), { a: f.w, b: f.w }]) { if (h.a - at > 0.1) k.box(h.a - at, 0.24, 0.1, (at + h.a) / 2, Y - 0.06, 0, { bottom: true }); at = h.b; }
    const wash = (c: number, r: number): Paint => ({ ...tint({ c: 0xd2bd8c, m: M.wood }, hash(c, r, side.length) < 0.16 ? 0xb59a63 : 0xe2d6b6, hash(r, c, side.length) * 0.5), vary: 0 }); sheeted(k, f.w, rows, () => EAVE, holes, { sheet: 5.2, lap: 0.022, raw: true, paint: wash }); if (gable) gableBoards(k, f.w, 7, wash);
    k.paint({ c: 0x46655a, m: M.wood, vary: 0.03 }); for (const s of [0.06, f.w - 0.06]) k.box(0.13, EAVE - Y - 0.1, 0.06, s, Y + 0.12, 0.02, { bottom: true, top: true });
    for (const [i, h] of holes.entries()) { const w = h.b - h.a; k.paint({ c: 0x46655a, m: M.wood, vary: 0.03 }); for (const s of [h.a - 0.05, h.b + 0.05]) k.box(0.1, h.y1 - h.y0 + 0.1, 0.09, s, h.y0, 0.02, { bottom: true }); k.box(w + 0.3, 0.12, 0.12, (h.a + h.b) / 2, h.y1, 0.03); if (h.door) continue; k.box(w + 0.26, 0.06, 0.2, (h.a + h.b) / 2, h.y0 - 0.06, 0.06); k.paint(P.white).push().move(h.a, h.y0, -0.05); bars(k, w, h.y1 - h.y0, Math.round(w / 0.62), 2, 0.032, 0.04, 0.055); k.pop(); if (boarded) { k.paint({ ...Q.ply, vary: 0.12 }); for (let j = 0; j < 2; j++) k.push().move(h.a + w * (j + 0.5) / 2, h.y0 - 0.04, 0.03).roll((hash(j, i, side.length) - 0.5) * 0.035).box(w / 2 + 0.06, h.y1 - h.y0 + 0.1, 0.022).pop(); } k.paint(lit ? { c: 0x9a6a36, m: M.glass, glow: 0.62 * lit, vary: 0.05 } : { c: 0x25333d, m: M.glass, vary: 0.1 }); for (let j = 0; j < 2; j++) k.quad([h.a + w * j / 2, h.y0, -0.06], [h.a + w * (j + 1) / 2, h.y0, -0.06], [h.a + w * (j + 1) / 2, h.y1, -0.06], [h.a + w * j / 2, h.y1, -0.06]); void i; }
    let from = 0; for (const h of [...holes.filter(h => h.door).sort((a, b) => a.a - b.a), { a: f.w, b: f.w }]) { if (h.a - from > 0.2) k.solid(h.a - from, 0.3, (from + h.a) / 2, -0.12, Y, 3); from = h.b; }
    if (side === 'east') { k.paint({ c: 0x46655a, m: 0, vary: 0 }).letters('UNION KITCHEN', 0.4, f.w / 2, EAVE + 0.18, 0.03, { weight: 0.075, track: 0.34 }); }
  }); }
  // Iron on the roof, some of it from somewhere else.
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const x0 = K.x0 - 0.35 + i * 1.57, x1 = x0 + 1.6, ze = s < 0 ? K.z0 - 0.42 : K.z1 + 0.42, ye = EAVE - 0.13, up = 0.012 * (i % 2), c = hash(i, s) < 0.2 ? Q.zinc : hash(i, s) > 0.85 ? Q.primer : Q.roofRust, top = PEAK + 0.06, half = (a: V3, b: V3, c: V3, d: V3) => k.skin([[d, a], [c, b]], { closed: false }); k.paint({ ...tint(c, 0x5f4a3c, hash(i, s, 3) * 0.3), vary: 0 }); if (s > 0) half([x0, ye + up, ze], [x1, ye + up, ze], [x1, top + up, MID], [x0, top + up, MID]); else half([x1, ye + up, ze], [x0, ye + up, ze], [x0, top + up, MID], [x1, top + up, MID]); }
  k.paint({ c: 0x6d6250, m: M.wood, vary: 0 }); for (const s of [-1, 1]) { const ze = MID + s * (MID - K.z0 + 0.42), a: V3 = [K.x0 - 0.35, EAVE - 0.15, ze], b: V3 = [K.x1 + 0.35, EAVE - 0.15, ze], c: V3 = [K.x1 + 0.35, PEAK + 0.045, MID], d: V3 = [K.x0 - 0.35, PEAK + 0.045, MID]; if (s > 0) k.quad(b, a, d, c); else k.quad(a, b, c, d); }
  k.paint({ ...Q.roofRust, c: 0x6a5143 }).beam([K.x0 - 0.38, PEAK + 0.08, MID], [K.x1 + 0.4, PEAK + 0.08, MID], 0.34, 0.05); k.paint({ c: 0x46655a, m: M.wood, vary: 0.04 }); for (const x of [K.x0 - 0.36, K.x1 + 0.36]) for (const s of [-1, 1]) k.beam([x, EAVE - 0.2, MID + s * (MID - K.z0 + 0.42)], [x, PEAK - 0.02, MID], 0.05, 0.2); for (const s of [-1, 1]) { k.box(K.x1 - K.x0 + 0.7, 0.05, 0.4, (K.x0 + K.x1) / 2, EAVE - 0.2, MID + s * (MID - K.z0 + 0.2)); k.paint(Q.galv).beam([K.x0 - 0.35, EAVE - 0.17, MID + s * (MID - K.z0 + 0.47)], [K.x1 + 0.35, EAVE - 0.24, MID + s * (MID - K.z0 + 0.47)], 0.1, 0.09); k.paint({ c: 0x46655a, m: M.wood, vary: 0.04 }); }
  k.paint(Q.galv); pipe(k, [[K.x1 + 0.3, EAVE - 0.26, K.z0 - 0.47], [K.x1 + 0.08, EAVE - 0.5, K.z0 - 0.1], [K.x1 + 0.08, Y + 0.7, K.z0 - 0.1], [K.x1 + 0.16, Y + 0.56, K.z0 - 0.16]], 0.04, 6);
  // Chimney at the back, for the range. On the ridge, a cowl, and a hen that knows which way it is blowing.
  k.paint({ ...P.brick, vary: 0.04 }).box(0.62, 4.9, 0.9, K.x0 - 0.3, Y, 20.75, { bottom: true }).box(0.74, 0.16, 1.02, K.x0 - 0.3, Y + 4.72, 20.75); k.paint({ c: 0xa5644a, m: M.stone }); for (const z of [20.5, 21.0]) k.lathe([[0.13, 0], [0.1, 0.42], [0.125, 0.45]], 9, K.x0 - 0.3, Y + 4.88, z, { caps: false }); k.solid(0.7, 1.0, K.x0 - 0.3, 20.75, Y, 3);
  k.paint(Q.galv).cyl(0.2, 0.34, -284.6, PEAK, MID, 10).lathe([[0.36, 0.3], [0.3, 0.5], [0.04, 0.62]], 12, -284.6, PEAK, MID); k.at(-278.6, PEAK + 0.06, MID, 0.5, k => { k.paint(P.iron); rod(k, [0, 0, 0], [0, 0.95, 0], 0.013, 5); rod(k, [-0.42, 0.82, 0], [0.42, 0.82, 0], 0.008, 4); const hen: V2[] = [[-0.3, 0.88], [-0.05, 0.84], [0.14, 0.88], [0.2, 1.04], [0.27, 1.13], [0.17, 1.17], [0.06, 1.06], [-0.16, 1.05], [-0.34, 1.22], [-0.38, 1.02]]; for (const f of [0, 1]) { k.push(); if (f) k.turn(PI); slab2(k, f ? hen.map(([x, y]): V2 => [-x, y]).reverse() : hen, 0, 0.007); k.pop(); } });
}

/** Round the outside: what does not fit, what smells, and where people sit when it is fine. */
function yard(k: Kit, lit: number) {
  k.ground(Y, 0.5, 0.66); const lamp = (x: number, y: number, z: number, wall: V3, name: string) => { k.paint(P.iron); pipe(k, [wall, [wall[0] * 0.6 + x * 0.4, y + 0.42, wall[2] * 0.6 + z * 0.4], [x, y + 0.38, z], [x, y + 0.2, z]], 0.018, 5); k.push().move(x, y, z); k.paint(Q.enamel).lathe([[0.22, 0], [0.13, 0.08], [0.04, 0.2]], 12, 0, 0, 0, { caps: false }); k.paint(lit ? { ...Q.enamelIn, glow: 0.4 * lit } : Q.enamelIn).lathe([[0.038, 0.19], [0.126, 0.077], [0.216, 0]], 12, 0, 0, 0, { caps: false }); k.paint(lit ? P.lamp : P.cream).ball(0.05, 0.06, 0.05, 0, 0.03, 0, 8, 5); k.pop(); if (lit) k.light(x, y - 0.05, z, { r: 8, p: 1.4 * lit, name }); };
  lamp(-284.5, Y + 2.62, K.z0 - 0.72, [-284.5, Y + 2.5, K.z0 - 0.02], 'kitchenDoor');
  // North door, off its hook and tied to a ring with string. Two steps nobody measured.
  k.at(-283.98, Y + 0.12, K.z0 - 0.05, 2.86, k => { door(k, { c: 0xa0874f, m: M.wood, vary: 0.03 }); }); k.paint(P.concrete).box(1.7, 0.1, 0.8, -284.5, Y, K.z0 - 0.36); k.floor(1.7, 0.9, -284.5, Y + 0.1, K.z0 - 0.38);
  k.at(K.x1 - 0.02, Y + 0.12, 16.45, -0.28 - PI / 2 + PI / 2, k => door(k, { c: 0x46655a, m: M.wood, vary: 0.03 })); k.paint(P.concrete).box(0.8, 0.1, 1.7, K.x1 + 0.36, Y, 16.98); k.floor(0.9, 1.7, K.x1 + 0.38, Y + 0.1, 16.98); k.solid(0.95, 0.1, K.x1 + 0.45, 16.32, Y, 2);
  // Pallets over the mud, as far as the concrete.
  for (let i = 0; i < 4; i++) k.push().move(K.x1 + 1.35 + i * 1.12, Y, 16.95 + (hash(i) - 0.5) * 0.16).turn((hash(i, 2) - 0.5) * 0.09).paint(P.pier).boards(1.05, 1.15, 0, 0.055, 0, { board: 0.19, gap: 0.04, thick: 0.03, along: 'z' }).pop(); k.floor(4.6, 1.2, K.x1 + 3.0, Y + 0.05, 16.95);
  // The sunny bench. Somebody's knitting, somebody's tea.
  k.at(K.x1 + 0.42, Y, 20.9, PI / 2, k => { k.paint(P.pale).box(2.7, 0.045, 0.34, 0, 0.44, 0).box(2.7, 0.16, 0.03, 0, 0.66, -0.2); k.paint(P.timber); for (const x of [-1.1, 0, 1.1]) k.box(0.07, 0.44, 0.3, x, 0, 0).beam([x, 0.4, -0.14], [x, 0.84, -0.22], 0.05, 0.05); k.solid(2.7, 0.4, 0, 0, 0, 0.5); k.push().move(-0.85, 0.465, 0); cup(k, P.teal); k.pop(); k.push().move(0.5, 0.465, 0.02); k.paint({ c: 0xb9862e, m: M.cloth }).soft(0.26, 0.09, 0.2, 0, 0, 0, 0.035); k.paint({ c: 0x6f8f8a, m: M.cloth }).ball(0.055, 0.055, 0.055, 0.2, 0.055, 0.03, 7, 5); k.paint(P.pale); rod(k, [-0.12, 0.09, 0.06], [0.16, 0.17, -0.05], 0.004, 3); rod(k, [-0.1, 0.09, -0.06], [0.17, 0.16, 0.06], 0.004, 3); k.pop(); k.mark('kitchen.bench0', -0.45, 0, 0.1, 0, 'sit', 0.46).mark('kitchen.bench1', 1.05, 0, 0.1, 0, 'sit', 0.46); });
  // Herbs in catering tins. Thyme, sage, something, thyme.
  k.at(-282.95, Y, K.z0 - 0.3, 0, k => { for (let i = 0; i < 4; i++) { k.push().move(i * 0.36, 0, (hash(i) - 0.5) * 0.1); const c = [P.alloy, Q.wine, P.sage, P.mustard][i]; k.paint({ ...c, m: M.metal, vary: 0.06 }).lathe([[0.1, 0], [0.1, 0.25], [0.09, 0.24]], 9, 0, 0, 0, { caps: false }); disc(k.paint(P.dirt), 0.092, 0, 0.225, 0, 9); weed(k, 0, 0.22, 0, 0.16 + hash(i, 4) * 0.2, 7, i % 2 ? Q.weed : { ...P.leaf, c: 0x7c8a6e }); k.pop(); } });
  k.at(K.x0 - 0.45, Y, 23.2, -PI / 2, k => { for (const [x, c] of [[-0.3, Q.wineIron], [0.02, P.mustard]] as const) { k.push().move(x, 0, 0); gasBottle(k, { ...c, m: M.metal }, 1.25); k.pop(); } k.solid(0.7, 0.4, -0.14, 0, 0, 1.3); }); for (const [x, z, c] of [[-289.6, K.z0 - 0.55, Q.galv], [-290.35, K.z0 - 0.5, P.teal]] as const) k.at(x, Y, z, 0.4, k => { k.paint({ ...c, m: M.metal }).lathe([[0.23, 0], [0.27, 0.66], [0.285, 0.68], [0.285, 0.72], [0.1, 0.8], [0.02, 0.81]], 11); k.solid(0.56, 0.56, 0, 0, 0, 0.9, true); });
  k.at(-287.4, Y, K.z0 - 0.42, 0.1, k => { k.paint({ ...P.pale, vary: 0.1 }).box(0.6, 0.28, 0.42).paint({ ...P.sage, vary: 0.1 }).box(0.6, 0.28, 0.42, 0.03, 0.3, 0.01); k.push().move(-0.02, 0.6, 0).turn(0.07); crate(k, 0.6, 0.28, 0.42, Q.boardDark, { c: 0x7a5a33, m: M.leaf }); k.pop(); k.solid(0.65, 0.5, 0, 0, 0, 0.9); });
}
/** Boards that stop where the roof does. */
function gableBoards(k: Kit, w: number, n: number, paint: (half: number, row: number) => Paint, lap = 0.022) {
  const h = (PEAK - EAVE) / n, e = (y: number) => (y - EAVE) / (PEAK - EAVE) * w / 2 * 0.985;
  for (let i = 0; i < n; i++) { const y0 = EAVE + i * h, y1 = y0 + h, a = e(y0), b = e(y1); k.paint(paint(7, i + 20)).quad([a, y0, lap], [w / 2, y0, lap], [w / 2, y1, 0], [b, y1, 0]).paint(paint(8, i + 20)).quad([w / 2, y0, lap], [w - a, y0, lap], [w - b, y1, 0], [w / 2, y1, 0]); }
}
function door(k: Kit, c: Paint) { k.paint(c).box(1.0, 0.95, 0.045, 0.5, 0, 0).box(0.11, 1.1, 0.045, 0.055, 0.95, 0).box(0.11, 1.1, 0.045, 0.945, 0.95, 0).box(1.0, 0.13, 0.045, 0.5, 1.92, 0); k.paint(tint(c, 0x2b2422, 0.25)); for (const s of [-1, 1]) k.box(0.7, 0.62, 0.004, 0.5, 0.17, s * 0.0235); k.paint({ c: 0x31464a, m: M.glass }).sheet([0.11, 0.95, 0], [0.89, 0.95, 0], [0.89, 1.92, 0], [0.11, 1.92, 0]); k.paint(P.brass); for (const s of [-1, 1]) k.ball(0.028, 0.028, 0.028, 0.92, 0.98, s * 0.05, 7, 5); }
/** Enamel, chipped at the lip. Leave a finger's breadth above the tea. */
function cup(k: Kit, c: Paint) {
  const enamel: Paint = { ...c, m: M.paint, vary: .012 };
  k.paint(enamel).lathe([[.031, 0], [.036, .005], [.041, .079], [.039, .084], [.036, .08], [.034, .048]], 14, 0, 0, 0, { caps: false });
  k.paint({ ...Q.wineIron, vary: .012 }).lathe([[.041, .078], [.043, .082], [.04, .086], [.036, .084], [.036, .08]], 14, 0, 0, 0, { caps: false });
  pipe(k.paint(enamel), [[.038, .065, 0], [.057, .066, 0], [.065, .058, 0], [.065, .038, 0], [.056, .026, 0], [.036, .019, 0]], .006, 6);
  disc(k.paint({ c: 0x42211a, m: M.glass, vary: .006 }), .036, 0, .064, 0, 14);
  disc(k.paint(P.cream), .0026, .027, .0643, .017, 6);
}

/** The vinegar, the pepper sauce and the salt both tables share. */
function cruets(k: Kit) {
  for (const [dx, dz, r, h, color, cap] of [[0, 0, .032, .2, 0x5a2d1f, Q.brown], [.08, .02, .028, .16, 0x9e3e1d, Q.wine]] as const) {
    k.push().move(dx, 0, dz);
    k.paint({ c: color, m: M.glass, vary: .006 }).lathe([[r * .91, 0], [r, .006], [r, h * .61], [r * .89, h * .68], [.013, h * .8], [.013, h]], 12);
    // The paper stops at the seam on the back.
    k.paint({ ...P.cream, m: M.paper, vary: .012 }).lathe([[r + .0005, .027], [r + .0005, h * .54]], 12, 0, 0, 0, { caps: false, arc: 5.92 });
    k.paint(cap).lathe([[.015, h - .014], [.016, h - .011], [.015, h + .006], [.012, h + .009]], 10);
    k.paint({ ...cap, m: M.paint, vary: 0 }).push().turn(PI / 2).move(0, h * .34, r + .001);
    k.letters(dx ? 'HOT' : 'V', .014, 0, 0, .001, { weight: .0026, track: .09 });
    k.pop().pop();
  }
  k.paint(P.white).lathe([[.021, 0], [.022, .005], [.021, .049], [.016, .059]], 10, .03, 0, .09);
  k.paint(Q.bright).lathe([[.019, .055], [.019, .064], [.012, .07]], 10, .03, 0, .09);
  for (const [x, z] of [[.03, .084], [.025, .093], [.035, .093]]) disc(k.paint(P.iron), .0018, x, .0704, z, 5);
}

const dish = (k: Kit, c: Paint = P.white, r = 0.115) => k.paint({ ...c, m: M.paint }).lathe([[r * 0.55, 0], [r, 0.016], [r * 0.62, 0.008], [0.002, 0.007]], 11, 0, 0, 0, { caps: false });
function pie(k: Kit, whole = true) { k.paint(P.alloy).lathe([[0.1, 0], [0.135, 0.045]], 11, 0, 0, 0, { caps: false }); k.paint({ c: 0xb3966a, m: M.stone, vary: 0.05 }).lathe([[0.143, 0.04], [0.138, 0.058], [0.08, 0.078], [0.002, 0.08]], 11, 0, 0, 0, { caps: false }); if (!whole) { k.paint({ c: 0x6b4032, m: M.stone }).prism([[0, 0], [0.14, 0.02], [0.1, 0.1]], 0.045, 0.036); } k.paint({ c: 0x6b4d36, m: M.stone, vary: 0 }); for (let i = 0; i < 3; i++) k.push().turn(i * 2.1).box(0.05, 0.004, 0.008, 0.05, 0.078, 0).pop(); }

/** Floor, lining, roof timbers. */
function room(k: Kit) {
  const x0 = K.x0 + T, x1 = K.x1 - T, z0 = K.z0 + T, z1 = K.z1 - T;
  k.noGround(); k.paint({ c: 0x4a3a2c, m: M.wood, vary: 0 }).quad([PART, F - 0.012, z1], [x1, F - 0.012, z1], [x1, F - 0.012, z0], [PART, F - 0.012, z0]); const n = 34; for (let j = 0; j < n; j++) { const a = z0 + (z1 - z0) * j / n, b = z0 + (z1 - z0) * (j + 1) / n - 0.01; let x = PART; while (x < x1 - 0.01) { const l = Math.min(x1 - x, 2.4 + hash(x, j) * 2.6); k.paint({ ...tint(P.deck, hash(j, x) < 0.5 ? 0x6a5442 : 0xa58c6c, hash(x, j, 2) * 0.45), vary: 0.03 }).quad([x + 0.005, F, b], [x + l, F, b], [x + l, F, a], [x + 0.005, F, a]); x += l; } }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) { const w = (PART - x0) / 5, d = (z1 - z0) / 12, a = x0 + w * i, b = z0 + d * j; k.paint({ c: (i + j) % 2 ? 0x47595c : 0xa0947c, m: M.stone, vary: 0.08 }).quad([a, F, b + d], [a + w, F, b + d], [a + w, F, b], [a, F, b]); }
  k.ground(F, 0.7, 0.66); const rows = [F, F + 1.12, EAVE], lining = (tone: number) => (c: number, r: number): Paint => r ? { ...tint({ c: 0xdccda6, m: M.wood }, 0xb39a69, hash(c, r, tone) * 0.24), vary: 0 } : { ...tint({ c: 0x5a786a, m: M.wood }, 0x2f3f38, hash(c, tone) * 0.24), vary: 0 };
  for (const side of ['north', 'east', 'south', 'west'] as const) { const f = FACE[side], w = f.w, holes = OPEN[side].map(h => cut(h, f.s)).map(h => ({ ...h, a: w - h.b, b: w - h.a })), gable = side === 'east' || side === 'west'; k.at(...f.at, f.ry, k => { k.move(w, 0, -T).turn(PI); sheeted(k, w, gable ? [...rows, PEAK] : rows, gable ? s => roof(K.z0 + s) - 0.02 : () => EAVE, holes, { sheet: 0.95, lap: 0, raw: true, split: gable ? [w / 2] : [], paint: lining(side.length) }); k.paint({ c: 0x46655a, m: M.wood, vary: 0.04 }); let at = 0; for (const h of [...holes.filter(h => h.door).sort((a, b) => a.a - b.a), { a: w, b: w }]) { if (h.a - at > 0.1) k.box(h.a - at, 0.05, 0.03, (at + h.a) / 2, F + 1.1, 0.014).box(h.a - at, 0.12, 0.024, (at + h.a) / 2, F, 0.012, { bottom: true }); at = h.b; } k.paint(P.white); for (const h of holes) { for (const s of [h.a - 0.03, h.b + 0.03]) k.box(0.07, h.y1 - h.y0, T + 0.06, s, h.y0, -0.02, { top: true, bottom: true }); k.box(h.b - h.a + 0.16, 0.08, T + 0.06, (h.a + h.b) / 2, h.y1, -0.02); if (!h.door) k.box(h.b - h.a + 0.2, 0.05, T + 0.16, (h.a + h.b) / 2, h.y0 - 0.045, 0.03); } }); }
  // The partition, with the hatch.
  const s = (z: number) => K.z1 - z, w = K.z1 - K.z0, holes: Rect[] = [{ a: s(HATCH.z1), b: s(HATCH.z0), y0: HATCH.y0, y1: HATCH.y1 }, { a: s(GAP.z1), b: s(GAP.z0), y0: F, y1: F + 2.05 }]; k.at(PART, 0, K.z1, PI / 2, k => { for (const f of [0, 1]) { k.push(); if (f) k.move(w, 0, -0.1).turn(PI); sheeted(k, w, rows, () => EAVE, f ? holes.map(h => ({ ...h, a: w - h.b, b: w - h.a })) : holes, { sheet: 0.95, lap: 0, raw: true, paint: lining(f + 11) }); k.pop(); } k.paint({ c: 0x46655a, m: M.wood, vary: 0.04 }).box(w, 0.09, 0.16, w / 2, EAVE, -0.05); for (const h of holes) { for (const x of [h.a - 0.03, h.b + 0.03]) k.box(0.09, h.y1 - h.y0, 0.17, x, h.y0, -0.05, { top: true, bottom: true }); k.box(h.b - h.a + 0.2, 0.1, 0.18, (h.a + h.b) / 2, h.y1, -0.05); }
    // The counter has a dip in it exactly as wide as a tray.
    k.paint({ ...Q.top, c: 0xa88256 }).box(HATCH.z1 - HATCH.z0 + 0.3, 0.06, 0.72, (holes[0].a + holes[0].b) / 2, HATCH.y0 - 0.05, 0.02); k.paint(Q.galv).box(HATCH.z1 - HATCH.z0, 0.004, 0.36, (holes[0].a + holes[0].b) / 2, HATCH.y0 + 0.01, 0.15); for (let i = 0; i < 4; i++) { const x = holes[0].a + 0.4 + i * 0.93; k.paint(P.timber).beam([x, HATCH.y0 - 0.06, 0.3], [x, HATCH.y0 - 0.42, 0.02], 0.05, 0.05); }
    k.solid(w - (s(GAP.z0)), 0.2, (s(GAP.z0) + w) / 2, -0.05, Y, 3).solid(s(GAP.z1), 0.2, s(GAP.z1) / 2, -0.05, Y, 3).solid(HATCH.z1 - HATCH.z0 + 0.3, 0.74, (holes[0].a + holes[0].b) / 2, 0.02, Y, 1.15);
    // A shutter, hooked high enough for a tall customer in a cap.
    k.push().move((holes[0].a + holes[0].b) / 2, HATCH.y1 + 0.02, 0.06).pitch(-1.49); k.paint({ c: 0x46655a, m: M.wood, vary: 0.05 }); for (let i = 0; i < 5; i++) k.box(HATCH.z1 - HATCH.z0 - 0.1, 0.19, 0.025, 0, -1.0 + i * 0.2, 0); k.pop();
  });
  // Underside of the roof, and the frames that hold it up. The gap above it keeps the weather out, and the sun.
  for (const q of [-1, 1]) for (let i = 0; i < 9; i++) { const a = x0 + (x1 - x0) * i / 9, b = x0 + (x1 - x0) * (i + 1) / 9, ze = q < 0 ? K.z0 : K.z1; k.paint({ ...tint({ c: 0xcdbd95, m: M.wood }, 0x8f7a52, 0.1 + hash(i, q) * 0.3), vary: 0.01 }); if (q > 0) k.quad([b, EAVE - 0.16, ze], [a, EAVE - 0.16, ze], [a, PEAK - 0.17, MID], [b, PEAK - 0.17, MID]); else k.quad([a, EAVE - 0.16, ze], [b, EAVE - 0.16, ze], [b, PEAK - 0.17, MID], [a, PEAK - 0.17, MID]); }
  k.paint(Q.beam); for (const x of [-289.7, -286, -283, -280]) { k.beam([x, EAVE + 0.05, z0], [x, EAVE + 0.05, z1], 0.11, 0.18).beam([x, EAVE + 0.12, MID], [x, PEAK - 0.26, MID], 0.1, 0.1); for (const q of [-1, 1]) k.beam([x, EAVE - 0.12, MID + q * 5.3], [x, PEAK - 0.27, MID], 0.09, 0.15).beam([x, EAVE + 0.2, MID + q * 0.1], [x, roof(MID + q * 2.4) - 0.28, MID + q * 2.4], 0.08, 0.09); } k.beam([x0, PEAK - 0.24, MID], [x1, PEAK - 0.24, MID], 0.07, 0.16); for (const q of [-1, 1]) k.beam([x0, roof(MID + q * 2.6) - 0.24, MID + q * 2.6], [x1, roof(MID + q * 2.6) - 0.24, MID + q * 2.6], 0.08, 0.13);
}

// Stagger the places on the long benches. Kit sits a little farther
// back, with room to raise his bread clear of Gus’s view of Hollis.
const PLACES = [1.505, 1.36, -.47, -.02, -2.58, -2.45];
function serve(k: Kit) {
  const { x, a } = TABLE;
  // Jo's canvas bag, close enough to keep a hand on it. The three
  // insulated handles are the ones you see on her hip at work.
  k.at(x + PLACES[1] + .615, F + .45, a + .66, -.22, k => {
    k.paint({ c: 0x544839, m: M.cloth, vary: .03 }).soft(.34, .22, .15, 0, 0, 0, .024);
    k.paint({ c: 0x352d28, m: M.cloth }).box(.29, .006, .084, 0, .218, 0);
    k.paint({ c: 0x7b6b4f, m: M.cloth }).box(.22, .13, .027, 0, .024, -.08);
    for (const [dx, dy, tilt, c] of [[-.09, .083, .21, 0x8a5a2e], [.01, .064, -.12, 0xb58245], [.085, .091, -.27, 0x85432a]]) {
      k.paint({ c, m: M.paint }).push().move(dx, .215, 0).roll(tilt).pitch(-.1);
      k.lathe([[.012, 0], [.016, dy - .009], [.013, dy], [0, dy + .002]], 6, 0, 0, 0, { caps: false }).pop();
    }
    k.paint({ c: 0x403b2e, m: M.cloth });
    k.beam([.158, .164, 0], [.18, .203, -.066], .032, .006);
    k.beam([.18, .203, -.066], [.06, .03, -.106], .032, .006);
    k.beam([.06, .03, -.106], [-.16, .163, -.079], .032, .006);
  });
  for (let i = 0; i < 4; i++) {
    const near = Boolean(i % 2);
    k.at(x + PLACES[i], F + .756, a + (near ? .244 : -.235),
      (near ? PI : 0) + (hash(i, 84) - .5) * .26, k => soup(k, i));
  }
}

/** The four places at Gus's table. One of the old green bowls is gone. */
function soup(k: Kit, i: number) {
  const rim = i === 2 ? P.sky : Q.enamel;
  k.paint({ ...Q.enamelIn, vary: 0 }).lathe([[.055, 0], [.082, .018], [.105, .065]], 16, 0, 0, 0, { caps: false });
  k.paint({ ...rim, m: M.paint, vary: 0 }).lathe([[.105, .065], [.101, .073], [.093, .05]], 16, 0, 0, 0, { caps: false });
  disc(k.paint({ c: 0xae4225, m: M.paint, vary: 0 }), .096, 0, .051 + .003 * i, 0, 16);
  // The spoons have been laid down, one in the soup and three on the cloth.
  k.paint({ ...Q.bright, vary: 0 });
  if (i === 1) k.beam([.023, .041, .02], [.161, .108, .018], .013, .004);
  else {
    k.ball(.02, .005, .03, .15, .006, .05, 7, 3);
    k.beam([.15, .007, .03], [.15, .003, -.095], .012, .004);
  }
}

/** Two tables. One of them is two tables. */
function tables(k: Kit) {
  const { x, l, a, b } = TABLE, seat = 0.45, H = 0.75, bench = (z: number, len: number, cx: number, c: Paint) => { k.paint(c).box(len, 0.045, 0.14, cx, F + seat - 0.045, z - 0.075).box(len, 0.045, 0.14, cx, F + seat - 0.045, z + 0.075); k.paint(P.timber); for (const s of [-1, 0, 1]) k.box(0.05, seat - 0.045, 0.27, cx + s * (len / 2 - 0.35), F, z, { top: true, bottom: true }); k.solid(len, 0.3, cx, z, F, 0.5); };
  const top = (cx: number, z: number, len: number, h: number, c: Paint) => { for (let i = 0; i < 3; i++) k.paint({ ...c, vary: 0.08 }).box(len, 0.04, 0.255, cx, F + h - 0.04, z - 0.26 + i * 0.26); k.paint(P.timber); for (const s of [-1, 1]) { for (const e of [-1, 1]) k.beam([cx + s * (len / 2 - 0.4), F + h - 0.05, z + e * 0.12], [cx + s * (len / 2 - 0.4), F, z + e * 0.3], 0.07, 0.06); k.box(0.06, 0.08, 0.62, cx + s * (len / 2 - 0.4), F + h - 0.12, z); } k.beam([cx - len / 2 + 0.4, F + 0.3, z], [cx + len / 2 - 0.4, F + 0.3, z], 0.05, 0.08); k.solid(len, 0.78, cx, z, F, 0.8); };
  top(x, a, l, H, Q.top); bench(a - 0.66, l - 0.2, x, P.pale); bench(a + 0.66, l - 0.2, x, Q.topOld);
  // Oilcloth. The stripes have worn off where the elbows go.
  k.paint({ c: 0xd9d2ba, m: M.paint, vary: 0 }).box(l - 1.0, 0.005, 0.82, x - 0.3, F + H, a, { bottom: true }); for (const [z, w, c] of [[-0.3, 0.05, 0x5f7f86], [-0.2, 0.02, 0x5f7f86], [0.2, 0.02, 0x5f7f86], [0.3, 0.05, 0x5f7f86]] as const) for (let i = 0; i < 4; i++) { const len = (l - 1.0) / 4 * (0.72 + hash(i, z) * 0.27), cx = x - 0.3 - (l - 1) / 2 + (l - 1) * (i + 0.5) / 4; k.paint({ c, m: M.paint, vary: 0.05 }).quad([cx - len / 2, F + H + 0.0065, a + z + w / 2], [cx + len / 2, F + H + 0.0065, a + z + w / 2], [cx + len / 2, F + H + 0.0065, a + z - w / 2], [cx - len / 2, F + H + 0.0065, a + z - w / 2]); }
  top(x - 1.62, b, 2.74, H, { c: 0x6d8a80, m: M.wood }); top(x + 1.45, b + 0.03, 3.1, H + 0.022, Q.boardDark); bench(b - 0.66, 2.7, x - 1.7, Q.topOld); bench(b - 0.64, 3.0, x + 1.5, P.sage);
  for (const [i, dx, c, r] of [[0, -2.0, P.teal, 0.1], [1, 0.02, P.mustard, -0.2], [2, 2.05, P.sky, 0.06], [3, 1.1, P.pale, 0.5]] as const) k.at(x + dx, F, b + (i === 3 ? 0.98 : 0.68), PI + r, k => { chair(k, { ...c, vary: 0.05 }); if (i === 3) k.solid(0.4, 0.4, 0, 0, 0, 0.8); });
  for (let i = 0; i < 3; i++) { const sx = x + PLACES[2 * i], tx = x - 2 + i * 2.02; k.mark(`kitchen.seat${i * 2}`, sx, F, a - [.71, .66, .625][i], i === 2 ? 0 : .25, 'sit', seat).mark(`kitchen.seat${i * 2 + 1}`, x + PLACES[2 * i + 1], F, a + 0.66, i === 2 ? PI : PI - .22, 'sit', seat).mark(`kitchen.seat${i + 6}`, tx - 0.05, F, b - 0.65, 0, 'sit', seat).mark(`kitchen.seat${i + 9}`, tx + (i ? 0.03 : 0), F, b + 0.68, PI, 'sit', seat); }
  k.at(x + l / 2 + 0.36, F, a, -PI / 2 + 0.05, k => { chair(k, { ...Q.wine, c: 0x67453b, vary: 0.05 }); k.solid(0.4, 0.4, 0, 0, 0, 0.8); k.mark('kitchen.head', 0, 0, 0, 0, 'sit', seat); }); k.anchor('kitchen.table', x + 1.075, F + H + 0.007, a);
  // What is on them.
  const put = (dx: number, z: number, t: number, f: () => void, h = H) => { k.push().move(x + dx, F + h + 0.006, z).turn(t); f(); k.pop(); };
  for (const [dx, dz, c] of [[-2.08, -0.2, P.cream], [-1.3, 0.24, P.teal], [0.31, 0.26, P.white], [2.62, 0.2, P.mustard]] as const) put(dx, a + dz, hash(dx) * 6, () => cup(k, c)); for (const [dx, dz] of [[-1.95, 0.2], [-0.9, -0.2]] as const) put(dx, a + dz, 0, () => { dish(k); if (dx < -1) k.paint({ c: 0xb3966a, m: M.stone }).box(0.05, 0.02, 0.03, 0.01, 0.012, 0.01); });
  put(0.62, a - 0.06, 0.2, () => { k.paint(P.pale).box(0.42, 0.02, 0.22); k.paint({ c: 0x9d7a52, m: M.stone, vary: 0.02 }).skin([[-0.185, 0.35], [-0.165, 0.86], [-0.09, 1], [0.0, 1], [0.07, 0.96]].map(([x, s]) => [[0.92, 0], [1, 0.35], [1.02, 0.7], [0.72, 0.98], [0, 1.1], [-0.72, 0.98], [-1.02, 0.7], [-1, 0.35], [-0.92, 0]].map(([z, y]): V3 => [x, 0.02 + y * 0.115 * s + (1 - s) * 0.02, -z * 0.062 * (0.5 + s * 0.5)]))); k.paint({ c: 0xc9b083, m: M.stone, vary: 0 }); for (let i = 0; i < 3; i++) { const x = -0.14 + i * 0.062; k.quad([x - 0.008, 0.1475, 0.02], [x + 0.002, 0.1475, 0.024], [x + 0.03, 0.1475, -0.018], [x + 0.022, 0.1475, -0.024]); } k.paint({ c: 0xdfcfa8, m: M.stone }).box(0.012, 0.118, 0.112, 0.076, 0.02, 0).box(0.014, 0.012, 0.1, 0.12, 0.02, 0.01); k.paint(P.steel).box(0.2, 0.004, 0.022, 0.08, 0.02, 0.09); });
  put(-0.35, a + 0.02, 0.7, () => { k.paint({ c: 0x52777c, m: M.metal }).lathe([[0.085, 0], [0.118, 0.028], [0.133, 0.075], [0.12, 0.125], [0.08, 0.158], [0.062, 0.163]], 15, 0, 0, 0, { caps: false }); k.paint({ c: 0x486b70, m: M.metal }).lathe([[0.067, 0.162], [0.05, 0.18], [0.008, 0.188]], 13, 0, 0, 0, { caps: false }).ball(0.016, 0.015, 0.016, 0, 0.2, 0, 7, 4); k.paint({ c: 0x52777c, m: M.metal }).tube([[0.105, 0.05, 0], [0.165, 0.075, 0], [0.195, 0.12, 0], [0.225, 0.165, 0]], t => 0.027 - t * 0.014, 7, false); pipe(k, [[-0.112, 0.135, 0], [-0.165, 0.142, 0], [-0.196, 0.105, 0], [-0.175, 0.058, 0], [-0.122, 0.045, 0]], 0.009, 5); });
  for (const [dx, z] of [[2.45, a - .12], [-.35, b - .02]] as const) put(dx, z, 0, () => cruets(k));
  // Double nines. It is somebody's turn and has been for some time.
  put(-2.0, b, 0.06, () => { k.paint({ c: 0x2c2f33, m: M.paint, vary: 0 }); let px = -0.62, pz = 0.05, t = 0; const run = [0, 0, 1, 0, 0, 0, -1, 0, 0, 1, 0, 0]; run.forEach((r, i) => { t = r ? r * PI / 2 : 0; k.push().move(px, 0.0, pz).turn(t); k.paint({ c: 0x26282c, m: M.paint, vary: 0 }).box(0.075, 0.012, 0.037); k.paint({ c: 0xe9e2cf, m: M.paint, vary: 0 }).quad([-0.001, 0.0125, 0.016], [0.001, 0.0125, 0.016], [0.001, 0.0125, -0.016], [-0.001, 0.0125, -0.016]); for (const e of [-1, 1]) { const c = 1 + Math.floor(hash(i, e) * 3); for (let j = 0; j < c; j++) k.quad([e * 0.019 - 0.004 + (j - 1) * 0.009, 0.0125, (j - 1) * 0.009 + 0.004], [e * 0.019 + 0.004 + (j - 1) * 0.009, 0.0125, (j - 1) * 0.009 + 0.004], [e * 0.019 + 0.004 + (j - 1) * 0.009, 0.0125, (j - 1) * 0.009 - 0.004], [e * 0.019 - 0.004 + (j - 1) * 0.009, 0.0125, (j - 1) * 0.009 - 0.004]); } k.pop(); px += r || run[i + 1] ? 0.062 : 0.08; pz -= r * 0.02; }); for (const [dx, dz, n] of [[-0.35, 0.3, 4], [0.3, -0.31, 5]] as const) for (let i = 0; i < n; i++) k.paint({ c: 0x26282c, m: M.paint, vary: 0 }).push().move(dx + i * 0.047, 0, dz).turn((hash(i, n) - 0.5) * 0.2).box(0.037, 0.075, 0.012).pop(); k.anchor('kitchen.dominoes', 0, 0.02, 0); });
  // A jigsaw of a very large bridge. The middle is not in the box.
  put(1.35, b + 0.03, -0.05, () => { const w = (q: Paint, s: V2[], y: number) => { dip(k.paint({ ...q, vary: 0 })).fan(s.map(([x, z]): V3 => [x, y, z])); }, pp = (c: number): Paint => ({ c, m: M.paper }); w(pp(0x9cb6bf), [[-0.44, 0.02], [-0.1, 0.0], [-0.08, -0.12], [-0.05, -0.3], [-0.46, -0.29]], 0.003); w(pp(0xa9bfc4), [[0.07, 0.0], [0.45, 0.02], [0.44, -0.3], [0.04, -0.28], [0.1, -0.12]], 0.003); w(pp(0x4f7076), [[-0.45, 0.24], [0.44, 0.25], [0.45, 0.02], [0.07, 0.03], [-0.02, 0.09], [-0.1, 0.03], [-0.44, 0.02]], 0.003); k.paint({ c: 0x574f49, m: M.paper, vary: 0 }); const bar = (a: V2, b: V2, t: number) => { const dx = b[0] - a[0], dz = b[1] - a[1], q = Math.hypot(dx, dz), ox = -dz / q * t / 2, oz = dx / q * t / 2; k.quad([a[0] + ox, 0.0045, a[1] + oz], [b[0] + ox, 0.0045, b[1] + oz], [b[0] - ox, 0.0045, b[1] - oz], [a[0] - ox, 0.0045, a[1] - oz]); }; for (const s of [-1, 1]) { bar([s * 0.45, -0.02], [s * 0.1, -0.05], 0.022); bar([s * 0.27, -0.24], [s * 0.27, 0.08], 0.024); bar([s * 0.45, -0.08], [s * 0.27, -0.23], 0.008); bar([s * 0.27, -0.23], [s * 0.1, -0.11], 0.008); } for (let i = 0; i < 9; i++) k.paint({ c: [0x9cb6bf, 0x4f7076, 0x574f49][i % 3], m: M.paper, vary: 0.08 }).push().move(-0.7 + hash(i) * 0.2 + (i % 2) * 1.2, 0, -0.25 + hash(i, 3) * 0.5).turn(hash(i, 5) * 6).box(0.035, 0.003, 0.03).pop(); k.anchor('kitchen.jigsaw', 0, 0.02, 0); }, H + 0.022);
  }

/** The net is a strip of rudder cover. The bats are wing ribs that did not pass. */
function tennis(k: Kit) {
  k.at(-281.25, F, 15.95, 0.03, k => {
    const green: Paint = { c: 0x3c6455, m: M.paint, vary: 0.02 }, H = 0.76, line = (x: number, z: number, w: number, d: number) => k.quad([x - w / 2, H + 0.0015, z + d / 2], [x + w / 2, H + 0.0015, z + d / 2], [x + w / 2, H + 0.0015, z - d / 2], [x - w / 2, H + 0.0015, z - d / 2]);
    for (const s of [-1, 1]) k.paint(green).box(1.365, 0.03, 1.5, s * 0.686, H - 0.03, 0); k.paint({ c: 0xd9d3c0, m: M.paint, vary: 0.06 }); for (const s of [-1, 1]) { line(0, s * 0.735, 2.7, 0.025); line(s * 1.352, 0, 0.025, 1.44); } line(0.1, 0, 2.4, 0.012);
    k.paint(P.timber); for (const s of [-1, 1]) { for (const e of [-1, 1]) k.beam([s * 0.95, H - 0.03, e * 0.2], [s * 0.95, 0, e * 0.52], 0.06, 0.05); k.box(0.05, 0.05, 0.86, s * 0.95, 0.22, 0); k.box(0.05, 0.05, 1.2, s * 0.95, H - 0.08, 0); }
    k.paint(P.iron); for (const s of [-1, 1]) k.box(0.02, 0.17, 0.02, 0, H, s * 0.8); k.paint({ c: 0xd8cba8, m: M.cloth, vary: 0.02 }); for (let i = 0; i < 4; i++) { const a = -0.8 + i * 0.4, dip = (t: number) => H + 0.155 - 0.02 * Math.sin((t + 0.8) / 1.6 * PI); k.sheet([0, H + 0.015, a], [0, H + 0.015, a + 0.4], [0, dip(a + 0.4), a + 0.4], [0, dip(a), a]); }
    for (const [x, z, t, c] of [[-1.0, 0.32, 0.6, Q.wine.c], [0.86, -0.4, 2.3, 0x3d5866]] as const) { k.push().move(x, H + 0.012, z).turn(t).pitch(-PI / 2); k.paint({ c, m: M.paint, vary: 0 }); slab2(k, Array.from({ length: 10 }, (_, i): V2 => [Math.cos(i * 0.628) * 0.08, Math.sin(i * 0.628) * 0.09]), -0.009, 0.009); k.paint(P.pale).box(0.028, 0.1, 0.02, 0, -0.18, 0); k.pop(); } k.paint({ c: 0xeee7d5, m: M.paint }).ball(0.02, 0.02, 0.02, -0.72, H + 0.02, 0.1, 7, 5);
    k.solid(2.76, 1.52, 0, 0, 0, 0.9); k.mark('kitchen.tennis0', -1.75, 0, 0.1, PI / 2).mark('kitchen.tennis1', 1.75, 0, -0.1, -PI / 2).anchor('kitchen.net', 0, H + 0.15, 0);
  });
}
/** Things pinned, hung, chalked or left. */
function walls(k: Kit) {
  // The board. Lifts, lodgings, one glove.
  k.at(-279.15, F + 1.25, K.z0 + T + 0.012, 0, k => { k.paint(P.timber).box(2.5, 1.18, 0.03); k.paint({ c: 0xb0875a, m: M.cloth, vary: 0 }).box(2.38, 1.06, 0.008, 0, 0.06, 0.018); const bits: [number, number, number, number, number, number][] = [[-0.98, 0.72, 0.22, 0.3, 0xe8dfc8, 5], [-0.7, 0.62, 0.21, 0.29, 0xc9d3c4, 6], [-0.42, 0.78, 0.16, 0.22, 0xe0c37a, 3], [-0.9, 0.2, 0.3, 0.4, 0xd8b7a0, 0], [-0.12, 0.7, 0.28, 0.36, 0xe8e2d0, 7], [0.2, 0.86, 0.14, 0.18, 0xe8dfc8, 2], [0.24, 0.6, 0.16, 0.2, 0xc3d3d6, 3], [0.62, 0.66, 0.42, 0.4, 0x2f4a55, -1], [-0.45, 0.2, 0.2, 0.28, 0xe8dfc8, 5], [-0.12, 0.24, 0.14, 0.2, 0xe0c4b0, 2], [0.16, 0.2, 0.24, 0.32, 0xe6d9ae, 6], [0.5, 0.18, 0.2, 0.16, 0xe8dfc8, 2], [0.95, 0.2, 0.22, 0.34, 0xd9d6ca, 6], [1.0, 0.78, 0.16, 0.2, 0xe0c37a, 3]];
    bits.forEach(([x, y, w, h, c, n], i) => { k.push().move(x, y, 0.028 + (i % 3) * 0.003).roll((hash(i, 4) - 0.5) * 0.12); k.paint({ c, m: M.paper, vary: 0.02 }).quad([-w / 2, -h / 2 + 0.02, 0.012], [w / 2, -h / 2, 0.008], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]); k.paint({ c: [0x8a5a4e, 0x3f6f7a, 0xc99a45][i % 3], m: 0 }).box(0.014, 0.014, 0.012, 0, h / 2 - 0.022, 0.002); if (n > 0) { k.push().move(0, h / 2 - 0.055, 0.004).pitch(-0.03); scrawl(k, w * 0.78, n, (h - 0.08) / n, undefined, 0.003); k.pop(); } if (n === 0) { k.paint({ c: 0x7d4f46, m: M.paper, vary: 0 }); k.letters('DANCE', 0.07, 0, 0.05, 0.012, { weight: 0.016 }); k.paint({ c: 0x4a5a62, m: M.paper, vary: 0 }); mark2(k, [-0.1, 0.0], [0.1, 0.0], 0.012, 0.012); mark2(k, [-0.08, -0.05], [0.07, -0.05], 0.012, 0.012); mark2(k, [-0.05, -0.1], [0.05, -0.1], 0.02, 0.012); } if (n < 0) { k.paint({ c: 0xe0cf9d, m: M.paper, vary: 0 }); plate(k, Array.from({ length: 10 }, (_, j): V2 => [-0.08 + Math.cos(j * 0.628) * 0.06, 0.07 + Math.sin(j * 0.628) * 0.06]), 0.009); k.paint({ c: 0x7f9fa0, m: M.paper, vary: 0 }); for (let j = 0; j < 3; j++) mark2(k, [-0.18, -0.06 - j * 0.035], [0.18, -0.05 - j * 0.035], 0.012, 0.012); } k.pop(); });
    // One glove, left hand, brown.
    k.push().move(0.72, 0.36, 0.05).roll(0.2); k.paint({ ...Q.brown, vary: 0 }).soft(0.08, 0.09, 0.025, 0, -0.1, 0, 0.012); for (let i = 0; i < 4; i++) k.box(0.016, 0.06 + (i % 3) * 0.008, 0.018, -0.028 + i * 0.019, -0.165, 0); k.beam([0.036, -0.05, 0], [0.066, -0.1, 0], 0.017, 0.017); k.pop(); k.anchor('kitchen.notice', 0, 0.6, 0.05); });
  // Dominoes, since records began. One of these is not modest.
  k.at(K.x1 - T - 0.012, F + 1.12, 18.45, -PI / 2, k => { k.paint(P.timber).box(1.3, 1.24, 0.03, 0, 0, -0.0); k.paint({ ...Q.blackboard, vary: 0 }).box(1.2, 1.14, 0.006, 0, 0.05, 0.017); const c: Paint = { c: 0xd9d5c6, m: M.stone, vary: 0.04 }; k.paint(c); for (let i = 0; i < 4; i++) { const x = -0.45 + i * 0.3, count = [17, 9, 41, 3][i]; k.letters('GFMH'[i], 0.1, x, 1.03, 0.022, { weight: 0.014, hand: 0.05 }); for (let t = 0; t < count; t++) { const g = Math.floor(t / 5), n = t % 5, gx = x - 0.1 + (g % 2) * 0.115, gy = 0.9 - Math.floor(g / 2) * 0.17; if (n < 4) mark2(k, [gx + n * 0.02, gy - 0.06], [gx + n * 0.02 + 0.004, gy + 0.06], 0.007, 0.0215); else mark2(k, [gx - 0.015, gy - 0.05], [gx + 0.078, gy + 0.05], 0.007, 0.0225); } } mark2(k, [-0.56, 0.99], [0.56, 1.0], 0.007, 0.022); bleed(k, [Array.from({ length: 12 }, (_, i): V3 => [0.45 + Math.cos(i * 0.5236) * 0.13, 0.46 + Math.sin(i * 0.5236) * 0.1, 0.0205]), Array.from({ length: 12 }, (_, i): V3 => [0.45 + Math.cos(i * 0.5236) * 0.05, 0.46 + Math.sin(i * 0.5236) * 0.03, 0.0205])], [Q.blackboard.c, 0x59675f], { c: 0, m: M.stone }); k.paint(P.timber).box(1.3, 0.03, 0.07, 0, 0.0, 0.03); k.paint(P.white).box(0.05, 0.012, 0.012, 0.2, 0.03, 0.04); k.anchor('kitchen.tally', 0, 0.6, 0.04); });
  // What there is.
  k.at(PART + 0.012, HATCH.y1 + 0.34, 15.45, PI / 2, k => { k.push().move(0, -1.35, 0); k.paint(P.timber).box(0.86, 1.1, 0.03); k.paint({ ...Q.blackboard, vary: 0 }).box(0.77, 1.0, 0.006, 0, 0.05, 0.017); k.paint({ c: 0xe0d9c0, m: M.stone, vary: 0 }).letters('SOUP', 0.13, 0, 0.8, 0.0215, { weight: 0.02, hand: 0.05 }).letters('PIE', 0.13, 0, 0.58, 0.0215, { weight: 0.02, hand: 0.05 }).letters('MORE PIE', 0.1, 0, 0.36, 0.0215, { weight: 0.017, hand: 0.05 }); k.paint({ c: 0xc99a45, m: M.stone, vary: 0 }); mark2(k, [-0.26, 0.24], [0.28, 0.25], 0.012, 0.0215); k.pop(); });
  // Hands, by the look of it. Carried up the pier four times and down again five.
  k.at(-286 + 0.1, EAVE - 0.5, MID, PI / 2, k => { k.paint(P.pale); rod(k, [-2.35, 0.86, 0], [2.35, 0.86, 0], 0.02, 6); k.paint({ c: 0x31505a, m: M.cloth, vary: 0.01, wind: 0.05 }).sheet([-2.2, 0.03, 0.012], [2.2, 0.03, 0.012], [2.2, 0.85, 0.0], [-2.2, 0.85, 0.0]); k.paint({ c: 0xc9a254, m: M.cloth, vary: 0 }); for (const y of [0.09, 0.79]) mark2(k, [-2.12, y], [2.12, y], 0.025, 0.018); k.letters('BOAT AND YARD HANDS', 0.2, 0, 0.34, 0.018, { weight: 0.038, track: 0.34 }); for (const s of [-1, 1]) { k.push().move(s * 1.97, 0.42, 0.019); for (const r of [0.7, -0.7]) { k.push().roll(r); mark2(k, [0, -0.17], [0, 0.1], 0.028, 0); if (r > 0) plate(k, Array.from({ length: 9 }, (_, i): V2 => [Math.cos(i * 0.698) * 0.038, 0.14 + Math.sin(i * 0.698) * 0.055]), 0.001); else { mark2(k, [-0.028, 0.1], [-0.04, 0.18], 0.026, 0.001); mark2(k, [0.028, 0.1], [0.04, 0.18], 0.026, 0.001); } k.pop(); } k.pop(); } });
  // By the door. An umbrella that has been everybody's.
  k.at(-286.1, F, K.z0 + T, 0, k => { k.paint(Q.topOld).box(1.5, 0.1, 0.025, 0.05, 1.7, 0.012); k.paint(P.iron); for (let i = 0; i < 4; i++) rod(k, [-0.5 + i * 0.36, 1.75, 0.02], [-0.5 + i * 0.36, 1.78, 0.11], 0.007, 3); for (const [i, c] of [[0, P.tarp], [2, { ...Q.ochre, c: 0xa07a3a }]] as const) { k.push().move(-0.5 + i * 0.36, 1.74, 0.05); coat(k, c, 0.95); k.pop(); } k.push().move(-0.62, 0, 0.18); k.paint({ ...Q.galv }).lathe([[0.11, 0], [0.12, 0.42]], 9, 0, 0, 0, { caps: false }); k.push().roll(-0.12); k.paint({ c: 0x4b5d6e, m: M.cloth }).lathe([[0.008, 0.1], [0.045, 0.5], [0.03, 0.72], [0.01, 0.76]], 7); k.paint(P.timber); pipe(k, [[0, 0.74, 0], [0, 0.86, 0], [0.03, 0.9, 0], [0.06, 0.87, 0]], 0.011, 5); k.pop(); k.pop(); });
  // The fan's motor. The blades are somebody else's problem.
  k.paint(Q.galv).cyl(0.1, 0.16, FAN[0], FAN[1] + 0.05, FAN[2], 12, 0.075); rod(k, [FAN[0], FAN[1] + 0.2, FAN[2]], [FAN[0], roof(FAN[2]) - 0.04, FAN[2]], 0.014, 6); k.anchor('kitchen.fan', ...FAN); k.paint(P.rope); rod(k, [FAN[0] + 0.08, FAN[1] + 0.06, FAN[2]], [FAN[0] + 0.08, FAN[1] - 0.5, FAN[2]], 0.003, 3); k.paint(P.brass).ball(0.012, 0.018, 0.012, FAN[0] + 0.08, FAN[1] - 0.51, FAN[2], 5, 4);
}

/** Behind the hatch. Hers. */
function works(k: Kit, lit: number) {
  k.openSky(1); for (const [x, y, z, r, p, n] of [[-284.4, Y + 2.02, TABLE.a, 0.26, 1.7, 'kitchen'], [-280.0, Y + 2.02, TABLE.b - 0.2, 0.26, 1.7, 'kitchen'], [-281.25, Y + 2.1, 15.95, 0.3, 1.5, 'kitchen'], [-289.5, Y + 2.14, 19.4, 0.24, 1.9, 'range']] as const) pendant(k, x, y, z, roof(z) - 0.18, { r, lit: lit > 0, c: { c: n === 'range' ? 0x3f5f58 : 0x74504a, m: M.metal }, light: { r: 7, p: p * lit, name: n }, glow: 0.4, drop: 0.2 });
  const C = PART + 0.12, top = HATCH.y0 + 0.012;
  // Urn. Forty cups, or thirty and Gus.
  k.at(C, top, 17.02, PI / 2, k => { k.paint(Q.bright).lathe([[0.17, 0], [0.18, 0.03], [0.18, 0.44], [0.15, 0.49], [0.06, 0.52], [0.012, 0.525]], 14, 0, 0, 0, { caps: false }); k.paint(P.black).ball(0.022, 0.022, 0.022, 0, 0.54, 0, 7, 4); k.paint(P.brass); rod(k, [0, 0.09, 0.17], [0, 0.09, 0.25], 0.014, 6); k.box(0.02, 0.045, 0.02, 0, 0.055, 0.24).box(0.05, 0.012, 0.014, 0, 0.115, 0.215); for (const s of [-1, 1]) k.box(0.05, 0.02, 0.03, s * 0.2, 0.3, 0); k.paint({ c: 0x8a5a35, m: M.glass }).box(0.014, 0.26, 0.01, 0.08, 0.12, 0.168); k.paint(Q.galv).box(0.22, 0.02, 0.12, 0, 0, 0.23); k.anchor('kitchen.urn', 0, 0.11, 0.24); });
  k.anchor('kitchen.hatch', C + 0.1, top + 0.04, 18.85).mark('kitchen.counter', PART + 0.98, F, 18.5, -PI / 2).mark('kitchen.cook', PART - 0.72, F, 18.42, PI / 2);
  // Pies at the end nearest her. She counts them.
  for (const [z, w] of [[19.3, true], [19.66, false], [20.02, true]] as const) { k.push().move(C - 0.08, top, z).turn(hash(z) * 6); pie(k, w); k.pop(); } k.push().move(C + 0.02, top, 17.62); for (let i = 0; i < 7; i++) { k.push().move((hash(i) - 0.5) * 0.012, i * 0.016, 0); k.paint(i === 4 ? { ...P.sky, m: M.paint } : { ...P.white, m: M.paint, vary: 0.03 }).lathe([[0.065, 0], [0.118, 0.015]], 11, 0, 0, 0, { caps: false }); k.pop(); } dish(k.push().move(0, 0.112, 0)); k.pop().pop();
  k.push().move(C - 0.06, top, 18.42); k.paint(Q.galv).lathe([[0.17, 0], [0.18, 0.02], [0.18, 0.27], [0.19, 0.28]], 13, 0, 0, 0, { caps: false }).lathe([[0.183, 0.279], [0.172, 0.27], [0.17, 0.2]], 13, 0, 0, 0, { caps: false }); disc(k.paint({ c: 0xa2643a, m: M.paint }), 0.172, 0, 0.205, 0, 13); for (const s of [-1, 1]) k.paint(Q.galv).box(0.02, 0.02, 0.1, 0, 0.21, s * 0.2); k.paint(P.pale); rod(k, [0.06, 0.12, 0.02], [-0.13, 0.46, 0.08], 0.011, 5); k.anchor('kitchen.pot', -0.02, 0.27, 0.02); k.pop();
  k.push().move(C + 0.06, top, 17.98); tin(k, 0.055, 0.12, P.alloy, true); k.paint(P.steel); for (let i = 0; i < 6; i++) rod(k, [0, 0.05, 0], [Math.cos(i * 1.05) * 0.05, 0.19, Math.sin(i * 1.05) * 0.05], 0.005, 3); k.pop();
  // Cups on hooks, one each. The gap is not discussed.
  k.at(PART + 0.012, 0, (HATCH.z0 + HATCH.z1) / 2, PI / 2, k => { const y = HATCH.y1 - 0.06; for (let i = 0; i < 11; i++) { if (i === 7) continue; k.push().move(-1.6 + i * 0.32, y - 0.13 - 0.02 * hash(i), -0.22).roll(1.25 + hash(i, 3) * 0.3); k.paint([P.cream, P.teal, P.mustard, P.white, P.rose, P.sky, P.sage][Math.floor(hash(i, 8) * 7)]).lathe([[0.034, 0], [0.041, 0.085]], 7, 0, 0, 0, { caps: false }).lathe([[0.039, 0.085], [0.033, 0.01], [0.001, 0.009]], 7, 0, 0, 0, { caps: false }); k.box(0.026, 0.045, 0.012, 0.052, 0.022, 0); k.pop(); } k.paint(P.brass); for (let i = 0; i < 11; i++) rod(k, [-1.6 + i * 0.32, y + 0.01, -0.22], [-1.6 + i * 0.32, y - 0.07, -0.215], 0.004, 3); });
  // The range. Black, blue at the edges, never entirely out.
  k.at(K.x0 + T + 0.42, F, 20.85, PI / 2, k => { const iron: Paint = { c: 0x2f3234, m: M.metal, vary: 0.04 }; k.paint(iron).box(1.9, 0.82, 0.74, 0, 0.06, 0); k.paint({ ...iron, c: 0x3a3d3f }).box(1.98, 0.05, 0.82, 0, 0.88, 0); for (const [x, w] of [[-0.62, 0.52], [0, 0.56], [0.64, 0.5]] as const) { k.paint({ ...iron, c: 0x272a2c }).box(w, 0.44, 0.02, x, 0.3, 0.375); k.paint(P.brass).box(w * 0.6, 0.018, 0.025, x, 0.66, 0.39); } k.paint({ c: 0xff7a2a, m: M.lamp, glow: 0.75 }); for (let i = 0; i < 4; i++) k.box(0.05, 0.05, 0.004, -0.72 + i * 0.07, 0.15, 0.372); k.paint(P.brass); rod(k, [-0.95, 0.86, 0.47], [0.95, 0.86, 0.47], 0.012, 5); for (const x of [-0.95, 0.95]) rod(k, [x, 0.86, 0.38], [x, 0.86, 0.47], 0.01, 4); k.paint({ c: 0xc9bfa2, m: M.cloth }).sheet([0.25, 0.46, 0.485], [0.56, 0.48, 0.485], [0.56, 0.87, 0.475], [0.25, 0.87, 0.475]);
    k.push().move(-0.55, 0.93, -0.02); k.paint(Q.galv).lathe([[0.2, 0], [0.2, 0.3], [0.21, 0.31]], 13, 0, 0, 0, { caps: false }); k.paint({ ...Q.galv, c: 0x858e8c }).lathe([[0.212, 0.31], [0.08, 0.345], [0.002, 0.35]], 13, 0, 0, 0, { caps: false }); k.box(0.07, 0.02, 0.02, 0, 0.35, 0); for (const s of [-1, 1]) k.box(0.05, 0.02, 0.09, s * 0.225, 0.22, 0); k.pop(); k.push().move(0.1, 0.93, 0.08).turn(-0.6); k.paint(P.iron).lathe([[0.13, 0], [0.16, 0.045]], 12, 0, 0, 0, { caps: false }); disc(k, 0.132, 0, 0.006, 0, 12); k.paint(P.timber).box(0.28, 0.02, 0.03, 0.29, 0.035, 0); k.pop(); k.push().move(0.62, 0.93, -0.05); k.paint({ c: 0x4b6a76, m: M.metal }).lathe([[0.12, 0], [0.14, 0.14], [0.12, 0.17], [0.02, 0.19]], 11, 0, 0, 0, { caps: false }); k.box(0.05, 0.03, 0.02, 0, 0.19, 0); k.pop();
    k.paint({ c: 0x6b746f, m: M.metal, vary: 0.02 }).skin([[[-1.0, 1.78, 0.42], [1.0, 1.78, 0.42], [1.0, 1.78, -0.4], [-1.0, 1.78, -0.4]], [[-1.0, 1.9, 0.42], [1.0, 1.9, 0.42], [1.0, 1.9, -0.4], [-1.0, 1.9, -0.4]], [[-0.3, 2.4, -0.1], [0.3, 2.4, -0.1], [0.3, 2.4, -0.4], [-0.3, 2.4, -0.4]]] as V3[][], { flat: true }); k.solid(2.0, 0.9, 0, 0, 0, 1.2); k.mark('kitchen.range', 0.1, 0, 0.95, PI); });
  // Sink, window, rack. The view is of a gas bottle and it is still a view.
  k.at(K.x0 + T + 0.3, F, 18.3, PI / 2, k => { k.paint(Q.boardDark).box(2.6, 0.8, 0.5, 0, 0, 0, { top: true }); k.paint({ ...P.white, m: M.paint }).box(2.66, 0.05, 0.58, 0, 0.8, 0); k.paint({ c: 0x9aa09a, m: M.paint, vary: 0 }); for (const x of [-0.55, 0.12]) k.quad([x - 0.28, 0.852, 0.2], [x + 0.28, 0.852, 0.2], [x + 0.28, 0.852, -0.18], [x - 0.28, 0.852, -0.18]); k.paint(P.brass); pipe(k, [[-0.22, 0.85, -0.24], [-0.22, 1.12, -0.24], [-0.22, 1.14, -0.12], [-0.22, 1.06, -0.06]], 0.013, 5); k.paint(P.pale); for (let i = 0; i < 5; i++) { k.push().move(0.66 + i * 0.1, 0.86, 0.0).turn(PI / 2).pitch(-0.14); k.paint(i % 3 === 1 ? { ...P.sky, m: M.paint } : { ...P.white, m: M.paint }).push().move(0, 0.115, 0).pitch(PI / 2).lathe([[0.115, 0], [0.07, 0.012]], 9, 0, 0, 0, { caps: true }).pop(); k.pop(); } k.solid(2.7, 0.62, 0, 0, 0, 1);
    // A pie bird on the sill. It has opinions and steam comes out of them.
    k.push().move(-0.95, 1.04, -0.3).turn(0.5); k.paint({ c: 0x25262b, m: M.paint, vary: 0 }).lathe([[0.035, 0], [0.03, 0.03], [0.036, 0.055], [0.02, 0.085], [0.02, 0.1], [0.008, 0.112]], 9); k.paint({ c: 0xd9a03a, m: M.paint }).beam([0.012, 0.098, 0], [0.042, 0.112, 0], 0.014, 0.012); k.anchor('kitchen.piebird', 0, 0.08, 0); k.pop(); k.mark('kitchen.sink', -0.3, 0, 0.72, PI); });
  // Her table. Flour, a pin, and the radio turned so that only she can hear the football.
  k.at(-289.55, F, 18.1, PI / 2, k => { k.paint({ ...Q.top, c: 0xbf9f72 }).box(1.9, 0.055, 0.72, 0, 0.8, 0); k.paint(P.sage); for (const x of [-0.86, 0.86]) for (const z of [-0.28, 0.28]) k.box(0.07, 0.8, 0.07, x, 0, z, { top: true, bottom: true }); k.box(1.7, 0.03, 0.56, 0, 0.24, 0); k.solid(1.9, 0.72, 0, 0, 0, 0.9); dip(k.paint({ c: 0xefe8d6, m: M.paint })).fan(Array.from({ length: 11 }, (_, i): V3 => { const a = -i * 0.5712, r = 0.24 + hash(i) * 0.09; return [-0.2 + Math.cos(a) * r * 1.3, 0.8575, 0.02 + Math.sin(a) * r]; })); k.paint({ c: 0xe4cf9e, m: M.paint }).lathe([[0.15, 0], [0.13, 0.012]], 13, -0.2, 0.858, 0.02); k.paint(P.pale).push().move(0.05, 0.89, 0.18).turn(0.5).roll(PI / 2).cyl(0.032, 0.32, 0, -0.16, 0, 9).pop(); k.paint({ c: 0xd8c9a0, m: M.stone }).lathe([[0.08, 0], [0.17, 0.12], [0.16, 0.12], [0.07, 0.03]], 12, 0.5, 0.857, -0.05, { caps: false }); k.push().move(-0.72, 0.857, -0.1).turn(PI - 0.4); k.paint({ c: 0x6a5644, m: M.wood }).soft(0.3, 0.19, 0.12, 0, 0, 0, 0.03); k.paint(P.cream).box(0.13, 0.12, 0.004, -0.06, 0.035, 0.061); k.paint(P.brass).cyl(0.001, 0.001); k.push().move(0.09, 0.07, 0.06).pitch(PI / 2).cyl(0.022, 0.014, 0, 0, 0, 8).pop(); k.pop(); k.push().move(0.35, 0.27, 0); for (let i = 0; i < 2; i++) { k.push().move(-0.75 + i * 0.4, 0, 0); tin(k, 0.14, 0.3, [P.alloy, P.mustard][i]); k.pop(); } k.paint({ c: 0xb5a27c, m: M.cloth }).soft(0.4, 0.34, 0.34, 0.2, 0, 0, 0.1); k.pop(); });
  // Pans, by size, over the table. They ring a little when the freight goes by.
  k.paint(P.iron); rod(k, [-289.55, Y + 2.42, 16.9], [-289.55, Y + 2.42, 18.75], 0.014, 5); for (const z of [17.0, 18.65]) rod(k, [-289.55, Y + 2.42, z], [-289.55, roof(z) - 0.05, z], 0.006, 3); for (let i = 0; i < 5; i++) { const r = 0.17 - i * 0.022, z = 17.1 + i * 0.36; k.at(-289.55, Y + 2.42, z, PI / 2, k => { k.paint(i % 2 ? Q.copper : P.iron); rod(k, [0, 0, 0], [0, -0.24, 0], 0.01, 4); k.push().move(0, -0.24 - r, -0.03).pitch(PI / 2).lathe([[r * 0.86, 0], [r, 0.06]], 11, 0, 0, 0, { caps: false }); disc(k, r * 0.86, 0, 0.006, 0, 11); k.push().roll(PI); disc(k, r * 0.86, 0, 0.0, 0, 11); k.pop().pop(); }); }
  // Larder shelf on the north wall, and a cold cupboard that hums in B flat.
  k.at(-290.0, F + 1.0, K.z0 + T + 0.15, 0, k => { for (let r = 0; r < 2; r++) { k.paint(Q.boardDark).box(2.9, 0.03, 0.26, -0.1, -0.32 + r * 1.5, 0); for (let i = 0; i < 8; i++) { if (hash(i, r, 3) < 0.15) continue; const c = [P.mustard, Q.wine, P.cream, P.teal, P.sage, P.alloy][Math.floor(hash(i, r) * 6)], h = 0.14 + hash(r, i) * 0.12; k.paint({ ...c, m: M.paint, vary: 0.06 }).cyl(0.055 + hash(i, r, 7) * 0.03, h, -1.4 + i * 0.36, -0.29 + r * 1.5, (hash(i, 9, r) - 0.5) * 0.06, 7); } } });
  k.at(K.x0 + T + 0.36, F, 24.3, PI / 2, k => { k.paint({ c: 0xd6d2c0, m: M.paint, vary: 0.02 }).soft(0.78, 1.42, 0.62, 0, 0.06, 0, 0.09); k.paint({ c: 0xa9a798, m: M.paint }).box(0.7, 0.006, 0.004, 0, 1.08, 0.311); k.paint(P.brass).box(0.02, 0.18, 0.03, 0.29, 0.82, 0.32).box(0.02, 0.1, 0.03, 0.29, 1.16, 0.32); k.push().move(-0.08, 0.95, 0.312).roll(-0.08); k.paint(P.paper).box(0.15, 0.2, 0.002, 0, -0.1, 0); k.paint({ c: 0x3f6f7a, m: M.paper, vary: 0 }); mark2(k, [-0.05, 0.02], [0.05, 0.03], 0.01, 0.002); mark2(k, [-0.03, -0.04], [0.04, -0.04], 0.03, 0.002); k.pop(); k.solid(0.8, 0.66, 0, 0, 0, 1.5); }); k.at(-288.05, F, 24.2, PI, k => { for (const [x, h, c] of [[-0.2, 0.5, 0xc2b590], [0.24, 0.44, 0xb3a37a]] as const) k.paint({ c, m: M.cloth, vary: 0.03 }).soft(0.42, h, 0.36, x, 0, 0, 0.11); k.paint({ c: 0x8d5a3a, m: M.cloth }).letters('FLOUR', 0.07, -0.2, 0.26, 0.186, { weight: 0.012 }); k.solid(0.9, 0.4, 0, 0, 0, 0.6); });
  // Onions, and a hook with nothing on it because she is wearing it.
  k.paint(P.rope); rod(k, [-291.55, Y + 2.3, 22.6], [-291.55, Y + 1.5, 22.6], 0.01, 4); k.paint({ c: 0xa88a58, m: M.paint, vary: 0.12 }); for (let i = 0; i < 9; i++) k.ball(0.042, 0.038, 0.042, -291.55 + Math.cos(i * 2.4) * 0.05, Y + 1.5 + i * 0.085, 22.6 + Math.sin(i * 2.4) * 0.05, 6, 4);
}

/** Four blades, one of which has had a disagreement. Turns about Y at `kitchen.fan`. */
export function kitchenFan(): Mesh {
  const k = new Kit(77); k.openSky(0.35); k.paint(P.brass).lathe([[0.02, -0.07], [0.07, -0.05], [0.09, 0], [0.09, 0.04]], 11);
  for (let i = 0; i < 4; i++) { k.push().turn(i * PI / 2); k.paint(P.iron).box(0.2, 0.012, 0.05, 0.17, 0, 0); k.push().move(0.22, 0.004, 0).pitch(0.2); const c: Paint = { c: i === 1 ? 0x86694a : 0x7a5a40, m: M.wood, vary: 0.03 }; k.paint(c); if (i !== 1) k.box(0.62, 0.012, 0.15, 0.33, 0, 0); else { k.box(0.24, 0.012, 0.15, 0.14, 0, 0); k.push().move(0.26, 0.006, 0).roll(-0.62); k.box(0.37, 0.012, 0.15, 0.185, -0.006, 0); k.paint({ c: 0xd9d6ca, m: M.cloth }).box(0.05, 0.018, 0.156, 0.02, -0.009, 0); k.pop(); } k.pop().pop(); }
  return k.build();
}
