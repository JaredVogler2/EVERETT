// The hall. Boards the colour of old barns, a bell-cote with no bell, four tall
// windows that get opened onto the landing whether or not the piano is ready.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { coat, keptAt, living } from '../kept.ts';
import { P } from '../palette.ts';
import { potted } from '../grow.ts';
import { bars, bicycle, blind, bucket, clad, crate, finish, frame, gooseneck, HALF, type Hole, reveal, slope, stroke, tint, trim, upright, weed } from './bits.ts';
import { BLINDS, block, flat, HALL as H, ramp, RIVEREND, SITE, type Use } from './plan.ts';

const Y = SITE.y, F = H.floor, W = H.wall, SLATE = tint(P.shingle, 0x5c5f64, { vary: 0.1 }), LEAD = tint(P.steel, 0x787b7d);
/** Openings in the frame of the wall they are cut in, walking with the outside on the right. */
export const NORTH: Hole[] = H.north.map(o => ({ x: H.x1 - o.x1, y: H.sill, w: o.x1 - o.x0, h: H.head - H.sill }));
export const DOOR: Hole = { x: H.x1 - H.door.x1, y: F, w: H.door.x1 - H.door.x0, h: H.door.top - F };
export const GABLE: Hole[] = H.west.map(o => ({ x: o.z0 - H.z0, y: H.sill - 0.05, w: o.z1 - o.z0, h: o.head - H.sill + 0.05 }));
/** Roof surface over the main room. The ridge has sat down in the middle. */
const pitch = (H.ridge - H.eave) / (H.mid - H.z0), sit = (x: number) => 0.17 * Math.sin((x - H.x0) / (H.x1 - H.x0) * Math.PI);

/** `live` leaves the blinds ready to light up when it is dark. */
export function hall(opt: { use?: Use; kept?: number; live?: number; walls?: string } = {}): Mesh {
  const k = new Kit(1931), told = keptAt(opt, 'hall'); living(k, told && { ...told, d: undefined }, 0x5d423b, k => built(k, opt)); return finish(k, [Y, F]);
}
function built(k: Kit, opt: { use?: Use; kept?: number; live?: number }) {
  const kept = opt.kept ?? 0.6, dark = opt.use === 'dark', worn = 1 - kept, glow = dark && !opt.live ? 0 : BLINDS.glow;
  const OX = tint(P.oxblood, kept > 0.3 ? 0x5d423b : 0x6a4a44, { vary: 0.045 }), BARE = tint(P.oxblood, kept > 0.75 ? 0x5c332e : 0x76564d, { vary: 0.05 }), CREAM = tint(P.cream, kept > 0.3 ? 0xd6c8a6 : 0xb9ad90, { vary: 0.035 }), DOORS = tint(P.riverDark, kept > 0.3 ? 0x2f5148 : 0x4a5a52);
  const L = H.x1 - H.x0, D = H.z1 - H.z0, g = { at: D / 2, peak: H.ridge }, odds = 0.05 + worn * 0.42, since = keptAt(opt, 'hall'), side = { row: 0.235, run: 5.2, odd: since?.c ? tint(OX, coat(since, 0x54413a)) : BARE, odds: since?.c ? odds * 0.6 : odds };
  // Stone to the sill, then boards.
  k.ground(Y, 0.9, 0.55); const foot = tint(P.stone, 0x8b8378, { vary: 0.12 }); k.paint(foot);
  const plinth = (ax: number, az: number, bx: number, bz: number, gap?: [number, number]) => frame(k, ax, az, bx, bz, 0, (k, l) => { k.paint(tint(foot, 0x4a463f)).quad([-0.038, Y - 0.05, 0.038], [l + 0.038, Y - 0.05, 0.038], [l + 0.038, F - 0.03, 0.038], [-0.038, F - 0.03, 0.038]); for (let x = 0; x < l;) { const e = Math.min(l, x + 0.8 + k.rand() * 0.9); if (!gap || x < gap[0] || e > gap[1]) k.paint(k.rand() > 0.85 ? tint(foot, 0x9b9285) : foot).quad([x ? x + 0.006 : -0.05, Y - 0.05, 0.05], [e < l ? e - 0.006 : l + 0.05, Y - 0.05, 0.05], [e < l ? e - 0.006 : l + 0.05, F - 0.04, 0.05], [x ? x + 0.006 : -0.05, F - 0.04, 0.05]).quad([x || -0.05, F - 0.04, 0.05], [e < l ? e : l + 0.05, F - 0.04, 0.05], [e, F, 0], [x, F, 0], true); x = e; } });
  plinth(H.x1, H.z0, H.x0, H.z0, [DOOR.x - 0.1, DOOR.x + DOOR.w + 0.1]); plinth(H.x0, H.z0, H.x0, H.z2); plinth(H.x0, H.z2, H.x1, H.z2); plinth(H.x1, H.z2, H.x1, H.z0);
  frame(k, H.x1, H.z0, H.x0, H.z0, 0, k => { clad(k, OX, L, F, H.eave - 0.12, [...NORTH, DOOR], side); front(k, CREAM, DOORS, kept, opt.use ?? 'club', glow); });
  // Eighty years of evenings have gone into this end. It is the color of the pier now.
  frame(k, H.x0, H.z0, H.x0, H.z1, 0, k => { clad(k, tint(OX, kept > 0.3 ? RIVEREND : 0x655a52), D, F, H.eave - 0.12, GABLE, { ...side, gable: g, odd: tint(OX, 0x6f625a) }); river(k, CREAM, kept, glow); });
  frame(k, H.x1, H.z1, H.x1, H.z0, 0, k => { clad(k, OX, D, F, H.eave - 0.12, [], { ...side, gable: g, run: 5 }); });
  // The lean-to: later, lower, and whitewashed because a health inspector was expected.
  const LIME = tint(P.white, 0xc4baa2, { vary: 0.05 }), l = H.z2 - H.z1, back: Hole[] = [{ x: 4.6, y: F, w: 0.9, h: 2.0 }, { x: 7.4, y: 3.5, w: 1.1, h: 0.85 }, { x: 14.8, y: 3.6, w: 0.8, h: 0.7 }];
  frame(k, H.x0, H.z1, H.x0, H.z2, 0, k => upright(k, LIME, l, F, H.low - 0.1, [], { board: 0.25, gable: { at: 0.001, peak: H.lean - 0.1 }, odd: tint(LIME, 0xaea48c), odds: 0.25 })); frame(k, H.x1, H.z2, H.x1, H.z1, 0, k => upright(k, LIME, l, F, H.low - 0.1, [], { board: 0.25, gable: { at: l - 0.001, peak: H.lean - 0.1 }, odd: tint(LIME, 0xaea48c), odds: 0.25 }));
  frame(k, H.x0, H.z2, H.x1, H.z2, 0, k => { upright(k, LIME, L, F, H.low - 0.1, back, { board: 0.3, odd: tint(LIME, 0xaea48c), odds: 0.25 }); for (const o of back) { reveal(k, CREAM, o, W); trim(k, CREAM, o, { sill: o.y === F ? 0 : 0.08 }); if (o.y !== F) bars(k, CREAM, o, 2, 1); else { k.paint(DOORS).box(o.w, o.h, 0.04, o.x + o.w / 2, o.y, -0.08); k.paint(P.brass).ball(0.03, 0.03, 0.03, o.x + 0.1, o.y + 0.98, -0.04, 7, 5); } } k.paint(P.stone).box(1.2, 0.16, 0.42, 5.05, Y, 0.24); });
  // Corners and friezes.
  k.noGround().paint(CREAM); for (const [x, z] of [[H.x0, H.z0], [H.x1, H.z0], [H.x1, H.z1], [H.x0, H.z1]]) k.box(0.19, H.eave - F - 0.1, 0.19, x, F, z, { bottom: true, top: true }); k.box(L, 0.24, 0.05, (H.x0 + H.x1) / 2, H.eave - 0.36, H.z0 - 0.02, { top: true });
  roof(k, CREAM, kept, worn); cote(k, CREAM, OX); outside(k, kept, dark); body(k);
}

/** One leaf of a tall window, hinge at the origin, reaching along +x. */
function casement(k: Kit, w: number, h: number, paint: Paint) {
  k.paint(paint).box(0.05, h, 0.035, 0.025, 0, 0).box(0.05, h, 0.035, w - 0.025, 0, 0); for (const y of [0, h - 0.055]) k.box(w - 0.1, y ? 0.055 : 0.075, 0.035, w / 2, y, 0); for (const y of [0.25, 0.5, 0.75]) k.box(w - 0.1, 0.022, 0.026, w / 2, h * y, 0);
}
function front(k: Kit, CREAM: Paint, DOORS: Paint, kept: number, use: Use, glow: number) {
  const shut = use === 'dark';
  for (const [i, o] of NORTH.entries()) {
    blind(k, { ...o, x: o.x + 0.03, w: o.w - 0.06 }, BLINDS.north[i][0], -W - 0.02, BLINDS.north[i][1], glow, i === 2 ? 0.16 : 0.012);
    reveal(k, CREAM, o, W, false); trim(k, CREAM, o, { w: 0.13, d: 0.045, sill: 0.13, head: 0.1 }); k.paint(CREAM).box(o.w - 0.02, 0.05, 0.045, o.x + o.w / 2, o.y + o.h - 0.62, -0.03); bars(k, CREAM, { ...o, y: o.y + o.h - 0.6, h: 0.6 }, 4, 1, -0.03, 0.04);
    // Opened as far as each will go. The last one goes as far as the hammer someone left in it.
    const h = o.h - 0.64, w = o.w / 2 - 0.01, SASH = tint(CREAM, i === 2 ? 0xc2b894 : 0xd6c8a6), a = shut ? [0, 0] : [[1.9, 1.55], [2.35, 2.05], [1.15, 2.2], [0.35, 0.22]][3 - i]; k.push().move(o.x, o.y + 0.01, 0.0).turn(-a[0]); casement(k, w, h, SASH); k.pop().push().move(o.x + o.w, o.y + 0.01, 0.0).turn(Math.PI + a[1]); casement(k, w, h, SASH); k.pop();
  }
  // Double door, one hinge newer than the rest. A fanlight with a bird's nest in it.
  const o = DOOR, leaf = o.h - 0.5; reveal(k, CREAM, o, W, false); trim(k, CREAM, o, { w: 0.17, d: 0.06, sill: 0, head: 0.13 }); k.paint(CREAM).box(o.w, 0.07, 0.12, o.x + o.w / 2, o.y + leaf, -0.05); bars(k, CREAM, { x: o.x, y: o.y + leaf + 0.06, w: o.w, h: 0.44 }, 5, 1, -0.05, 0.035); k.paint(P.reed).lathe([[0.02, 0], [0.09, 0.03], [0.12, 0.08], [0.1, 0.08], [0.02, 0.03]], 9, o.x + 0.24, o.y + leaf + 0.1, 0.02, { caps: false }); for (let i = 0; i < 6; i++) k.beam([o.x + 0.24 + Math.cos(i) * 0.08, o.y + leaf + 0.16, 0.02 + Math.sin(i) * 0.07], [o.x + 0.24 + Math.cos(i + 0.6) * 0.17, o.y + leaf + 0.17 + (i % 3) * 0.02, 0.02 + Math.sin(i + 0.6) * 0.13], 0.005);
  for (const s of [0, 1]) { const w = o.w / 2 - 0.01, a = shut ? (s ? 0.75 : 0.02) : s ? 1.72 : 2.86; k.push().move(o.x + (s ? o.w : 0), o.y + 0.012, -W + 0.02).turn(s ? Math.PI - a : a); k.paint({ ...DOORS, vary: 0.03 }).box(w, leaf - 0.03, 0.036, w / 2, 0, 0); k.paint(tint(DOORS, 0x274239)); for (const z of [-0.024, 0.024]) { for (const x of [0.055, w - 0.055]) k.box(0.1, leaf - 0.03, 0.014, x, 0, z, { bottom: true }); for (const y of [0, 0.82, leaf - 0.16]) k.box(w - 0.2, y === 0.82 ? 0.16 : 0.13, 0.014, w / 2, y, z); k.paint(P.brass).box(0.055, 0.26, 0.008, w - 0.055, 0.92, z * 1.4).ball(0.028, 0.028, 0.028, w - 0.055, 1.1, z * 2.6, 7, 5); k.paint(tint(DOORS, 0x274239)); } k.pop(); }
  k.paint(tint(P.stone, 0x7f786d)).box(o.w, 0.06, W + 0.05, o.x + o.w / 2, F - 0.057, -W / 2 + 0.005);
  k.paint(P.stone).box(o.w + 0.5, 0.15, 0.95, o.x + o.w / 2, Y, 0.48).box(o.w + 0.2, 0.14, 0.58, o.x + o.w / 2, Y + 0.15, 0.29); k.paint(tint(P.rope, 0x6d5f45)).box(0.9, 0.016, 0.42, o.x + o.w / 2, F - 0.01, 0.28);
  // Hood on two brackets that came off a schooner.
  const hy = o.y + o.h + 0.42, m = o.x + o.w / 2; slope(k, SLATE, [m - 1.45, hy, 1.12], [m + 1.45, hy, 1.12], [m + 1.45, hy + 0.46, 0], [m - 1.45, hy + 0.46, 0], { sheet: 0.6, thick: 0.07, edge: CREAM, under: CREAM }); k.paint(CREAM); for (const s of [-1.2, 1.2]) k.beam([m + s, hy - 0.8, 0.05], [m + s, hy - 0.76, 0.16], 0.09).tube([[m + s, hy - 0.78, 0.08], [m + s, hy - 0.42, 0.3], [m + s, hy - 0.18, 0.62], [m + s, hy - 0.06, 1.0]], 0.045, 6).tube([[m + s, hy - 0.36, 0.3], [m + s, hy - 0.28, 0.42], [m + s, hy - 0.36, 0.5], [m + s, hy - 0.44, 0.42]], 0.024, 5, false);
  gooseneck(k, m, hy - 0.12, 0.62, 0.1, tint(P.riverDark, 0x2f4a44), 0.17); if (!shut) k.light(m, hy - 0.4, 0.75, { r: 8, p: 0.85, name: 'hall.porch' });
  k.paint(tint(P.riverDark, 0x24413f)).box(1.7, 0.36, 0.035, m, hy + 0.55, 0.045); k.paint(tint(P.cream, 0xe2d3ab)).letters('HALL', 0.23, m, hy + 0.62, 0.064, { weight: 0.045, track: 0.5 });
  // Bills in a frame with its glass long gone. The top layer is this week.
  const bx = o.x + o.w + 1.35, by = 3.42; k.paint(CREAM).box(1.5, 0.07, 0.07, bx, by, 0.05).box(1.5, 0.07, 0.09, bx, by + 1.32, 0.05).box(0.07, 1.25, 0.07, bx - 0.715, by + 0.07, 0.05).box(0.07, 1.25, 0.07, bx + 0.715, by + 0.07, 0.05); k.paint(tint(P.pale, 0x9c8560)).quad([bx - 0.69, by + 0.06, 0.03], [bx + 0.69, by + 0.06, 0.03], [bx + 0.69, by + 1.33, 0.03], [bx - 0.69, by + 1.33, 0.03]);
  bill(k, bx - 0.3, by + 0.7, 0.036, 0.62, 0.92, 0.03, 0xe0d0a4, 0x2f4a5a, use === 'gig' ? ['ONE NIGHT', 'DELL AND', 'THE LATE', 'BOAT'] : use === 'meeting' ? ['MEETING', 'THE LAST', 'FERRY', 'COME'] : ['TONIGHT', 'THE ROBOT', 'PLAYS', 'ONE NOTE']); bill(k, bx + 0.36, by + 0.92, 0.036, 0.5, 0.62, -0.04, 0xcfd3b4, 0x43583f, ['SOUP', 'SUNDAY', 'BRING', 'A BOWL']); bill(k, bx + 0.38, by + 0.33, 0.04, 0.4, 0.38, 0.06, 0xdcc9b4, 0x3a3a36, ['PIANO', 'FREE', 'TO LIFT']); k.anchor('hall.bills', bx, by + 0.7, 0.1);
  // Heads-up about the step, in three hands.
  if (kept < 0.8) { k.paint(P.pale).push().move(o.x - 0.62, 3.9, 0.03).roll(0.05).box(0.5, 0.15, 0.02).paint(tint(P.riverDark, 0x37402f)).letters('PUSH', 0.08, 0, 0.035, 0.012, { weight: 0.014, hand: 0.12 }).pop(); }
}
/** A hand-lettered bill: whoever painted it ran out of width, not of confidence. */
export function bill(k: Kit, x: number, y: number, z: number, w: number, h: number, tilt: number, paper: number, ink: number, lines: string[]) {
  k.push().move(x, y, z).roll(tilt); k.paint(tint(P.paper, paper, { vary: 0.02 })).quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0.004], [w / 2, h / 2, 0], [-w / 2, h / 2, 0.003]); const n = lines.length; k.paint({ c: ink, m: M.paint, vary: 0.03 }); for (const [i, t] of lines.entries()) { const s = Math.min(h / n * 0.62, w * 1.16 / Math.max(3, t.length)); k.letters(t, s, 0, h / 2 - (i + 0.86) * h / (n + 0.25), 0.007, { weight: s * (i === 1 ? 0.2 : 0.15), hand: 0.06 }); }
  k.paint(P.brass); for (const s of [-1, 1]) k.box(0.012, 0.012, 0.006, s * (w / 2 - 0.02), h / 2 - 0.022, 0.004); k.pop();
}
function river(k: Kit, CREAM: Paint, kept: number, glow: number) {
  // Three lights to the river, so the stage can see who is coming.
  for (const [i, o] of GABLE.entries()) { reveal(k, CREAM, o, W); trim(k, CREAM, o, { w: 0.14, d: 0.05, sill: 0.14, head: 0.12 }); bars(k, CREAM, o, i === 1 ? 4 : 2, i === 1 ? 5 : 4, -0.05, 0.06, 0.03); blind(k, o, BLINDS.west[i][0], -W - 0.02, BLINDS.west[i][1], glow, i ? 0.01 : 0.07); }
  if (kept < 0.7) { const o = GABLE[2]; k.paint(tint(P.paper, 0xa88658)).quad([o.x + 0.06, o.y + 0.08, -0.03], [o.x + o.w / 2, o.y + 0.08, -0.03], [o.x + o.w / 2, o.y + o.h / 4, -0.03], [o.x + 0.06, o.y + o.h / 4, -0.03]); k.paint(tint(P.paper, 0xc9b98f)); stroke(k, [[o.x + 0.02, o.y + 0.1], [o.x + o.w / 2 + 0.04, o.y + o.h / 4 - 0.02]], 0.035, -0.024); }
  const m = (H.z1 - H.z0) / 2; k.paint(tint(CREAM, 0xc9bb98)).letters('BELLWETHER', 0.4, m, 8.14, 0.035, { weight: 0.062, track: 0.16 }).letters('HALL', 0.66, m, 7.22, 0.035, { weight: 0.105, track: 0.42 });
  k.paint(tint(P.dark, 0x2f2622)); k.push().move(m, 9.12, 0.035).pitch(HALF).lathe([[0.2, 0], [0.001, 0.0004]], 14, 0, 0, 0, { caps: false }).pop(); k.paint(CREAM).push().move(m, 9.12, 0.03).torus(0.225, 0.035, 0, 0, 0, 16, 4).pop();
}

function roof(k: Kit, CREAM: Paint, kept: number, worn: number) {
  const ox = 0.5, xs = [H.x0 - ox, 227.6, 235.6, H.x1 + ox], up = 0.13, n = H.z0 - 0.46, s = H.z1 + 0.02, low = H.eave + up - 0.46 * pitch, r = (x: number) => H.ridge + up - sit(x), odd = tint(SLATE, 0x6f6a66), sl = { sheet: 0.95, odd, odds: 0.1 + worn * 0.25, thick: 0.1, edge: tint(SLATE, 0x45474b), under: tint(P.timber, 0x6d5a48), lift: 0.008 };
  for (let i = 0; i < 3; i++) { const [a, b] = [xs[i], xs[i + 1]]; slope(k, SLATE, [b, low, n], [a, low, n], [a, r(a), H.mid], [b, r(b), H.mid], sl); slope(k, SLATE, [a, H.eave + up - 0.02 * pitch, s], [b, H.eave + up - 0.02 * pitch, s], [b, r(b), H.mid], [a, r(a), H.mid], sl); k.paint(LEAD).skin([b, a].map(x => [[0.17, -0.075], [0.03, 0.035], [-0.03, 0.035], [-0.17, -0.075]].map(([z, y]): V3 => [x, r(x) + y, H.mid - z])), { closed: false }); }
  // Lean-to in tin, with a mended seam.
  const ly = (z: number) => H.lean + 0.1 + (H.low - H.lean) * (z - H.z1) / (H.z2 - H.z1); slope(k, tint(P.iron9, 0x6f7a78), [H.x0 - 0.3, ly(H.z2 + 0.4), H.z2 + 0.4], [H.x1 + 0.3, ly(H.z2 + 0.4), H.z2 + 0.4], [H.x1 + 0.3, ly(H.z1), H.z1], [H.x0 - 0.3, ly(H.z1), H.z1], { sheet: 1.05, odd: P.ironRed, odds: 0.12 + worn * 0.3, thick: 0.07, edge: CREAM });
  // Boards under the overhang, so the lamps stay in and the swallows out.
  k.paint(tint(P.timber, 0x75614c)); const lo = H.low - 0.1, hi = H.lean - 0.1, e = H.z2 + 0.4, under = (x0: number, u: number, x1: number, v: number) => k.quad([x0, hi + u, H.z1], [x1, hi + v, H.z1], [x1, lo + v, H.z2], [x0, lo + u, H.z2]); k.quad([H.x0 - 0.3, lo, H.z2 - 0.02], [H.x1 + 0.3, lo, H.z2 - 0.02], [H.x1 + 0.3, lo + 0.005, e - 0.004], [H.x0 - 0.3, lo + 0.005, e - 0.004]); under(H.x0 - 0.296, 0.15, H.x0 + 0.01, 0); under(H.x1 - 0.01, 0, H.x1 + 0.296, 0.15);
  k.paint(tint(P.oxblood, 0x5c332e)).quad([H.x0, H.lean, H.z1 + 0.01], [H.x1, H.lean, H.z1 + 0.01], [H.x1, H.eave + 0.06, H.z1 + 0.01], [H.x0, H.eave + 0.06, H.z1 + 0.01]);
  // Barge boards, with the drip point the wood wants anyway.
  for (const x of [H.x0 - ox + 0.02, H.x1 + ox - 0.02]) { const e = r(x) - 0.1; k.paint(CREAM).beam([x, low - 0.12, n], [x, e - 0.02, H.mid], 0.05, 0.24).beam([x, H.eave - 0.05, s], [x, e - 0.02, H.mid], 0.05, 0.24).box(0.07, 0.75, 0.13, x, e - 0.72, H.mid).lathe([[0.001, -0.14], [0.06, -0.06], [0.045, 0]], 7, x, e - 0.72, H.mid, { caps: false }); }
  k.paint(tint(P.timber, 0x55463a)).quad([H.x1, H.eave - 0.24, H.z0 - 0.008], [H.x0, H.eave - 0.24, H.z0 - 0.008], [H.x0, H.eave + 0.07, H.z0 - 0.008], [H.x1, H.eave + 0.07, H.z0 - 0.008]);
  // Rafter feet, gutter, and a downpipe into a cask. The gutter has stopped trying at one end.
  k.paint(tint(P.timber, 0x6d5a48)); for (let x = H.x0 + 0.5; x < H.x1; x += 1.12) k.beam([x, low - 0.13, n + 0.04], [x, low - 0.13 + 0.44 * pitch, H.z0], 0.06, 0.1);
  const drop = worn > 0.35 ? 0.16 : 0.02, half: V2[] = [[0.065, 0.02], [0.05, -0.04], [0, -0.062], [-0.05, -0.04], [-0.065, 0.02]]; k.paint(tint(P.iron, 0x4d504f)); for (const [a, b, da, db] of [[H.x0 - 0.35, 229, 0, 0.03], [229.02, 237, 0.03, 0.05], [237.02, H.x1 + 0.4, 0.05, 0.05 + drop]]) { const sect = (x: number, d: number) => half.map(([z, y]): V3 => [x, low - 0.03 - d + y, n - 0.06 + z]); k.skin([sect(b, db), sect(a, da)].map(q => [...q].reverse()), { closed: false }); k.skin([sect(b, db), sect(a, da)], { closed: false }); }
  k.tube([[H.x0 - 0.2, low - 0.08, n - 0.06], [H.x0 - 0.18, low - 0.3, n + 0.05], [H.x0 + 0.14, low - 0.62, H.z0 - 0.09], [H.x0 + 0.14, 3.2, H.z0 - 0.09], [H.x0 - 0.1, 2.98, H.z0 - 0.4]], 0.04, 6, false);
  // Slates that left. The laths look out.
  if (kept < 0.75) for (const [x, t] of [[229.8, 0.35], [236.4, 0.7], [237.1, 0.62], [224.6, 0.8]].slice(0, Math.ceil(worn * 5))) { const z = n + (H.mid - n) * t, y = low + (r(x) - low) * t, q = (dx: number, dz: number): V3 => [x + dx, y + dz * (r(x) - low) / (H.mid - n) + 0.03, z + dz]; k.paint(tint(P.dark, 0x3a322c)).quad(q(0.32, 0), q(0, 0), q(0, 0.34), q(0.32, 0.34)); k.paint(P.pale).quad(q(0.32, 0.14), q(0, 0.14), q(0, 0.19), q(0.32, 0.19)); }
  k.paint(tint(P.brick, 0x7a4c3e)).box(0.62, 1.7, 0.5, 224.9, 5.4, H.z1 + 0.9); k.paint(tint(P.brick, 0x8f8478)).box(0.74, 0.1, 0.62, 224.9, 7.1, H.z1 + 0.9); k.paint(tint(P.brick, 0x9c5f42)).lathe([[0.13, 0], [0.11, 0.34]], 9, 224.9, 7.2, H.z1 + 0.9, { caps: false });
}
function cote(k: Kit, CREAM: Paint, OX: Paint) {
  // The bell went to a boat. The horn is for bingo and for fog.
  k.push().move(H.x0 + 2.3, H.ridge - 0.42, H.mid); const w = 0.52; k.paint(OX).box(w * 2, 0.75, w * 2, 0, 0, 0, { bottom: true }); k.paint(CREAM).box(w * 2 + 0.16, 0.07, w * 2 + 0.16, 0, 0.75, 0); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(0.13, 0.95, 0.13, x * (w - 0.05), 0.82, z * (w - 0.05), { bottom: true, top: true }); k.box(w * 2 + 0.14, 0.11, w * 2 + 0.14, 0, 1.77, 0);
  k.paint(tint(OX, 0x5f2d25)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.push().move(0, 0.93 + i * 0.2, s * (w - 0.06)).pitch(s * 0.6).box(w * 2 - 0.2, 0.02, 0.17).pop(); const c = w + 0.24, e = 1.9, t = 2.72; k.paint(SLATE); const q: V3[] = [[-c, e, c], [c, e, c], [c, e, -c], [-c, e, -c]]; for (let i = 0; i < 4; i++) k.tri(q[i], q[(i + 1) % 4], [0, t, 0]); k.paint(CREAM).quad(q[3], q[2], q[1], q[0]);
  k.paint(tint(P.alloy, 0x9aa09c)).push().move(-0.12, 1.28, 0).roll(HALF).lathe([[0.05, -0.12], [0.06, 0.1], [0.14, 0.34], [0.31, 0.52], [0.32, 0.54]], 14, 0, 0, 0, { caps: false }).lathe([[0.3, 0.53], [0.13, 0.33], [0.03, 0.12]], 14, 0, 0, 0, { caps: false }).pop(); k.paint(P.iron).beam([0.05, 0.84, 0], [0.05, 1.28, 0], 0.05);
  // Vane: a quaver on an arrow. It points at whoever is flat.
  k.paint(P.iron).beam([0, t - 0.05, 0], [0, t + 0.95, 0], 0.026); k.push().move(0, t + 0.72, 0).turn(1.15).beam([-0.55, 0, 0], [0.5, 0, 0], 0.02).tri([0.5, 0.09, 0.004], [0.5, -0.09, 0.004], [0.7, 0, 0.004]).tri([0.5, -0.09, -0.004], [0.5, 0.09, -0.004], [0.7, 0, -0.004]).beam([0.06, 0.02, 0], [0.06, 0.62, 0], 0.024); k.push().move(-0.05, 0.1, 0).roll(0.3).ball(0.13, 0.09, 0.02, 0, 0, 0, 10, 5).pop(); k.sheet([0.06, 0.62, 0], [0.07, 0.5, 0], [0.27, 0.33, 0], [0.25, 0.42, 0]).sheet([0.25, 0.42, 0], [0.27, 0.33, 0], [0.24, 0.18, 0], [0.22, 0.2, 0]); k.pop().pop();
}

function outside(k: Kit, kept: number, dark: boolean) {
  // Under the windows: a cask, a pew nobody claimed, two bicycles and the bins.
  k.push().move(H.x0 - 0.12, Y, H.z0 - 0.52); k.paint(tint(P.timber, 0x6f5540)).lathe([[0.26, 0], [0.31, 0.22], [0.325, 0.45], [0.31, 0.68], [0.27, 0.88]], 13, 0, 0, 0, { flat: true, caps: false }); k.paint(P.rust); for (const [y, r] of [[0.14, 0.298], [0.45, 0.331], [0.74, 0.303]]) k.lathe([[r, -0.022], [r, 0.022]], 13, 0, y, 0, { caps: false }); k.paint({ c: 0x2c3b3c, m: M.glass }).lathe([[0.275, 0.8], [0.001, 0.8]], 12, 0, 0, 0, { caps: false }); k.paint(tint(P.sage, 0x7f8f78)).push().move(0.16, 0.8, 0.05).lathe([[0.06, 0], [0.075, 0.13]], 9, 0, 0, 0, { caps: false }).pop().pop();
  k.push().move(230.0, Y, H.z0 - 0.42).turn(Math.PI); k.paint(tint(P.timber, 0x6a4a32)).box(2.3, 0.045, 0.36, 0, 0.42, 0.02).box(2.3, 0.4, 0.03, 0, 0.5, -0.19).box(2.36, 0.06, 0.07, 0, 0.9, -0.2); for (const x of [-1.15, 0.05, 1.15]) k.box(0.05, 0.44, 0.42, x, 0, 0).box(0.05, 0.5, 0.1, x, 0.42, -0.19); for (const [x, z] of [[-1.15, 0.2], [1.15, 0.2]]) k.beam([x, 0.42, z], [x, 0.68, -0.05], 0.05); k.paint(P.brass).box(0.09, 0.03, 0.004, -0.5, 0.66, -0.173); k.paint(tint(P.white, 0xd9d2c0)).lathe([[0.03, 0.443], [0.038, 0.52], [0.034, 0.52], [0.028, 0.455]], 9, 0.72, 0, 0.06, { caps: false }); k.pop();
  k.push().move(234.7, Y, H.z0 - 0.62).turn(0.12).roll(0.0); bicycle(k, tint(P.oxblood, 0x7a2f24), { basket: false, turn: 0.4 }); k.pop();
  k.push().move(239.6, Y, H.z0 - 0.42); for (const [x, c, a] of [[0, 0x6d7a72, 0.1], [0.66, 0x7f8a86, -0.14]]) { k.push().move(x, 0, 0).turn(a); k.paint(tint(P.steel, c)).lathe([[0.22, 0.02], [0.27, 0.72]], 13, 0, 0, 0, { caps: false }); k.lathe([[0.3, 0.7], [0.3, 0.73], [0.17, 0.81], [0.001, 0.82]], 13, x ? 0.05 : 0, x ? 0.02 : 0, 0, { caps: false }); k.torus(0.05, 0.01, x ? 0.05 : 0, 0.83, 0, 8, 4, Math.PI); k.pop(); } k.pop();
  // Ramp for the piano. It came in on this and will go out on this.
  const d = H.door; k.paint(tint(P.pier, 0x857561)).push().move(d.x1 + 0.85, 0, H.z0 - 0.5); k.quad([-0.8, F - 0.005, 0.42], [1.25, Y + 0.02, 0.42], [1.25, Y + 0.02, -0.42], [-0.8, F - 0.005, -0.42]).quad([-0.8, Y, -0.42], [-0.8, F, -0.42], [1.25, Y + 0.02, -0.42], [1.25, Y, -0.42]); k.paint(P.pale); for (let i = 0; i < 6; i++) { const x = -0.55 + i * 0.32; k.box(0.035, 0.014, 0.8, x, F - 0.005 - (x + 0.8) * (F - Y - 0.015) / 2.05, 0); } k.pop();
  for (let i = 0; i < 26 - kept * 18; i++) { const n = k.rand() > 0.5, x = 226 + k.rand() * 16; weed(k, n ? x : H.x0 - 0.1, Y, n ? H.z0 - 0.08 : 26 + k.rand() * 13, 0.1 + k.rand() * 0.18, 3, tint(P.leaf, 0x6a7844)); }
  // Window box, one window, one volunteer.
  const o = H.north[1], bx = (o.x0 + o.x1) / 2; k.paint(tint(P.teal, 0x4a6d68)).box(1.2, 0.17, 0.19, bx, H.sill - 0.26, H.z0 - 0.17); k.paint(P.rust); for (const s of [-0.45, 0.45]) k.beam([bx + s, H.sill - 0.42, H.z0 - 0.02], [bx + s, H.sill - 0.27, H.z0 - 0.2], 0.02); for (let i = 0; i < 6; i++) potted(k, bx - 0.48 + i * 0.19, H.sill - 0.115, H.z0 - 0.175, i % 3 === 1 ? 'herb' : 'marigold', 0.92 + 0.12 * (i % 2));
  bucket(k, H.x0 + 5.7, Y, H.z2 + 0.35, P.steel, 0.14, 0.25); k.push().move(H.x0 + 6.5, Y, H.z2 + 0.42); crate(k, 0.5, 0.3, 0.38, P.pale); k.pop(); if (!dark) k.light(H.x0 + 5, 4.3, H.z2 + 0.6, { r: 6, p: 0.5, name: 'hall.backdoor' }); gooseneck(k, H.x0 + 5, 4.6, H.z2 + 0.04, 0.4, P.riverDark, 0.13);
}
function body(k: Kit) {
  const h = 3.2, d = H.door; block(k, H.x0, H.z0, d.x0 - 0.02, H.z0, Y, h); block(k, d.x1 + 0.02, H.z0, H.x1, H.z0, Y, h); block(k, H.x0, H.z0, H.x0, H.z2, Y, h); block(k, H.x1, H.z0, H.x1, H.z2, Y, h); block(k, H.x0, H.z2, H.x1, H.z2, Y, h);
  const m = (d.x0 + d.x1) / 2; flat(k, d.x0 - 0.25, H.z0 - 0.97, d.x1 + 0.25, H.z0 - 0.56, Y + 0.15); flat(k, d.x0 - 0.1, H.z0 - 0.6, d.x1 + 0.1, H.z0 + 0.2, F); ramp(k, d.x1 + 0.05, F, H.z0 - 0.5, d.x1 + 2.1, Y, H.z0 - 0.5, 0.84);
  k.solid(0.66, 0.66, H.x0 - 0.12, H.z0 - 0.52, Y, 0.95, true).solid(2.4, 0.46, 230.0, H.z0 - 0.42, Y, 0.95).solid(1.7, 0.3, 234.7, H.z0 - 0.62, Y, 1).solid(1.4, 0.6, 239.9, H.z0 - 0.42, Y, 0.85);
  k.mark('hall.steps', m + 0.35, Y, H.z0 - 1.35, Math.PI).mark('hall.pew', 230.6, Y, H.z0 - 0.42, Math.PI, 'sit', 0.44).mark('hall.window', 230.0, Y, H.z0 - 1.0, 0, 'lean');
}
