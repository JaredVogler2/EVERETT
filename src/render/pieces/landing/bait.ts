// Bait, ice, tackle. The shop is whitewashed because fish; the boards above are
// blue because there was some left from a boat. An outside stair, a bay window a
// father built so somebody could see round the corner to the berth.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { steps } from '../handwork.ts';
import { towels } from './wash.ts';
import { keptAt, left, living } from '../kept.ts';
import { P } from '../palette.ts';
import { bars, blade, blind, bucket, bulb, clad, crate, finish, frame, gooseneck, HALF, type Hole, mug, porthole, reveal, rim, slope, stroke, TAU, tint, trim, upright } from './bits.ts';
import { BAIT as B, block, flat, ramp, SITE } from './plan.ts';

const Y = SITE.y, W = B.wall;
const LIME = tint(P.white, 0xcfc7b2, { vary: 0.05 }), BLUE = tint(P.sky, 0x7f9aa2, { vary: 0.07 }), BLUER = tint(P.sky, 0x6d8c98, { vary: 0.07 }), TRIM = tint(P.cream, 0xd8cbab, { vary: 0.04 }), TIN: Paint = { c: 0x8a7a6c, m: M.corrugated, vary: 0.1 }, RUSTY: Paint = { c: 0x7d4a35, m: M.corrugated, vary: 0.14 }, FROST = tint(P.white, 0xb9c4c0, { vary: 0.06 });
/** Openings on the upper floor, shared with the room inside. Local x runs the way `frame` walks. */
export const WEST: Hole[] = [{ x: B.door.z0 - B.z0, y: B.floor, w: B.door.z1 - B.door.z0, h: B.door.top - B.floor }, { x: B.bay.z0 - B.z0, y: B.bay.sill, w: B.bay.z1 - B.bay.z0, h: B.bay.head - B.bay.sill }];
export const SOUTH: Hole[] = B.south.map(o => ({ x: o.x0 - B.x0, y: B.sill, w: o.x1 - o.x0, h: B.head - B.sill }));
export const EYE: Hole = { x: 3.16, y: 8.18, w: 0.48, h: 0.48 };
const DOOR: Hole = { x: 1.78, y: Y, w: 0.96, h: 2.08 }, HATCH: Hole = { x: 3.55, y: Y + 0.96, w: 2.7, h: 1.32 }, LIGHT: Hole = { x: 0.5, y: Y + 1.05, w: 0.86, h: 0.9 };

/** `wren: false` once her lamp is out, so the river can see that it is. */
export function baitShop(opt: { shut?: boolean; wren?: boolean; walls?: string } = {}): Mesh {
  const k = new Kit(2741), told = keptAt(opt, 'bait'), over = keptAt(opt, 'wren');
  living(k, told && { ...told, c: undefined }, LIME.c, k => built(k, { shut: opt.shut || left(told), wren: opt.wren !== false && !left(over) && !over?.d, towels: over?.wash ?? 0 }), { h: over, base: BLUE.c });
  return finish(k, [Y], EYES);
}
function built(k: Kit, opt: { shut?: boolean; wren: boolean; towels: number }) {
  const shopfront = k.home, upstairs = shopfront?.upper, vacant = !!upstairs?.empty;
  const g = { at: B.mid - B.x0, peak: B.ridge };
  const len = B.z1 - B.z0, wide = B.x1 - B.x0;
  // River wall.
  k.ground(Y, 0.9, 0.55);
  frame(k, B.x0, B.z0, B.x0, B.z1, 0, k => { upright(k, LIME, len, Y, B.belt, [], { board: 0.24, odd: tint(LIME, 0xb9b29c), odds: 0.2 }); k.noGround(); clad(k, BLUE, len, B.belt + 0.1, B.eave, WEST, { odd: BLUER, odds: 0.18 }); k.paint(TRIM).box(len + 0.06, 0.14, 0.05, len / 2, B.belt - 0.02, 0.02); reveal(k, TRIM, WEST[0], W, false); trim(k, TRIM, WEST[0], { w: 0.09, sill: 0, head: 0.03 }); });
  frame(k, B.x1, B.z1, B.x1, B.z0, 0, k => { clad(k, BLUER, len, B.belt - 0.5, B.eave, [], { run: 4.4 }); });
  frame(k, B.x1, B.z1, B.x1, -18.05, 0, (k, L) => { k.ground(Y, 0.9, 0.55); upright(k, LIME, L, Y, B.belt, [], { board: 0.24 }); k.noGround(); });
  frame(k, B.x1, B.z0, B.x0, B.z0, 0, (k, L) => { k.ground(Y, 0.9, 0.55); upright(k, LIME, L, Y, B.belt, [], { board: 0.3 }); k.noGround(); clad(k, BLUER, L, B.belt, B.eave, [{ x: 4.3, y: 6.4, w: 0.7, h: 0.8 }], { gable: g, run: 4.4 }); trim(k, TRIM, { x: 4.3, y: 6.4, w: 0.7, h: 0.8 }); bars(k, TRIM, { x: 4.3, y: 6.4, w: 0.7, h: 0.8 }, 2, 2); });
  // Street front.
  frame(k, B.x0, B.z1, B.x1, B.z1, 0, (k, L) => {
    k.ground(Y, 0.9, 0.55); upright(k, LIME, L, Y, B.belt, [DOOR, HATCH, LIGHT], { board: 0.24, odd: tint(LIME, 0xbdb6a0), odds: 0.2 }); k.noGround(); clad(k, BLUE, L, B.belt + 0.1, B.eave, [...SOUTH, EYE], { gable: g, odd: BLUER, odds: 0.2 }); k.paint(TRIM).box(L + 0.06, 0.14, 0.05, L / 2, B.belt - 0.02, 0.02);
    if (upstairs) k.home = upstairs;
    for (const o of SOUTH) { reveal(k, TRIM, o, W); trim(k, TRIM, o); bars(k, TRIM, o, 2, 2, -0.06); glaze(k, o, -0.063); blind(k, o, vacant ? o.h - .1 : o === SOUTH[0] ? 0.3 : 0.52, -W - 0.015, o === SOUTH[0] ? 0xdc9f52 : 0xc98242, 0.24, o === SOUTH[0] ? 0.05 : 0); } reveal(k, TRIM, EYE, W); porthole(k, EYE.x + 0.24, EYE.y + 0.24, 0.024, 0.24);
    k.home = shopfront; reveal(k, TRIM, LIGHT, W); trim(k, TRIM, LIGHT); bars(k, TRIM, LIGHT, 2, 1, -0.06); glaze(k, LIGHT, -0.063); blind(k, LIGHT, opt.shut ? 0.86 : 0.24, -W - 0.015, 0xb9b28c, opt.shut ? 0 : 0.2); reveal(k, tint(P.teal, 0x4d6a63), DOOR, W, false); trim(k, tint(P.teal, 0x4d6a63), DOOR, { w: 0.1, sill: 0 }); reveal(k, TRIM, HATCH, W, false); trim(k, TRIM, HATCH, { sill: 0 }); front(k, !!opt.shut);
  });
  // Corners, then a roof that has been to sea.
  k.paint(TRIM); for (const [x, z] of [[B.x0, B.z0], [B.x0, B.z1], [B.x1, B.z1], [B.x1, B.z0]]) k.box(0.13, B.eave - Y, 0.13, x, Y, z, { bottom: true, top: true });
  const n = B.z0 - 0.32, s = B.z1 + 0.42, rise = (B.ridge - B.eave) / (B.mid - B.x0), top = B.ridge + 0.13, lo = (x: number) => top - Math.abs(x - B.mid) * rise, wx = B.x0 - 0.46, ex = B.x1 + 0.34;
  slope(k, TIN, [wx, lo(wx), n], [wx, lo(wx), s], [B.mid, top, s], [B.mid, top, n], { sheet: 0.82, odd: RUSTY, odds: 0.36, thick: 0.09, edge: TRIM, under: tint(P.timber, 0x6d5a48) }); slope(k, TIN, [ex, lo(ex), s], [ex, lo(ex), n], [B.mid, top, n], [B.mid, top, s], { sheet: 0.82, odd: RUSTY, odds: 0.5, thick: 0.09, edge: TRIM, under: tint(P.timber, 0x6d5a48) });
  // Faces down, just above the tin, so nobody sees it: the morning would otherwise find the crack between ceiling and gable.
  k.paint({ c: 0x1c1916, m: M.paint, vary: 0 }).quad([ex - 0.4, lo(ex) + 0.33, n + 0.3], [ex - 0.4, lo(ex) + 0.33, s - 0.3], [B.mid + 0.45, lo(B.mid + 0.45) + 0.1, s - 0.3], [B.mid + 0.45, lo(B.mid + 0.45) + 0.1, n + 0.3]);
  k.paint(tint(P.steel, 0x6e625a)).skin([n, s].map(z => [[0.17, -0.075], [0.03, 0.03], [-0.03, 0.03], [-0.17, -0.075]].map(([x, y]): V3 => [B.mid + x, top + y, z])), { closed: false });
  for (const z of [n + 0.02, s - 0.02]) { k.paint(TRIM).beam([wx, lo(wx) - 0.1, z], [B.mid, top - 0.1, z], 0.045, 0.17).beam([ex, lo(ex) - 0.1, z], [B.mid, top - 0.1, z], 0.045, 0.17); } k.paint(tint(P.timber, 0x6d5a48)); for (let z = B.z0 + 0.5; z < B.z1; z += 0.92) k.beam([wx + 0.05, lo(wx) - 0.155, z], [B.x0, lo(B.x0) - 0.155, z], 0.05, 0.09);
  // Stove pipe, leaning on its stays, and the fish that tells the wind.
  k.paint(P.rust).tube([[229.6, lo(229.6) - 0.2, -18.6], [229.62, lo(229.6) + 0.75, -18.6]], 0.075, 9).lathe([[0.14, 0], [0.05, 0.12]], 9, 229.62, lo(229.6) + 0.8, -18.6); k.paint(P.iron).beam([229.62, lo(229.6) + 0.55, -18.6], [228.5, lo(228.5), -18.2], 0.012);
  k.push().move(B.mid, top, s - 0.35); k.paint(P.iron).beam([0, 0, 0], [0, 0.72, 0], 0.022); k.push().move(0, 0.74, 0).turn(0.7); k.paint(tint(P.brass, 0x8c7038)); const f: V2[] = [[-0.42, 0.12], [-0.3, 0], [-0.42, -0.12], [-0.16, -0.05], [0.1, -0.1], [0.3, -0.02], [0.36, 0.03], [0.1, 0.12], [-0.16, 0.06]]; for (let i = 1; i + 1 < f.length; i++) { const q = (p: V2, z: number): V3 => [p[0], p[1], z]; if (i > 1) k.tri(q(f[1], 0.006), q(f[i], 0.006), q(f[i + 1], 0.006)).tri(q(f[1], -0.006), q(f[i + 1], -0.006), q(f[i], -0.006)); } k.tri([-0.42, 0.12, 0.006], [-0.3, 0, 0.006], [-0.16, 0.06, 0.006]).tri([-0.42, 0.12, -0.006], [-0.16, 0.06, -0.006], [-0.3, 0, -0.006]); k.pop().pop();
  if (upstairs) k.home = upstairs;
  bay(k, opt.wren, vacant);
  stair(k, vacant);
  towels(k, opt.towels);
  k.home = shopfront;
  shop(k, !opt.shut); ice(k); clutter(k);
  // Underneath the landing: boards, and the joists they are nailed to.
  const q = B.stair, u = B.floor - 0.052; k.paint(tint(P.timber, 0x75614c)).quad([q.x0 - 0.02, u, q.end], [B.x0, u, q.end], [B.x0, u, q.z1], [q.x0 - 0.02, u, q.z1]); k.paint(tint(P.timber, 0x65523f)); for (const z of [-23.9, -24.48]) k.box(q.x1 - q.x0 + 0.1, 0.1, 0.05, (q.x0 + B.x0) / 2, u - 0.1, z, { top: true });
  // The metre of wall the ice house does not cover.
  frame(k, B.x1, -25.95, B.x1, B.z0, 0, (k, L) => { k.ground(Y, 0.9, 0.55); upright(k, LIME, L, Y, B.belt - 0.45, [], { board: 0.26 }); k.noGround(); });
  // Where you may not walk.
  const x = B.x0, h = 2.9; block(k, x, B.z0, x, B.z1, Y, h); block(k, B.x1, B.z0, B.x1, B.z1, Y, h); block(k, x, B.z0, B.x1, B.z0, Y, h); block(k, x, B.z1, x + DOOR.x - 0.1, B.z1, Y, h); block(k, x + DOOR.x + DOOR.w + 0.1, B.z1, B.x1, B.z1, Y, h);
  flat(k, x + 0.12, -21.2, B.x1 - 0.1, B.z1 - 0.05, B.shop); flat(k, x + DOOR.x, B.z1 - 0.1, x + DOOR.x + DOOR.w, B.z1 + 0.2, B.shop);
  k.zone('bait', 6.6, 2.9, 4.1, B.mid, Y, -19.1, 0.3, 'wood');
  k.mark('bait.counter', 228.9, Y, -16.12, Math.PI).mark('bait.door', x + DOOR.x + DOOR.w / 2 - 0.05, Y, -16.35, 0.2).mark('bait.keeper', 228.75, B.shop, -17.95, 0).mark('bait.inside', 226.6, B.shop, -18.7, 0.9).mark('stair.top', 222.92, B.floor, -24.62, -HALF, 'lean').mark('stair.foot', 222.95, Y, -18.75, -HALF * 0.6).mark('stair.under', 223.0, Y, -23.9, -HALF).mark('ice.door', 232.7, Y, -17.4, 0.2);
  k.openSky(0.9).paint(TRIM).box(B.x1 - B.x0 + 0.06, 0.14, 0.05, (B.x0 + B.x1) / 2, B.belt - 0.07, B.z0 - 0.025);
  // The shop is seen from the floor of it, and in at the door and the counter. Nobody is ever behind the tanks.
}
const glaze = (k: Kit, o: Hole, z: number) => k.clear(o.x + 0.03, o.y + 0.04, o.x + o.w - 0.03, o.y + o.h - 0.03, z);
const EYES = (() => { const F = B.shop, a = B.x0 + W, b = B.x1 - W, c = B.z1 - W; return [{ room: [[a - 0.02, Y, -21.22], [b + 0.02, 5.14, c + 0.02]], sun: F + 0.3, eyes: [[[a + 0.12, F + 0.45, -21.08], [229.9, F + 1.75, c - 0.12]], [[224.5, Y + 0.3, c - 0.03], [230.25, 4.38, B.z1 + 0.1]]] }] as Parameters<typeof finish>[2]; })();

function front(k: Kit, shut: boolean) {
  // Lettered by the man who does the boats. He ran short of board.
  const mid = 3.4; k.paint(tint(P.riverDark, 0x24413f)).box(5.7, 0.42, 0.045, mid, 4.72, 0.035); k.paint(TRIM).box(5.8, 0.03, 0.09, mid, 5.14, 0.04); k.paint(tint(P.cream, 0xe2d3ab)).letters('BAIT', 0.26, mid - 1.98, 4.8, 0.06, { weight: 0.045, track: 0.36 }).letters('ICE', 0.26, mid - 0.32, 4.8, 0.06, { weight: 0.045, track: 0.36 }).letters('TACKLE', 0.26, mid + 1.6, 4.8, 0.06, { weight: 0.045, track: 0.2 }); k.paint(P.brass); for (const x of [mid - 1.02, mid + 0.34]) k.push().move(x, 4.93, 0.06).pitch(HALF).lathe([[0.03, 0], [0.001, 0.004]], 8, 0, 0, 0, { caps: false }).pop();
  // Shop door, hooked back. Sleigh bell on a spring.
  k.push().move(DOOR.x + 0.02, Y + 0.05, -W).turn(HALF * 1.12); k.paint(tint(P.teal, 0x4d6a63)).box(DOOR.w - 0.05, 1.0, 0.045, (DOOR.w - 0.05) / 2, 0, 0).box(0.1, 1.0, 0.045, 0.05, 1.0, 0).box(0.1, 1.0, 0.045, DOOR.w - 0.1, 1.0, 0).box(DOOR.w - 0.05, 0.12, 0.045, (DOOR.w - 0.05) / 2, 1.9, 0).box(DOOR.w - 0.2, 0.03, 0.03, DOOR.w / 2, 1.46, 0); k.paint(P.brass).ball(0.03, 0.03, 0.03, DOOR.w - 0.1, 0.98, 0.05, 8, 5).ball(0.03, 0.03, 0.03, DOOR.w - 0.1, 0.98, -0.05, 8, 5); k.pop(); k.paint(P.stone).box(DOOR.w + 0.16, 0.05, 0.34, DOOR.x + DOOR.w / 2, Y - 0.01, 0.08);
  // Serving hatch. A plank a hundred thousand elbows have been over.
  const { x, y, w, h } = HATCH; k.paint(tint(P.pale, 0xa38660)).soft(w + 0.16, 0.055, 0.68, x + w / 2, y - 0.05, 0.02, 0.018); k.paint(TRIM); for (const q of [x + 0.2, x + w / 2, x + w - 0.2]) k.beam([q, y - 0.42, 0.01], [q, y - 0.06, 0.28], 0.05); k.paint(P.brass); for (let i = 0; i < 9; i++) k.box(0.004, 0.0015, i % 4 ? 0.03 : 0.06, x + 0.5 + i * 0.08, y + 0.005, 0.32);
  k.push().move(x + w / 2, y + h + 0.04, 0.05).pitch(shut ? HALF : 0.1); k.paint(tint(P.teal, 0x4d6a63)).boards(w + 0.04, 1.3, 0, 0.02, 0.66, { board: 0.19, along: 'x', thick: 0.03, gap: 0.004, wobble: 0.002 }); k.paint(tint(P.teal, 0x5f7f78)).quad([-w / 2, -0.012, 0.02], [w / 2, -0.012, 0.02], [w / 2, -0.012, 1.3], [-w / 2, -0.012, 1.3]); k.paint(TRIM); for (const q of [-w / 2 + 0.2, 0.1, w / 2 - 0.2]) k.box(0.08, 0.03, 1.28, q, -0.044, 0.66); k.paint(P.iron); for (const q of [-w / 2 + 0.2, w / 2 - 0.2]) k.box(0.05, 0.012, 0.5, q, 0.02, 0.24); k.pop();
  if (!shut) { k.paint(tint(P.pale, 0x8d7250)).beam([x + 0.18, y + 0.01, 0.3], [x + 0.2, y + h - 0.09, 1.12], 0.028).beam([x + w - 0.16, y + 0.01, 0.3], [x + w - 0.2, y + h - 0.09, 1.12], 0.028); }
  // Sold here, more or less.
  k.at(x + 0.46, y + 0.005, 0.1, 0.1, k => { k.paint({ c: 0x9db3ad, m: M.glass, vary: 0.02 }).lathe([[0.07, 0], [0.085, 0.02], [0.085, 0.17], [0.06, 0.19]], 12, 0, 0, 0, { caps: false }); k.paint(P.oxblood).lathe([[0.066, 0.19], [0.066, 0.215]], 12, 0, 0, 0); for (let i = 0; i < 7; i++) k.paint(i % 2 ? P.cream : tint(P.oxblood, 0x9a4334)).ball(0.022, 0.022, 0.022, (k.rand() - 0.5) * 0.08, 0.2 + 0.02 * (i % 3) + 0.03, (k.rand() - 0.5) * 0.08, 6, 4); }); mug(k, x + w - 0.42, y + 0.005, 0.12, tint(P.sky, 0x5f7f8f)); k.at(x + w - 0.8, y + 0.005, 0.02, -0.2, k => { k.paint(tint(P.paper, 0xd9cfb4)); for (let i = 0; i < 4; i++) k.lathe([[0.034, 0], [0.046, 0.09]], 10, i * 0.002, i * 0.012, 0, { caps: false }); });
  k.paint(P.brass).lathe([[0.045, 0], [0.043, 0.012], [0.02, 0.035], [0.007, 0.042], [0.008, 0.052]], 12, x + 1.25, y + 0.005, 0.2); k.anchor('bait.bell', x + 1.25, y + 0.05, 0.2).anchor('bait.scoop', x + w - 0.8, y + 0.1, 0.02);
  k.push().move(x + 1.92, y - 0.36, 0.012).roll(-0.02); k.paint(tint(P.pale, 0xb7a37c)).box(1.02, 0.24, 0.02, 0, -0.1, 0); k.paint(tint(P.riverDark, 0x37402f, { vary: 0 })).letters('YES', 0.08, -0.34, -0.03, 0.013, { weight: 0.014, hand: 0.1 }).letters('WORMS', 0.1, 0.12, -0.04, 0.013, { weight: 0.018, hand: 0.1 }).pop();
  // The one that got away. There is a space for the name.
  k.push().move(0.92, Y + 2.33, 0.03); k.paint(tint(P.sky, 0x4f7080, { vary: 0 })); const o: V2[] = [[-0.42, 0.1], [-0.33, 0.02], [-0.42, -0.07], [-0.26, -0.02], [-0.05, -0.08], [0.2, -0.07], [0.38, 0.0], [0.42, 0.045], [0.3, 0.09], [0.05, 0.13], [-0.2, 0.07], [-0.33, 0.04], [-0.42, 0.1]]; stroke(k, o, 0.014, 0); stroke(k, [[-0.42, -0.13], [0.42, -0.13]], 0.008, 0); for (let i = 0; i <= 12; i++) k.box(0.005, i % 6 ? 0.025 : 0.045, 0.001, -0.42 + i * 0.07, -0.13, 0); k.pop();
  // A lamp that has to do for the door and the hatch.
  gooseneck(k, DOOR.x + DOOR.w + 0.34, 4.26, 0.03, 0.55, tint(P.teal, 0x3a5a56), 0.17); k.light(DOOR.x + DOOR.w + 0.34, 4.05, 0.62, { r: 8, p: 0.95, name: 'bait.lamp' });
}

/** Three-sided, tucked under the eave. Its south light looks straight down the pier. The middle one opens, and nobody shuts it before November. Her father has put two bars across, at the height of somebody of six. */
function bay(k: Kit, lit: boolean, vacant: boolean) {
  const b = B.bay, pts: V2[] = [[B.x0, b.z0], [b.out, b.a], [b.out, b.b], [B.x0, b.z1]], at = (p: V2, y: number): V3 => [p[0], y, p[1]];
  for (let i = 0; i < 3; i++) {
    const [p, q] = [pts[i], pts[i + 1]]; frame(k, p[0], p[1], q[0], q[1], 0, (k, L) => {
      const o: Hole = { x: 0.03, y: b.sill + 0.05, w: L - 0.06, h: b.head - b.sill - 0.1 }; if (i !== 1) { bars(k, TRIM, o, 1, 2, -0.03, 0.035, 0.022); k.clear(o.x + 0.03, o.y + 0.04, o.x + o.w - 0.03, o.y + o.h - 0.03, -0.034); } else {
        const j = 0.03, w = (o.w - j * 2) / 2 - 0.002, t = o.y + j * 1.4, h = o.h - j * 2.4; k.paint(TRIM); for (const x of [o.x + j / 2, o.x + o.w - j / 2]) k.box(j, o.h, 0.05, x, o.y, -0.03, { top: true, bottom: true }); k.box(o.w - j * 2, j, 0.05, L / 2, o.y + o.h - j, -0.03).box(o.w - j * 2, j * 1.4, 0.05, L / 2, o.y, -0.03);
        const swing = (s: number) => vacant ? s < 0 ? 0 : -Math.PI : s < 0 ? -2.16 : -0.94;
        for (const s of [-1, 1]) { k.push().move(L / 2 + s * (o.w / 2 - j), 0, 0.012).turn(swing(s)); const leaf: Hole = { x: 0.004, y: t, w, h }; bars(k, TRIM, leaf, 1, 2, 0, 0.036, 0.02); k.clear(leaf.x + 0.03, t + 0.044, leaf.x + w - 0.03, t + h - 0.03, 0); k.paint(tint(P.brass, 0x8f7a48)); for (const y of [t + 0.13, t + h - 0.19]) k.cyl(0.0065, 0.062, -0.001, y, 0, 7).box(0.026, 0.05, 0.004, 0.017, y + 0.006, s * 0.0205); k.box(0.012, 0.09, 0.016, w - 0.016, t + h * 0.45, s * -0.03, { bottom: true, top: true }); k.pop(); }
        // A stay to each: an eye under the sash, a pin on the sill, and a bar with holes in it that joins the two.
        for (const s of [-1, 1]) { const r = swing(s), d = w * 0.66, y = b.sill + 0.072, q = L / 2 + s * (o.w / 2 - j), A: V3 = [q + Math.cos(r) * d + Math.sin(r) * s * 0.012, y, 0.012 - Math.sin(r) * d + Math.cos(r) * s * 0.012], E: V3 = [q - s * 0.15, y, 0.034], l = Math.hypot(E[0] - A[0], E[2] - A[2]), on = (f: number): V3 => [A[0] + (E[0] - A[0]) / l * f, y, A[2] + (E[2] - A[2]) / l * f]; k.paint(P.iron).beam(on(-0.012), on(l + 0.05), 0.017, 0.005).box(0.009, 0.05, 0.009, A[0], y - 0.008, A[2]).box(0.009, 0.036, 0.009, E[0], b.sill + 0.05, E[2]).box(0.05, 0.004, 0.024, E[0], b.sill + 0.05, E[2]); k.near(k => { k.paint(P.iron).tube(steps(14).map((f): V3 => { const p = on(l + 0.05 + 0.017 * Math.sin(f * 4.4)), o = s * 0.015 * (1 - Math.cos(f * 4.4)); return [p[0] + o * (E[2] - A[2]) / l, y, p[2] - o * (E[0] - A[0]) / l]; }), 0.0032, 6); k.paint(P.black); for (let i = 1; i < 5; i++) { const p = on(l - i * 0.045); k.cyl(0.0032, 0.0056, p[0], y - 0.0028, p[2], 7); } }); }
        for (const y of [b.sill + 0.33, b.sill + 0.47]) { k.paint(P.brass).tube([[o.x + 0.006, y, -0.062], [o.x + o.w - 0.006, y, -0.062]], 0.0075, 8, true); for (const x of [o.x + 0.012, o.x + o.w - 0.012]) k.box(0.02, 0.036, 0.014, x, y - 0.018, -0.06, { bottom: true, top: true }); }
      }
      blind(k, o, vacant ? o.h - .12 : i === 1 ? 0.13 : 0.2, -0.085, vacant ? 0x968777 : i === 1 ? 0xe5a552 : 0xd39248, lit ? 0.3 : 0, i ? 0 : 0.03);
      k.paint(BLUER).quad([0, b.sill - 0.3, -0.06], [L, b.sill - 0.3, -0.06], [L, b.sill, 0.012], [0, b.sill, 0.012]); k.paint(TRIM).box(L + 0.05, 0.05, 0.1, L / 2, b.sill, 0.0).box(L + 0.03, 0.12, 0.06, L / 2, b.head - 0.05, -0.01);
    });
  }
  k.paint(TRIM); for (const p of pts.slice(1, 3)) k.box(0.075, b.head - b.sill, 0.075, p[0] + 0.02, b.sill, p[1], { bottom: true });
  // Sill inside, head, floor of it from beneath, two brackets off a boat.
  const poly = (y: number, up: boolean) => { const v = pts.map(p => at(p, y)); if (up) k.quad(v[0], v[1], v[2], v[3]); else k.quad(v[3], v[2], v[1], v[0]); };
  k.paint(tint(P.pale, 0xa8895e)); poly(b.sill + 0.05, true); k.quad([B.x0 - 0.001, b.sill + 0.05, b.z1], [B.x0 + W + 0.02, b.sill + 0.05, b.z1], [B.x0 + W + 0.02, b.sill + 0.05, b.z0], [B.x0 - 0.001, b.sill + 0.05, b.z0]); k.paint(TRIM); poly(b.head - 0.05, false); poly(b.head + 0.07, true); k.paint(tint(P.timber, 0x6d5a48)); const low = pts.map(([x, z]): V3 => [x + (x < B.x0 ? 0.06 : 0), b.sill - 0.3, z]); k.quad(low[3], low[2], low[1], low[0]);
  for (const z of [b.a + 0.06, b.b - 0.06]) k.paint(TRIM).beam([B.x0, b.sill - 0.82, z], [b.out + 0.1, b.sill - 0.3, z], 0.05, 0.08);
  k.anchor('wren.sill', b.out + 0.2, b.sill + 0.06, -20.4);
}

function stair(k: Kit, vacant: boolean) {
  const s = B.stair, n = 17, rise = (B.floor - Y) / n, run = (s.z0 - s.z1) / (n - 1), mid = (s.x0 + s.x1) / 2, wide = s.x1 - s.x0, worn = tint(P.deck, 0x8b7f70, { vary: 0.1 });
  for (let i = 1; i < n; i++) k.paint(i === 6 ? tint(P.pale, 0xb0966c) : worn).box(wide - 0.1, 0.045, run + 0.045, mid + (k.rand() - 0.5) * 0.01, Y + i * rise - 0.045, s.z0 - (i - 0.5) * run);
  k.paint(LIME); for (const x of [s.x0 + 0.02, s.x1 - 0.03]) k.beam([x, Y - 0.12, s.z0 + 0.16], [x, B.floor - 0.14, s.z1 + 0.02], 0.055, 0.27);
  // Landing at the top, posts under it, one packed with a hymn board.
  k.paint(worn).boards(wide + 0.1, s.z1 - s.end, mid + 0.04, B.floor, (s.z1 + s.end) / 2, { board: 0.15, along: 'x', thick: 0.045, wobble: 0.004 }); k.paint(LIME); for (const z of [s.z1 - 0.06, s.end + 0.06]) k.beam([s.x0 - 0.02, B.floor - 0.14, z], [B.x0, B.floor - 0.14, z], 0.07, 0.17); for (const [x, z] of [[s.x0 + 0.05, s.z1 - 0.06], [s.x0 + 0.05, s.end + 0.06]]) { k.ground(Y, 0.6, 0.55).paint(LIME).box(0.12, B.floor - Y - 0.2, 0.12, x, Y + 0.06, z, { bottom: true }); k.noGround().paint(P.stone).box(0.24, 0.07, 0.24, x, Y, z); } k.paint(LIME).beam([s.x0 + 0.05, Y + 1.5, s.end + 0.06], [B.x0, B.floor - 0.3, s.end + 0.06], 0.05, 0.08).beam([s.x0 + 0.05, B.floor - 1.0, s.z1 - 0.06], [B.x0, B.floor - 0.25, s.z1 - 0.06], 0.05, 0.08);
  // Rail for grown people, and one lower down for the rest.
  const x = s.x0 + 0.03, foot = s.z0 + 0.1; k.paint(TRIM).box(0.09, 1.12, 0.09, x, Y, foot, { bottom: true }).ball(0.06, 0.06, 0.06, x, Y + 1.16, foot, 8, 6); for (const [t, z] of [[0.36, 0], [0.7, 0]] as const) { const zz = s.z0 + (s.z1 - s.z0) * t + z, y = Y + (B.floor - Y) * t; k.box(0.07, 1.02, 0.07, x, y - 0.05, zz, { bottom: true }); } for (const z of [s.z1 - 0.02, (s.z1 + s.end) / 2, s.end + 0.04]) k.box(0.08, 1.04, 0.08, x, B.floor, z, { bottom: true }); k.box(0.08, 1.04, 0.08, B.x0 - 0.1, B.floor, s.end + 0.04, { bottom: true });
  k.paint(tint(P.white, 0xd9d2c0)).beam([x, Y + 1.05, foot], [x, B.floor + 1.03, s.z1 - 0.02], 0.09, 0.05).beam([x, B.floor + 1.05, s.z1 + 0.02], [x, B.floor + 1.05, s.end], 0.09, 0.05).beam([x - 0.02, B.floor + 1.05, s.end + 0.04], [B.x0, B.floor + 1.05, s.end + 0.04], 0.09, 0.05);
  for (const [a, c] of [[0.62, 0x4f7f86], [0.34, 0xb9862e]]) k.paint({ c, m: M.paint, vary: 0.05 }).beam([x + 0.02, Y + a, foot], [x + 0.02, B.floor + a - 0.02, s.z1 - 0.02], 0.045, 0.045); k.paint(TRIM); for (let i = 1; i < 13; i++) { const z = s.z1 - 0.02 + (s.end - s.z1 + 0.06) * i / 13; k.box(0.02, 1.0, 0.02, x, B.floor + 0.02, z, { bottom: true, top: true }); } for (let i = 1; i < 12; i++) k.box(0.02, 1.0, 0.02, x + (B.x0 - 0.1 - x) * i / 12, B.floor + 0.02, s.end + 0.04, { bottom: true, top: true });
  // At the door: mat, lamp, a wind chime that used to be a canteen of cutlery.
  k.paint(tint(P.rope, 0x7a6a4a)).box(0.5, 0.018, 0.78, B.x0 - 0.36, B.floor, -24.2); k.push().move(B.x0 - 0.03, 7.18, -23.52).turn(-HALF); k.paint(P.brass).lathe([[0.02, 0], [0.06, 0.03], [0.065, 0.1]], 9, 0, -0.22, 0.09, { caps: false }).beam([0, -0.08, 0], [0, -0.1, 0.09], 0.014); k.paint(P.lamp).ball(0.05, 0.07, 0.05, 0, -0.13, 0.09, 9, 7).pop(); k.light(B.x0 - 0.2, 7.05, -23.52, { r: 6, p: 0.8, name: 'stair.lamp' });
  k.push().move(222.72, 7.02, -24.86); k.paint(P.rope).beam([0, 0, 0], [0, 0.22, 0], 0.005); k.paint(tint(P.pale, 0x9a7440)).cyl(0.07, 0.014, 0, 0, 0, 9); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, q = 0.055, l = 0.16 + (i * 7 % 5) * 0.025, px = Math.cos(a) * q, pz = Math.sin(a) * q; k.paint(P.rope).beam([px, 0, pz], [px, -l + 0.07, pz], 0.0025); k.paint(P.alloy).box(0.007, 0.1, 0.003, px, -l - 0.03, pz).push().move(px, -l - 0.05, pz).size(1, 1.5, 0.3).ball(0.013, 0.013, 0.013, 0, 0, 0, 6, 4).pop(); } k.pop(); k.anchor('stair.chime', 222.72, 6.88, -24.86);
  if (!vacant) k.seeded(9381, k => {
    k.push().move(222.75, B.floor, -23.72); k.paint(tint(P.steel, 0x7c8a84, { m: M.metal })).lathe([[0.11, 0], [0.115, 0.23]], 11, 0, 0, 0, { caps: false }); k.paint(P.dirt).lathe([[0.112, 0.2], [0.001, 0.205]], 9, 0, 0, 0, { caps: false }); k.paint(P.leaf); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.06 + (i % 4) * 0.03, h = 0.36 + (i * 5 % 7) * 0.05; blade(k, [Math.cos(a) * 0.03, 0.2, Math.sin(a) * 0.03], [Math.cos(a) * r, h, Math.sin(a) * r], 0.07, [-Math.sin(a), 0, Math.cos(a)]); } k.pop();
    // Small boots do not go indoors.
    k.push().move(B.x0 - 0.24, B.floor, -24.82).turn(-HALF); boots(k, 0, 0.8, 0x37598c); boots(k, 0.26, 0.62, 0xb9862e); k.pop();
  });
  ramp(k, mid, Y, s.z0 + 0.02, mid, B.floor, s.z1, wide - 0.14); flat(k, s.x0 + 0.08, s.end + 0.08, B.x0 + 0.02, s.z1 + 0.04, B.floor); flat(k, B.x0 - 0.05, B.door.z0 + 0.03, B.x0 + W + 0.06, B.door.z1 - 0.03, B.floor);
  const y1 = B.floor + 1.05; for (let i = 0; i < 5; i++) { const a = s.z0 + (s.z1 - s.z0) * i / 5, b = s.z0 + (s.z1 - s.z0) * (i + 1) / 5, lo = Y + (B.floor - Y) * i / 5; k.solid(0.1, Math.abs(b - a), x - 0.03, (a + b) / 2, lo - 0.4, 2.1); } k.solid(0.1, s.z1 - s.end, x - 0.03, (s.z1 + s.end) / 2, B.floor, y1 - B.floor).solid(wide, 0.1, mid, s.end + 0.02, B.floor, y1 - B.floor); k.solid(0.14, 2.35, B.x0 - 0.02, -22.4, B.floor - 1.7, 3.6).solid(0.2, 0.42, B.x0, -24.88, B.floor, 1.9).solid(0.2, 0.36, B.x0, -23.52, B.floor, 1.9);
  // From below, the underside of the flight keeps heads out.
  for (let z = s.z0 - 0.85; z > -21.2; z -= 0.3) k.solid(wide, 0.3, mid, z - 0.15, Y, (B.floor - Y) * (s.z0 - z - 0.27) / (s.z0 - s.z1) + 0.3);
  // Foot of the stair: a letter box somebody whittled, chalk at the height chalk happens, and how high the river has been.
  k.push().move(B.x0 - 0.012, 0, -18.55).turn(-HALF); k.paint(tint(P.teal, 0x3d6a6a)).box(0.34, 0.24, 0.12, 0, Y + 1.12, 0.05); k.paint(TRIM).push().move(0, Y + 1.36, 0.05).pitch(0.2).box(0.4, 0.02, 0.2).pop(); k.paint(P.black).box(0.22, 0.02, 0.004, 0, Y + 1.29, 0.112); k.paint(P.cream).letters('HALLOW', 0.05, 0, Y + 1.19, 0.113, { weight: 0.009 }); k.anchor('stair.letters', 0, Y + 1.3, 0.12);
  k.paint({ c: 0xe9e4d4, m: M.paper, vary: 0 }); stroke(k, [[0.52, Y + 0.5], [0.56, Y + 0.62], [0.52, Y + 0.72], [0.62, Y + 0.78], [0.64, Y + 0.88], [0.74, Y + 0.87]], 0.012, 0.002); stroke(k, [[0.62, Y + 0.5], [0.6, Y + 0.6], [0.65, Y + 0.68], [0.6, Y + 0.74]], 0.012, 0.002); stroke(k, [[0.95, Y + 0.6], [1.3, Y + 0.58], [1.24, Y + 0.48], [1.0, Y + 0.5], [0.95, Y + 0.6]], 0.012, 0.002); stroke(k, [[1.04, Y + 0.6], [1.05, Y + 0.7], [1.2, Y + 0.69], [1.2, Y + 0.59]], 0.012, 0.002); k.paint({ c: 0x37598c, m: M.paint, vary: 0 }); for (const [y, t] of [[0.42, '09'], [0.98, '31'], [0.24, '48']] as const) { stroke(k, [[-0.82, Y + y], [-0.46, Y + y]], 0.012, 0.002); k.letters(t, 0.07, -0.36, Y + y - 0.03, 0.002, { weight: 0.011 }); } k.pop();
  // Boards he raps on the way past. The blue has gone there.
  k.push().move(B.x0 - 0.027, 6.02, -22.32).turn(-HALF); k.paint(tint(BLUE, 0xa89c84, { m: P.pale.m })); for (const [px, py, r] of [[0, 0, 0.06], [0.08, 0.03, 0.045], [-0.07, 0.02, 0.04]]) k.push().move(px, py, 0.002 + r * 0.02).pitch(HALF).lathe([[r, 0], [0.001, 0.0004]], 9, 0, 0, 0, { caps: false }).pop(); k.anchor('stair.wall', 0, 0, 0.02).pop();
}
function boots(k: Kit, x: number, s: number, c: number) {
  for (const q of [0, 1]) { k.push().move(x + q * 0.1 * s, 0, q * 0.015).turn(q * 0.2 - 0.08).size(s); k.paint({ c, m: M.paint, vary: 0.03 }).lathe([[0.042, 0.02], [0.044, 0.1], [0.05, 0.25], [0.046, 0.25]], 9, 0, 0, -0.03, { caps: false }).ball(0.044, 0.04, 0.075, 0, 0.04, 0.04, 8, 5); k.paint(P.black).box(0.085, 0.018, 0.19, 0, 0, 0.015); k.pop(); }
}

/** Everything else the river needs. Somebody tidies the middle shelf. */
function stock(k: Kit, z0: number, F: number) {
  const z = z0 + 0.13, [low, mid, top] = [0.925, 1.375, 1.825].map(y => F + y), c = (h: number, m: Paint['m'] = M.paint): Paint => ({ c: h, m, vary: 0.05 }), front = (x: number, y: number, w: number, h: number, d: number, p: Paint) => k.paint(p).quad([x - w / 2, y, z + d], [x + w / 2, y, z + d], [x + w / 2, y + h, z + d], [x - w / 2, y + h, z + d]);
  k.paint(P.timber); for (const y of [low, mid, top]) k.box(4.4, 0.025, 0.24, 226.75, y - 0.025, z);
  // Tins of worms, in a pyramid. One has been sold.
  for (const [r, xs] of [[0, 1, 2, 3], [0.5, 1.5, 2.5], [1]].entries()) for (const i of xs) { const x = 224.86 + i * 0.138, y = low + r * 0.112; k.paint(c(i === 1.5 ? 0x9a7f42 : 0x5d7d77, M.metal)).lathe([[0.066, 0], [0.066, 0.11], [0.001, 0.11]], 6, x, y, z, { caps: false }); front(x, y + 0.03, 0.07, 0.052, 0.0625, c(0xd8cdae, M.paper)); }
  // Hooks, by size, in a chest that used to hold somebody's buttons.
  k.paint(c(0x7a5a3c)).box(0.78, 0.36, 0.17, 226.1, low, z - 0.02, { bottom: true }); for (let i = 0; i < 12; i++) { const x = 225.815 + (i % 4) * 0.19, y = low + 0.022 + Math.floor(i / 4) * 0.113, out = i === 6; if (out) k.paint(c(0x8f6c46)).box(0.17, 0.095, 0.07, x, y, z + 0.1, { bottom: true }); else front(x, y, 0.17, 0.095, 0.067, c(i % 5 ? 0x8f6c46 : 0x9c7a50)); front(x, y + 0.036, 0.026, 0.02, out ? 0.137 : 0.069, P.brass); }
  // Twine and sacking, a kedge nobody has the boat for.
  for (const [i, h] of [0x6d6a52, 0x8a7a5a, 0x55625c].entries()) k.paint(c(h, M.rope)).box(0.44 - i * 0.03, 0.062, 0.19, 227.05 + i * 0.012, low + i * 0.062, z, { bottom: true }); k.paint(P.iron).beam([227.62, low, z + 0.06], [227.86, low + 0.4, z - 0.07], 0.022).beam([227.5, low + 0.13, z + 0.04], [227.62, low, z + 0.06], 0.026).beam([227.62, low, z + 0.06], [227.79, low + 0.06, z + 0.04], 0.026).beam([227.74, low + 0.39, z - 0.05], [227.93, low + 0.3, z - 0.06], 0.02);
  k.paint(tint(P.steel, 0x8f9c9a)).lathe([[0.1, 0], [0.135, 0.2], [0.128, 0.2], [0.1, 0.08]], 9, 228.45, low, z, { caps: false });
  // Line on reels, largest first, all facing front. Lures in boxes. Glasses for lamps that have none.
  for (const [i, h] of [0x4f7f86, 0xb58a4a, 0x7a5a64, 0x8a9a6a].entries()) { const r = 0.088 - i * 0.013, x = 224.82 + i * 0.2 - i * i * 0.012; for (const y of [0, 0.125 - i * 0.016]) k.paint(c(0xcbbd9c)).lathe([[r, 0], [r, 0.012], [0.001, 0.012]], 6, x, mid + y, z, { caps: false }); k.paint(c(h, M.rope)).lathe([[r * 0.78, 0.01], [r * 0.78, 0.126 - i * 0.016]], 6, x, mid, z, { caps: false }); }
  for (const [x, w, h, a, b] of [[225.68, 0.17, 0.1, 0x55707c, 0xd8cdae], [225.7, 0.15, 0.06, 0x9a7f42, 0], [225.92, 0.09, 0.19, 0x4a5a44, 0xc9b27c], [226.03, 0.09, 0.19, 0x4a5a44, 0xc9b27c], [226.2, 0.12, 0.14, 0x7a4a3e, 0xd8cdae]] as const) { const y = mid + (h === 0.06 ? 0.1 : 0); k.paint(c(a)).box(w, h, 0.13, x, y, z, { bottom: true }); if (b) front(x, y + h * 0.3, w * 0.7, h * 0.42, 0.067, c(b, M.paper)); }
  for (const [i, x] of [226.52, 226.68, 226.86].entries()) k.paint({ c: [0xb9cdc6, 0xc9c4a6, 0xb9cdc6][i], m: M.glass, vary: 0.02 }).lathe([[0.03, 0], [0.052, 0.07], [0.026, 0.15], [0.024, 0.215 - i * 0.012]], 7, x, mid, z, { caps: false });
  k.paint({ c: 0xb08a3c, m: M.cloth, vary: 0.04 }).push().move(227.3, mid + 0.012, z + 0.02).pitch(-0.12).lathe([[0.16, 0], [0.098, 0.028], [0.088, 0.09], [0.001, 0.125]], 9, 0, 0, 0, { caps: false }).pop(); for (const [x, h, a] of [[227.72, 0.23, 0x3f5a50], [227.84, 0.21, 0x7a4a3e], [227.97, 0.23, 0x6a7a80]] as const) k.paint(c(a, M.metal)).lathe([[0.046, 0], [0.046, h * 0.7], [0.03, h * 0.78], [0.03, h]], 6, x, mid, z, { caps: false });
  // Up top: what does not sell. A wireless, two floats, a boat somebody made and could not price.
  k.paint(c(0x6a4a34)).box(0.4, 0.24, 0.17, 225.1, top, z, { bottom: true }); front(225.02, top + 0.045, 0.2, 0.15, 0.087, c(0x9a8a66, M.rope)); front(225.21, top + 0.12, 0.11, 0.07, 0.087, c(0xd8cdae, M.paper)); front(225.21, top + 0.045, 0.045, 0.045, 0.088, P.brass);
  for (const [x, r, h] of [[225.6, 0.1, 0x6f9a86], [225.83, 0.082, 0x7f94a0]] as const) k.paint({ c: h, m: M.glass, vary: 0.03 }).ball(r, r, r, x, top + r, z, 7, 5);
  k.push().move(226.42, top, z).turn(0.12); k.paint(c(0x7a4a3e)).skin([[[0.2, 0.085, 0], [0.19, 0.085, 0.002], [0.17, 0.03, 0], [0.19, 0.085, -0.002]], [[-0.04, 0.075, 0], [-0.04, 0.075, 0.055], [-0.02, 0.02, 0], [-0.04, 0.075, -0.055]], [[-0.18, 0.09, 0], [-0.18, 0.09, 0.04], [-0.15, 0.03, 0], [-0.18, 0.09, -0.04]]], { caps: true, flat: true }); k.paint(P.pale).beam([0.02, 0.07, 0], [0.02, 0.4, 0], 0.012); k.paint(c(0xd8cfb6, M.cloth)).sheet([-0.15, 0.13, 0.004], [0.01, 0.12, 0.004], [0.012, 0.39, 0.004], [0.01, 0.38, 0.004]).sheet([0.03, 0.12, 0.004], [0.17, 0.12, 0.004], [0.032, 0.34, 0.004], [0.03, 0.34, 0.004]); k.pop();
  k.paint(c(0x77705a, M.cloth)).box(0.62, 0.08, 0.2, 227.2, top, z, { bottom: true }).paint(c(0x5f6e66, M.cloth)).box(0.55, 0.07, 0.19, 227.22, top + 0.08, z, { bottom: true }); for (const [i, h] of [0x9a7f42, 0x55707c, 0x9a7f42].entries()) k.paint(c(h, M.metal)).lathe([[0.077, 0], [0.077, 0.15]], 7, 227.86 + i * 0.19, top, z, { caps: false });
  // A plaque for a fish. The plaque came first.
  k.paint(tint(P.timber, 0x5a3c28)).box(1.3, 0.34, 0.03, 226.35, F + 2.34, z0 + 0.016, { bottom: true }); k.paint(c(0x8a6a48)).quad([225.76, F + 2.38, z0 + 0.033], [226.94, F + 2.38, z0 + 0.033], [226.94, F + 2.64, z0 + 0.033], [225.76, F + 2.64, z0 + 0.033]); k.paint({ c: 0x4a6066, m: M.paint, vary: 0.02 }); const f = (u: number, v: number): V3 => [226.35 + u, F + 2.53 + v, z0 + 0.04]; k.tri(f(-0.075, 0), f(-0.02, -0.024), f(-0.02, 0.026)).quad(f(-0.02, -0.024), f(0.03, -0.018), f(0.03, 0.018), f(-0.02, 0.026)).tri(f(0.03, -0.018), f(0.058, 0), f(0.03, 0.018)).tri(f(0.048, 0), f(0.085, -0.024), f(0.085, 0.024)); k.paint(P.brass).quad(f(-0.09, -0.12), f(0.09, -0.12), f(0.09, -0.075), f(-0.09, -0.075));
  // On the end wall: a net on a pole, an oilskin, and a ring that has been thrown once.
  k.paint(P.pale).beam([229.06, F, z0 + 0.34], [229.3, F + 1.5, z0 + 0.07], 0.026); k.push().move(229.335, F + 1.71, z0 + 0.05).roll(-0.16); k.paint(P.steel).torus(0.205, 0.009, 0, 0, 0, 11, 3); k.paint(tint(P.rope, 0x6f7a62)); for (const u of [-0.13, -0.045, 0.045, 0.13]) { const q = Math.sqrt(0.04 - u * u); k.sheet([u - 0.004, -q, 0.004], [u + 0.004, -q, 0.004], [u + 0.004, q, 0.004], [u - 0.004, q, 0.004]).sheet([-q, u - 0.004, 0.006], [q, u - 0.004, 0.006], [q, u + 0.004, 0.006], [-q, u + 0.004, 0.006]); } k.pop();
  k.push().move(229.72, F + 0.72, z0 + 0.02); k.paint({ c: 0xa8893c, m: M.cloth, vary: 0.05 }).skin([[0, 0.27, 0.1], [0.55, 0.2, 0.12], [0.96, 0.21, 0.1], [1.05, 0.07, 0.06]].map(([y, w, d]): V3[] => [[-w, y, 0], [-w * 0.6, y, d], [0, y + (y ? 0 : 0.03), d * 0.8], [w * 0.6, y, d], [w, y, 0]]), { closed: false }); for (const s of [-1, 1]) k.beam([s * 0.2, 0.93, 0.05], [s * 0.29, 0.36, 0.08], 0.11, 0.08); k.paint(P.iron).box(0.03, 0.03, 0.07, 0, 1.04, 0.03); k.pop();
  k.push().move(229.55, F + 2.42, z0 + 0.06).roll(0.3); k.paint(c(0xcfc6ae)).torus(0.21, 0.052, 0, 0, 0, 12, 4); k.paint(c(0x3d6a6a)); for (let i = 0; i < 4; i++) k.push().roll(i * HALF + 0.13).torus(0.206, 0.058, 0, 0, 0, 1, 4, 0.34).pop(); k.pop();
}

function shop(k: Kit, open: boolean) {
  // Behind the counter. Cool, wet-floored, loud with pumps.
  const F = B.shop, x0 = B.x0 + W, x1 = B.x1 - W, z0 = -21.2, z1 = B.z1 - W, H = 5.12; k.openSky(0.24).ground(F, 0.8, 0.5);
  k.paint(P.black).quad([x0, F - 0.026, z1], [x1, F - 0.026, z1], [x1, F - 0.026, z0], [x0, F - 0.026, z0]);
  k.paint(tint(P.timber, 0x6b5a48)).boards(x1 - x0, z1 - z0, (x0 + x1) / 2, F, (z0 + z1) / 2, { board: 0.24, along: 'x', thick: 0.02, gap: 0.004, wobble: 0.001 });
  const inner = tint(LIME, 0xa9b3a6, { vary: 0.05 }); frame(k, x1, z1, x0, z1, 0, (k, L) => upright(k, inner, L, F, H, [DOOR, HATCH, LIGHT].map(o => ({ ...o, x: L - (o.x - W) - o.w })), { board: 0.3 })); frame(k, x0, z1, x0, z0, 0, (k, L) => upright(k, inner, L, F, H, [], { board: 0.3 })); frame(k, x0, z0, x1, z0, 0, (k, L) => upright(k, tint(inner, 0x8d9a8e, { glow: open ? 0.06 : 0 }), L, F, H, [], { board: 0.3 })); frame(k, x1, z0, x1, z1, 0, (k, L) => upright(k, inner, L, F, H, [], { board: 0.3 }));
  k.noGround().paint(tint(P.timber, 0x5c4a3a)).quad([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1]); for (const x of [225.4, 226.8, 228.2, 229.6]) k.box(0.09, 0.16, z1 - z0, x, H - 0.16, (z0 + z1) / 2, { top: true });
  // Tanks on a bench along the far side: shrimp, minnows, something waiting.
  k.paint(P.timber).box(0.66, 0.07, 2.9, x1 - 0.36, F + 0.72, -19.55).box(0.07, 0.72, 0.07, x1 - 0.64, F, -18.2).box(0.07, 0.72, 0.07, x1 - 0.64, F, -20.9); for (const [i, z] of [-18.62, -19.55, -20.48].entries()) { const h = 0.42 + i * 0.03; k.paint({ c: [0x5f8f8a, 0x6d9a8a, 0x4f7a80][i], m: M.glass, glow: 0.2, vary: 0.02 }).box(0.5, h - 0.05, 0.78, x1 - 0.36, F + 0.8, z); k.paint(P.iron); for (const a of [-0.255, 0.255]) for (const b of [-0.395, 0.395]) k.box(0.02, h, 0.02, x1 - 0.36 + a, F + 0.79, z + b); k.box(0.53, 0.02, 0.81, x1 - 0.36, F + 0.79 + h, z, { bottom: true }); k.paint({ c: 0xc99a7a, m: M.paint }); for (let j = 0; j < 7; j++) k.push().move(x1 - 0.612, F + 0.86 + k.rand() * 0.26, z + (k.rand() - 0.5) * 0.6).roll((k.rand() - 0.5) * 0.4).box(0.002, 0.012, 0.045).pop(); } k.paint(tint(P.rubber, 0x6a8a7a)).tube([[x1 - 0.1, F + 1.3, -18.3], [x1 - 0.12, F + 1.42, -19.5], [x1 - 0.1, F + 1.32, -20.8]], 0.012, 5, false); k.light(x1 - 0.5, F + 1.45, -19.5, { r: 4.5, p: 0.5, c: 0xbfe0d0, name: 'bait.tanks' });
  // Everything else the river needs, on shelves at the back.
  stock(k, z0, F);
  for (let i = 0; i < 6; i++) { const z = -18.1 - i * 0.42; k.paint(i % 2 ? tint(P.pale, 0x9a7440) : tint(P.black, 0x3a2f2a)).tube([[224.5, 4.78 + (i % 2) * 0.05, z], [229.4, 4.84, z + 0.14]], t => 0.012 - 0.008 * t, 5); } k.paint(P.rust); for (const x of [225.4, 228.2]) for (let i = 0; i < 6; i++) k.beam([x, 4.96, -18.1 - i * 0.42], [x, 4.76, -18.1 - i * 0.42], 0.008);
  k.push().move(224.62, F, -18.4); k.paint(tint(P.white, 0xb9c4c0)).soft(0.8, 0.86, 1.5, 0, 0, -0.4, 0.04).paint(P.steel).box(0.03, 0.03, 0.4, 0.41, 0.7, -0.4).paint(P.oxblood); k.push().move(0.402, 0.36, -0.4).turn(HALF).letters('ICE', 0.2, 0, 0, 0.004, { weight: 0.04 }).pop().pop(); bulb(k, 227.2, 4.62, -19.0, 0.05); k.paint(P.black).beam([227.2, 4.68, -19.0], [227.2, 5.1, -19.0], 0.012); k.light(227.2, 4.5, -19.0, { r: 6, p: 0.7, name: 'bait.shop' });
  k.paint(tint(P.timber, 0x6d5a48)).box(2.6, 0.9, 0.08, HATCH.x + B.x0 + HATCH.w / 2, F, -17.72).openSky(1);
  k.solid(0.75, 3.0, x1 - 0.36, -19.5, F, 1.3).solid(4.4, 0.3, 226.75, z0 + 0.15, F, 2.2).solid(0.8, 1.5, 224.62, -18.8, F, 0.9).solid(2.7, 0.5, HATCH.x + B.x0 + HATCH.w / 2, -17.35, F, 1.0);
}

function ice(k: Kit) {
  // The ice house. Thick walls, no windows, always a little weather of its own.
  const x0 = B.x1, x1 = 235, z0 = -26, z1 = -18, a = 5.02, b = 4.28; k.ground(Y, 0.7, 0.55); const dbl: Hole = { x: 1.3, y: Y + 0.18, w: 1.7, h: 1.9 };
  frame(k, x0, z1, x1, z1, 0, (k, L) => { upright(k, FROST, L, Y, b + 0.02, [dbl], { board: 0.21, odd: tint(FROST, 0xa3b1ac), odds: 0.25 }); k.paint(FROST).tri([0, b + 0.02, 0], [L, b + 0.02, 0], [0, a, 0]); reveal(k, tint(P.timber, 0x5c4a3a), dbl, 0.16); for (const s of [0, 1]) { k.push().move(dbl.x + s * dbl.w / 2 + dbl.w / 4, dbl.y, -0.06); k.paint(tint(P.white, s ? 0xaebbb6 : 0xb9c4c0)).box(dbl.w / 2 - 0.02, dbl.h, 0.08); k.paint(P.iron).box(dbl.w / 2 - 0.12, 0.07, 0.02, s ? 0.05 : -0.05, 0.35, 0.05).box(dbl.w / 2 - 0.12, 0.07, 0.02, s ? 0.05 : -0.05, 1.5, 0.05); if (!s) k.box(0.05, 0.3, 0.05, 0.33, 0.85, 0.06).box(0.34, 0.05, 0.03, 0.42, 1.0, 0.09); k.pop(); } trim(k, TRIM, dbl, { w: 0.12, sill: 0.02 }); k.paint(tint(P.sky, 0x4f7080)).letters('ICE', 0.3, 0.68, Y + 1.2, 0.006, { weight: 0.06 }); });
  frame(k, x1, z1, x1, z0, 0, (k, L) => { upright(k, FROST, L, Y, b, [], { board: 0.28, odd: tint(FROST, 0xa3b1ac), odds: 0.25 }); k.paint(tint(P.sky, 0x7f959a)).letters('ICE', 0.85, L / 2, Y + 0.72, 0.006, { weight: 0.15, track: 0.5 }); }); frame(k, x1, z0, x0, z0, 0, (k, L) => { upright(k, FROST, L, Y, b, [], { board: 0.42 }); k.paint(FROST).tri([0, b, 0], [L, b, 0], [L, a, 0]); }); k.noGround();
  slope(k, TIN, [x1 + 0.32, b + 0.02, z1 + 0.25], [x1 + 0.32, b + 0.02, z0 - 0.2], [x0, a + 0.12, z0 - 0.2], [x0, a + 0.12, z1 + 0.25], { sheet: 0.86, odd: RUSTY, odds: 0.3, thick: 0.08, edge: TRIM });
  // Meltwater finds the drain by itself. A wooden slide, tongs, a sledge for one block.
  k.paint({ c: 0x3a3c40, m: M.metal, vary: 0.02 }); for (const [x, z, rx, rz] of [[232.8, -17.5, 0.8, 0.36], [232.3, -16.9, 0.3, 0.5]]) k.push().move(x, Y + 0.017, z).size(rx, 1, rz).lathe([[1, 0], [0.001, 0.0002]], 13, 0, 0, 0, { caps: false }).pop(); k.push().move(234.45, Y, -17.55).turn(0.12); k.paint(P.timber).box(0.7, 0.05, 0.12, 0, 0.12, -0.2).box(0.7, 0.05, 0.12, 0, 0.12, 0.2).box(0.09, 0.12, 0.6, -0.25, 0, 0).box(0.09, 0.12, 0.6, 0.25, 0, 0); k.paint({ c: 0xb9d0d2, m: M.glass, vary: 0.03 }).soft(0.56, 0.36, 0.46, 0, 0.17, 0, 0.03); k.paint(P.rope).tube([[-0.35, 0.14, 0.2], [-0.7, 0.03, 0.1], [-0.35, 0.14, -0.2]], 0.012, 5, false); k.pop(); k.paint(P.iron).push().move(233.95, Y + 1.45, -17.95); for (const s of [-1, 1]) k.tube([[s * 0.02, 0, 0], [s * 0.13, -0.18, 0], [s * 0.06, -0.42, 0]], 0.009, 5); k.torus(0.035, 0.008, 0, 0.03, 0, 9, 4).pop();
  const h = 2.4; block(k, x0, z1, x1, z1, Y, h); block(k, x1, z1, x1, z0, Y, h); block(k, x1, z0, x0, z0, Y, h); k.solid(0.7, 0.6, 234.45, -17.55, Y, 0.5);
}
function clutter(k: Kit) {
  // Rods for hire in a churn, pots under the stair, a gas bottle, a gull's idea of a perch.
  k.push().move(225.05, Y, -16.62); k.paint(tint(P.steel, 0x7f8c8a)).lathe([[0.17, 0], [0.18, 0.4], [0.13, 0.52], [0.14, 0.58]], 12, 0, 0, 0, { caps: false }); for (let i = 0; i < 5; i++) { const a = i * 1.3, t = 0.1 + i * 0.035; k.paint(tint(P.pale, [0x9a7440, 0x5b3a28, 0xb08a55, 0x3a4a44, 0x7c5a34][i])).tube([[Math.cos(a) * 0.05, 0.05, Math.sin(a) * 0.05], [Math.cos(a) * 0.1, 0.8, -0.05 + Math.sin(a) * 0.05], [Math.cos(a) * t * 2, 2.0 + i * 0.1, -0.2]], q => 0.011 - q * 0.008, 5); k.paint(P.iron).push().move(Math.cos(a) * 0.09, 0.72, Math.sin(a) * 0.06 - 0.03).pitch(HALF).cyl(0.028, 0.03, 0, 0, 0, 7).pop(); } k.pop(); k.solid(0.4, 0.4, 225.05, -16.62, Y, 0.7, true);
  const pot = (x: number, y: number, z: number, a: number, c: number) => { k.push().move(x, y, z).turn(a); k.paint(tint(P.rust, c)); const w = 0.33, h = 0.34; for (const q of [0, h]) rim(k, w * 2, w * 2, q - 0.009, 0.018); for (const a of [-w, w]) for (const b of [-w, w]) k.box(0.018, h - 0.018, 0.018, a, 0.009, b, { top: true, bottom: true }); k.paint(tint(P.steel, 0x7b8478)); for (let i = 1; i < 6; i++) { const t = -w + 2 * w * i / 6; for (const s of [-w, w]) { k.sheet([t - 0.003, 0, s], [t + 0.003, 0, s], [t + 0.003, h, s], [t - 0.003, h, s]).sheet([s, 0, t - 0.003], [s, 0, t + 0.003], [s, h, t + 0.003], [s, h, t - 0.003]); } k.sheet([t - 0.003, h, -w], [t + 0.003, h, -w], [t + 0.003, h, w], [t - 0.003, h, w]); } for (const q of [0.11, 0.22]) for (const s of [-w, w]) k.sheet([-w, q, s], [w, q, s], [w, q + 0.006, s], [-w, q + 0.006, s]); k.pop(); };
  pot(223.2, Y + 0.02, -22.35, 0.1, 0x6b4a3a); pot(223.25, Y + 0.38, -22.33, -0.12, 0x5a5048); pot(223.35, Y + 0.02, -21.55, 0.4, 0x6b4a3a); k.paint({ c: 0xb9862e, m: M.paint }).ball(0.12, 0.15, 0.12, 223.0, Y + 0.15, -21.1, 9, 7); k.paint(P.cream).ball(0.1, 0.13, 0.1, 223.3, Y + 0.87, -22.3, 9, 7);
  k.paint(tint(P.sky, 0x4f7080)).lathe([[0.15, 0.02], [0.155, 0.08], [0.155, 0.5], [0.1, 0.6], [0.04, 0.62], [0.04, 0.68]], 12, 223.65, Y, -24.6); bucket(k, 222.75, Y, -21.0, tint(P.oxblood, 0x7a3a2c), 0.13, 0.24); k.solid(1.1, 2.0, 223.3, -21.9, Y, 0.8);
  k.push().move(230.45, Y, -16.62).turn(-0.06); crate(k, 0.5, 0.3, 0.36, P.pale); k.pop().push().move(230.43, Y + 0.3, -16.6).turn(0.1); crate(k, 0.5, 0.28, 0.36, tint(P.pale, 0x8f8a74)); k.pop(); k.solid(0.52, 0.4, 230.45, -16.62, Y, 0.6);
}
