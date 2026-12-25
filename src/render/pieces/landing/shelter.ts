// The bus shelter is the deckhouse of the ferry before last. She was called the
// Sooner. The east end has sunk and somebody has found a use for an oar.
import { Kit, type Mesh, type V2, type V3 } from '../../kit.ts';
import { keptAt, living } from '../kept.ts';
import { P } from '../palette.ts';
import { bars, bicycle, books, finish, frame, HALF, type Hole, porthole, stroke, tint, trim, upright } from './bits.ts';
import { SITE } from './plan.ts';

const UP = SITE.up, LEAN = 0.056, W = 3.62, D = 1.0, WAIST = 0.94, HEAD = 2.34;
export const SHELTER = { x: 233.32, z: 4.3, w: W, d: D * 2 };
const RED = tint(P.oxblood, 0x5c413b, { vary: 0.1 }), PALE = tint(P.cream, 0xd9c8a4, { vary: 0.06 }), LINING = tint(P.cream, 0xc6b48f, { vary: 0.05 });

export function shelter(opt?: Readonly<Record<string, unknown>>): Mesh {
  const k = new Kit(1887), told = keptAt(opt, 'shelter'), fresh = told?.a?.some(a => a[0] === 'shelter');
  k.ground(UP, 0.5, 0.6);
  // The old one went down by the stern. What the county put up instead stands straight.
  k.push().move(SHELTER.x, UP, SHELTER.z).roll(fresh ? 0 : -LEAN); living(k, told && { ...told, d: undefined, ...(fresh && !told.c ? { c: 'river', f: told.a![0][1] } : {}) }, RED.c, house); k.pop();
  k.noGround(); base(k); seat(k); belongings(k);
  k.zone('shelter', W, 2.4, D * 2, SHELTER.x - W / 2, UP, SHELTER.z, 0.42, 'wood');
  k.at(SHELTER.x - W / 2, UP, SHELTER.z, 0, k => { k.solid(W, 0.14, 0, -D, 0, 2.3).solid(0.14, D * 2, -W / 2, 0, 0, 2.3).solid(0.14, D * 2, W / 2, 0, 0, 2.3).solid(0.72, 0.12, -W / 2 + 0.36, D, 0, 2.3).solid(2.9, 0.42, -0.05, -0.68, 0, 0.45); });
  const z = SHELTER.z - 0.63; k.mark('shelter.sit0', 230.42, UP, z, 0.2, 'sit', 0.45).mark('shelter.sit1', 231.38, UP, z, -0.06, 'sit', 0.45).mark('shelter.sit2', 232.34, UP, z, -0.24, 'sit', 0.45).mark('shelter.stand', 232.78, UP, SHELTER.z + 0.72, -0.25, 'lean').mark('shelter.reader', 232.55, UP, SHELTER.z - 0.02, HALF).mark('shelter.c', 231.75, UP, 6.75, 0.05);
  return finish(k, [UP]);
}

/** Everything that went out of true together. Origin at the sunken end, x running back toward the river. */
function house(k: Kit) {
  const holesBack: Hole[] = [{ x: 0.16, y: 1.02, w: 0.92, h: 0.86 }, { x: 2.54, y: 1.02, w: 0.92, h: 0.86 }], side: Hole[] = [{ x: 0.2, y: 1.02, w: 1.18, h: 0.86 }], port: Hole[] = [{ x: 1.28, y: 1.42, w: 0.3, h: 0.3 }];
  // Back, outside then in. The left-hand window as you sit has lost a pane.
  const wall = (ax: number, az: number, bx: number, bz: number, holes: Hole[], inside: boolean) => frame(k, ax, az, bx, bz, 0, (k, L) => {
    k.openSky(inside ? 0.42 : 1); upright(k, inside ? tint(RED, 0x543a35) : RED, L, 0.1, WAIST, [], { board: 0.125, odd: tint(RED, inside ? 0x4e3630 : 0x674a42), odds: 0.2 }); upright(k, inside ? { ...LINING, glow: 0.05 } : PALE, L, WAIST, HEAD, holes, { board: 0.125, odd: tint(PALE, inside ? 0xb7a27c : 0xc9b68f), odds: 0.14 });
    k.paint(inside ? tint(P.timber, 0x6e4a30) : P.cream).box(L, 0.05, 0.05, L / 2, WAIST - 0.02, 0.02); k.paint(RED).box(L, 0.1, 0.03, L / 2, 0.0, 0.012); k.openSky(1);
  });
  const b = 0.035; wall(0, -D - b, -W, -D - b, holesBack.map(h => ({ ...h, x: W - h.x - h.w })), false); wall(-W, -D + b, 0, -D + b, holesBack, true);
  wall(-W - b, -D, -W - b, D, side, false); wall(-W + b, D, -W + b, -D, side.map(h => ({ ...h, x: D * 2 - h.x - h.w })), true);
  wall(b, D, b, -D, port, false); wall(-b, -D, -b, D, port.map(h => ({ ...h, x: D * 2 - h.x - h.w })), true);
  // A short return at the windward corner. The time is painted where you can read it from the driver's seat.
  wall(-W, D + b, -W + 0.72, D + b, [], false); wall(-W + 0.72, D - b, -W, D - b, [], true); k.paint(P.cream).box(0.05, HEAD, 0.1, -W + 0.72, 0, D);
  k.push().move(-W + 0.36, 0, D + b + 0.004); k.paint(tint(PALE, 0xe2d6b8, { vary: 0 })).quad([-0.29, 1.2, 0], [0.27, 1.19, 0], [0.28, 1.47, 0], [-0.28, 1.485, 0]); k.paint(tint(P.riverDark, 0x24453f)).letters('STATION', 0.095, 0, 1.6, 0.002, { weight: 0.017, track: 0.3 }).letters('6.20', 0.2, 0, 1.235, 0.002, { weight: 0.034 }).pop();
  // Frame, and the glazing bars that are left.
  k.paint(P.cream); for (const [x, z] of [[-W, -D], [0, -D], [-W, D], [0, D]]) k.box(0.115, HEAD, 0.115, x, 0, z, { bottom: true });
  frame(k, 0, -D - b, -W, -D - b, 0, (k, L) => { for (const [i, h] of holesBack.entries()) { const o = { ...h, x: L - h.x - h.w }; bars(k, P.cream, o, 2, 2, -0.035, 0.04); trim(k, P.cream, o, { w: 0.07, d: 0.02, sill: 0.05, head: 0.02 }); if (i === 0) { k.paint(tint(P.tarp, 0x8f8a74, { m: P.steel.m })).box(0.43, 0.4, 0.008, o.x + 0.24, o.y + 0.02, -0.02); k.paint(P.rust).letters('OIL', 0.13, o.x + 0.25, o.y + 0.14, -0.015, { weight: 0.03 }); } } });
  frame(k, -W - b, -D, -W - b, D, 0, k => { bars(k, P.cream, side[0], 3, 1, -0.035, 0.04); trim(k, P.cream, side[0], { w: 0.07, d: 0.02, sill: 0.05, head: 0.02 }); });
  frame(k, b, D, b, -D, 0, k => porthole(k, port[0].x + 0.15, port[0].y + 0.15, 0.002, 0.15)); frame(k, -b, -D, -b, D, 0, (k, L) => porthole(k, L - port[0].x - 0.15, port[0].y + 0.15, 0.002, 0.15));
  // Cambered roof: painted canvas over boards, a tin patch where the funnel was.
  const camber = (z: number) => HEAD - 0.045 + 0.17 * (1 - ((z - 0.08) / 1.3) ** 2), zs = [-1.2, -0.85, -0.45, 0, 0.45, 0.9, 1.36], ring = (x: number, dy: number): V3[] => zs.map(z => [x, camber(z) + dy, z]), x0 = -W - 0.24, x1 = 0.24;
  const canvas = tint(P.canvas, 0x7d8577); k.openSky(1); for (const [a, c, p] of [[x0, -2.3, canvas], [-2.3, -0.9, tint(canvas, 0x868d7c)], [-0.9, x1, tint(canvas, 0x727a6e)]] as const) k.paint(p).skin([ring(a, 0.055), ring(c, 0.055)].map(r => [...r].reverse()), { closed: false });
  k.openSky(0.4).paint(LINING).skin([ring(x0 + 0.03, 0), ring(x1 - 0.03, 0)], { closed: false }); k.openSky(1);
  k.paint(P.white); for (const x of [x0, x1]) for (let i = 0; i + 1 < zs.length; i++) k.beam([x, camber(zs[i]) + 0.012, zs[i]], [x, camber(zs[i + 1]) + 0.012, zs[i + 1]], 0.035, 0.1); for (const z of [zs[0], zs[6]]) k.box(x1 - x0, 0.1, 0.035, (x0 + x1) / 2, camber(z) - 0.035, z);
  k.paint(P.cream); for (const x of [-2.7, -1.8, -0.9]) for (let i = 1; i + 2 < zs.length; i++) k.beam([x, camber(zs[i]) - 0.03, zs[i]], [x, camber(zs[i + 1]) - 0.03, zs[i + 1]], 0.045, 0.06);
  const top = camber(-0.1) + 0.056; k.paint(tint(P.steel, 0x7a7168)).lathe([[0.34, -0.01], [0.33, 0.012], [0.001, 0.02]], 16, -1.35, top, -0.1, { caps: false }); k.paint(P.rust); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.cyl(0.012, 0.01, -1.35 + Math.cos(a) * 0.3, top + 0.006, -0.1 + Math.sin(a) * 0.3, 5); }
  // A cowl nobody took off, still turned toward the wind it last knew.
  k.at(-2.95, camber(0.3) + 0.05, 0.3, 0.9, k => { k.paint(P.cream).lathe([[0.1, 0], [0.085, 0.03], [0.08, 0.2]], 11, 0, 0, 0, { caps: false }).skin([[0, 0.2, 0.08, 0], [0.03, 0.3, 0.085, 0.4], [0.1, 0.37, 0.1, 0.9], [0.19, 0.38, 0.14, 1.4]].map(([x, y, r, a]): V3[] => Array.from({ length: 11 }, (_, i): V3 => { const t = -i / 11 * 6.283, u = Math.cos(t) * r; return [x + u * Math.cos(a), y - u * Math.sin(a), Math.sin(t) * r]; }))); k.paint(P.oxblood).skin([[0.188, 0.38, 0.13, 1.4], [0.09, 0.36, 0.06, 0.9]].map(([x, y, r, a]): V3[] => Array.from({ length: 11 }, (_, i): V3 => { const t = i / 11 * 6.283, u = Math.cos(t) * r; return [x + u * Math.cos(a), y - u * Math.sin(a), Math.sin(t) * r]; })), {}); });
  // Her nameboard, over the way in.
  k.push().move(-1.35, 2.03, D + 0.075); k.paint(tint(P.riverDark, 0x203c3b)); const nb: V2[] = [[-1.22, 0.02], [1.22, 0.02], [1.32, 0.13], [1.22, 0.24], [-1.22, 0.24], [-1.32, 0.13]]; k.skin([nb.map(([x, y]): V3 => [x, y, -0.03]), nb.map(([x, y]): V3 => [x, y, 0.012])], { caps: true, flat: true }); k.paint({ ...P.brass, vary: 0.04 }).letters('SOONER', 0.155, 0, 0.052, 0.015, { weight: 0.03, track: 0.9 }); for (const s of [-1, 1]) stroke(k, [[s * 1.13, 0.09], [s * 1.2, 0.13], [s * 1.13, 0.17]], 0.014, 0.015); k.pop();
  // Inside: route map, a shelf that is never empty, a bulkhead lamp.
  k.openSky(0.42); k.push().move(-W / 2, 1.43, -D + b + 0.012); routes(k); k.pop();
  shelf(k);
  k.push().move(-1.35, camber(0.1) - 0.02, 0.1); k.paint(P.brass).lathe([[0.075, -0.03], [0.09, 0]], 12, 0, 0, 0, { caps: false }); k.paint(P.lamp).lathe([[0.02, -0.13], [0.055, -0.1], [0.066, -0.03]], 10, 0, 0, 0, { caps: true }); k.paint(P.brass); for (const a of [0, HALF]) k.push().turn(a).tube([[-0.076, -0.02, 0], [-0.066, -0.1, 0], [0, -0.145, 0], [0.066, -0.1, 0], [0.076, -0.02, 0]], 0.005, 4, false).pop(); k.light(0, -0.2, 0, { r: 6, p: 0.8, name: 'shelter.lamp' }).pop(); k.openSky(1);
}
/** Painted by hand on a cupboard door. North is wherever it fitted. */
function routes(k: Kit) {
  const w = 0.98, h = 0.84, z = 0.021; k.paint(P.timber).box(w + 0.08, 0.045, 0.03, 0, h / 2, 0.005).box(w + 0.08, 0.045, 0.03, 0, -h / 2 - 0.045, 0.005).box(0.04, h, 0.03, -w / 2 - 0.02, -h / 2, 0.005).box(0.04, h, 0.03, w / 2 + 0.02, -h / 2, 0.005);
  k.paint(tint(P.cream, 0xdccfa9, { vary: 0 })).quad([-w / 2, -h / 2, 0.014], [w / 2, -h / 2, 0.014], [w / 2, h / 2, 0.014], [-w / 2, h / 2, 0.014]);
  k.paint({ c: 0x6f938c, vary: 0.02 }); const river: V2[] = [[-0.4, 0.42], [-0.36, 0.2], [-0.4, 0], [-0.33, -0.2], [-0.37, -0.42]]; for (let i = 0; i + 1 < river.length; i++) k.quad([river[i + 1][0] - 0.075, river[i + 1][1], 0.016], [river[i + 1][0] + 0.055, river[i + 1][1], 0.016], [river[i][0] + 0.055, river[i][1], 0.016], [river[i][0] - 0.075, river[i][1], 0.016]);
  k.paint({ c: 0x9b8f74, vary: 0 }); stroke(k, [[-0.3, 0.1], [-0.1, 0.1], [-0.1, 0.36], [0.2, 0.36]], 0.007, 0.018); stroke(k, [[-0.1, 0.1], [-0.1, -0.3], [0.12, -0.36]], 0.007, 0.018); stroke(k, [[0.08, 0.2], [0.3, 0.02], [0.4, 0.1]], 0.007, 0.018);
  k.paint({ c: 0x2f6a64, vary: 0 }); const line: V2[] = [[-0.29, 0.02], [-0.16, 0.02], [-0.04, 0.12], [0.12, 0.12], [0.2, -0.02], [0.2, -0.2], [0.38, -0.3]]; stroke(k, line, 0.021, z);
  const stop = (x: number, y: number, t: string, side: 'left' | 'right', dy = -0.012) => { k.paint(P.black).push().move(x, y, z + 0.002).pitch(HALF).lathe([[0.018, 0], [0.001, 0.0004]], 9, 0, 0, 0, { caps: false }).paint(P.cream).lathe([[0.01, 0.001], [0.001, 0.0014]], 8, 0, 0, 0, { caps: false }).pop(); k.paint({ c: 0x2b3a38, vary: 0 }).letters(t, 0.03, x + (side === 'left' ? 0.03 : -0.03), y + dy, z + 0.001, { align: side, weight: 0.0058, hand: 0.08 }); };
  stop(-0.29, 0.02, 'HERE', 'left', -0.055); stop(-0.04, 0.12, 'FRONT ST', 'right', 0.02); stop(0.12, 0.12, 'THE RISE', 'left', 0.02); stop(0.2, -0.1, 'DELL’S', 'left'); stop(0.38, -0.3, 'STATION', 'right', -0.05); k.paint({ c: 0x4d6a63, vary: 0 }).letters('BELLWETHER', 0.045, 0.16, 0.29, z, { weight: 0.009, track: 0.4 });
  // A ferry somebody could not resist, and the heron.
  k.paint(P.oxblood); stroke(k, [[-0.42, 0.075], [-0.36, 0.075]], 0.016, z); k.paint(P.white); stroke(k, [[-0.41, 0.091], [-0.37, 0.091]], 0.013, z); k.anchor('shelter.map', 0, 0, 0.03);
}
function shelf(k: Kit) {
  // Against the sunken end, so the books all lean the way the building does.
  k.push().move(-0.045, 0, -0.93).turn(-HALF); k.paint(tint(P.timber, 0x7b5638)); for (const [y, l] of [[1.16, 1.02], [1.8, 0.84]]) { k.box(l, 0.022, 0.17, l / 2 + 0.02, y, 0.085); for (const x of [0.12, l - 0.1]) k.beam([x, y - 0.13, 0.01], [x, y - 0.004, 0.13], 0.018); }
  const a = books(k, 0.05, 1.182, 0.08, 13, { h: 0.175, d: 0.115 }); books(k, a + 0.004, 1.182, 0.078, 9, { h: 0.17, d: 0.11, lean: true }); k.push().move(0.86, 1.182, 0.09); for (let i = 0; i < 4; i++) k.paint([0x3d6a6a, 0xb06a5c, 0xcbbd9c, 0x6d5a72][i]).turn(0.13 * (i % 2 ? 1 : -1)).box(0.18 - i * 0.008, 0.021, 0.115, 0, i * 0.022, 0); k.pop();
  books(k, 0.3, 1.822, 0.08, 8, { h: 0.17, d: 0.11, lean: true }); k.paint({ c: 0x8fa79a, m: P.glass.m }).lathe([[0.04, 0], [0.043, 0.01], [0.043, 0.09], [0.032, 0.105], [0.034, 0.12]], 10, 0.14, 1.822, 0.08, { caps: false }); k.paint(P.leaf); for (let i = 0; i < 5; i++) k.beam([0.14, 1.85, 0.08], [0.1 + i * 0.022, 2.02 + (i % 3) * 0.03, 0.05 + (i % 2) * 0.05], 0.004); k.paint(tint(P.cream, 0xe6d9a8)); for (let i = 0; i < 5; i++) k.ball(0.014, 0.01, 0.014, 0.1 + i * 0.022, 2.02 + (i % 3) * 0.03, 0.05 + (i % 2) * 0.05, 5, 3);
  k.anchor('shelter.books', 0.4, 1.28, 0.14).pop();
}
function base(k: Kit) {
  // Packing under the high end: slate, brick, one hymn book.
  const lift = (x: number) => (SHELTER.x - x) * Math.sin(LEAN); for (const [x, z] of [[229.74, 3.32], [229.74, 5.28], [231.5, 3.32], [230.38, 5.3]]) { let y = UP; const goal = UP + lift(x) - 0.004; let i = 0; while (y < goal - 0.004) { const h = Math.min(goal - y, i === 1 && x < 229.8 ? 0.055 : 0.024 + k.rand() * 0.022); k.paint(i === 1 && x < 229.8 ? P.brick : k.rand() > 0.6 ? P.stone : P.slate).push().move(x + (k.rand() - 0.5) * 0.03, y, z).turn((k.rand() - 0.5) * 0.3).box(0.24 + k.rand() * 0.06, h, 0.2).pop(); y += h; i++; } }
  // The oar. Its owner has put up a notice.
  const foot: V3 = [234.62, UP, 4.86], head: V3 = [SHELTER.x + 0.2, UP + 2.2, 4.7], at = (t: number): V3 => [foot[0] + (head[0] - foot[0]) * t, foot[1] + (head[1] - foot[1]) * t, foot[2] + (head[2] - foot[2]) * t];
  k.paint(tint(P.pale, 0xb08a55)).tube([at(0), at(0.72)], 0.024, 8); k.paint(tint(P.rope, 0x4a3b2a)).tube([at(0.18), at(0.26)], 0.029, 8); k.paint(P.white); const b0 = at(0.7), b1 = at(0.78), b2 = at(1.0), n: V3 = [0.88, 0.47, 0]; for (const s of [-1, 1]) { const o = (p: V3, w: number): V3[] => [[p[0] + n[0] * 0.012 * s, p[1] + n[1] * 0.012 * s, p[2] - w], [p[0] + n[0] * 0.012 * s, p[1] + n[1] * 0.012 * s, p[2] + w]]; const [a, c] = [o(b0, 0.022), o(b1, 0.075)], e = o(b2, 0.088); if (s > 0) k.quad(a[1], a[0], c[0], c[1]).quad(c[1], c[0], e[0], e[1]); else k.quad(a[0], a[1], c[1], c[0]).quad(c[0], c[1], e[1], e[0]); } k.paint(P.oxblood).box(0.03, 0.1, 0.18, b2[0] - 0.03, b2[1] - 0.09, b2[2]);
  k.paint(P.stone).push().move(234.72, UP, 4.87).turn(0.3).box(0.2, 0.1, 0.24).pop(); k.solid(0.9, 0.25, 234.2, 4.8, UP, 1.6);
}
function seat(k: Kit) {
  // Levelled by somebody who had to sit on it. A deck seat, still on its castings.
  const x0 = 230.0, x1 = 232.85, z = SHELTER.z - 0.68, y = UP + 0.45; k.openSky(0.42).ground(UP, 0.5, 0.55);
  for (const [i, dz] of [-0.16, -0.055, 0.05, 0.155].entries()) k.paint(i === 2 ? tint(P.deck, 0xa08058) : tint(P.deck, 0x8c6a48, { vary: 0.1 })).box(x1 - x0, 0.026, 0.092, (x0 + x1) / 2, y - 0.026, z + dz); for (const [i, h] of [0.2, 0.33].entries()) k.paint(i ? tint(P.deck, 0x7c5c40) : tint(P.deck, 0x8c6a48)).box(x1 - x0, 0.09, 0.022, (x0 + x1) / 2, y + h, z - 0.225 - i * 0.02);
  for (const [i, x] of [x0 + 0.12, (x0 + x1) / 2 + 0.05, x1 - 0.12].entries()) { k.paint(P.iron).beam([x, UP, z + 0.18], [x, y - 0.03, z + 0.13], 0.035, 0.045).beam([x, UP, z - 0.2], [x, y - 0.03, z - 0.13], 0.035, 0.045).beam([x, y - 0.04, z - 0.2], [x, y - 0.04, z + 0.19], 0.035, 0.03).beam([x, y - 0.04, z - 0.18], [x, y + 0.43, z - 0.255], 0.03, 0.03); if (i !== 1) k.beam([x, y + 0.2, z - 0.24], [x, y + 0.2, z + 0.13], 0.045, 0.022).beam([x, y - 0.02, z + 0.14], [x, y + 0.2, z + 0.12], 0.024); }
  k.openSky(1).noGround();
}
function belongings(k: Kit) {
  const y = UP + 0.45, z = SHELTER.z - 0.66; k.openSky(0.42);
  // Somebody has gone to see whether it is coming, and left their place.
  k.push().move(231.9, y + 0.002, z + 0.02).turn(0.3); for (const s of [-1, 1]) { k.paint(tint(P.teal, 0x7a2f24)).quad([0, 0.052, 0.09], [s * 0.115, 0.004, 0.09], [s * 0.115, 0.004, -0.09], [0, 0.052, -0.09]).quad([0, 0.052, -0.09], [s * 0.115, 0.004, -0.09], [s * 0.115, 0.004, 0.09], [0, 0.052, 0.09]); } k.pop();
  // Umbrella, missed on dry days.
  k.paint(tint(P.sage, 0x2f4a3a, { m: P.canvas.m })).tube([[230.02, UP + 0.02, z + 0.24], [230.03, UP + 0.2, z + 0.235], [230.06, UP + 0.68, z + 0.2]], t => 0.011 + 0.026 * Math.sin(Math.min(1, t * 1.2) * 2.5), 8); k.paint(tint(P.pale, 0x9a7440)).tube([[230.06, UP + 0.68, z + 0.2], [230.07, UP + 0.8, z + 0.19], [230.07, UP + 0.84, z + 0.16], [230.07, UP + 0.81, z + 0.125]], 0.011, 6); k.openSky(1);
  k.push().move(231.55, UP, 2.96).turn(Math.PI).pitch(-0.13); bicycle(k, tint(P.teal, 0x3d6a6a), { basket: true, turn: -0.4 }); k.pop(); k.solid(1.8, 0.4, 231.55, 2.98, UP, 1.0);
}
