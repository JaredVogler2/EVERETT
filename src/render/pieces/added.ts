// What people put up that was not there on the first evening: a tree by a
// gate, a ramp to a door, a bench with somebody's name on it, and the ground
// where the children go. The town says what, when and whose. This only knows
// how each of them is made, and how big a tree is after so many years.
import { M, type Kit, type Paint, type V3 } from '../kit.ts';
import { GREEN, bush, cedar, dice, heap, limb, liveOak, myrtle, tuft } from './grow.ts';
import { P } from './palette.ts';
import { hull } from './rise/river.ts';
import { HALF, TAU, card, lerp, railing, rod, tint, wide } from './rise/bits.ts';

const grown = (least: number, most: number, slow: number, years: number) => least + (most - least) * (1 - Math.exp(-years / slow));
/** Somebody planted this. `years` is all that says how big it is. */
export function planted(k: Kit, x: number, y: number, z: number, name: string, years: number, seed: number) {
  const roll = dice(seed), young = years < 3; k.at(x, y, z, 0, k => {
    if (years < 14) { k.paint(tint(P.dirt, 0x5a4a38)).lathe([[0.62, 0.0], [0.5, 0.05], [0.12, 0.07]], 14, 0, 0, 0, { caps: false }); }
    if (young) { const h = 1.05 + years * 0.35; k.paint(P.pale).cyl(0.022, h + 0.25, 0.16, -0.1, 0.02, 6); k.paint({ c: 0x6b6255, m: M.cloth }).torus(0.1, 0.012, 0.08, h * 0.72, 0.01, 10, 4); k.paint({ c: 0x6f6152, m: M.leaf, v: 1 }); limb(k, [[0, -0.05, 0], [0.02, h * 0.5, 0.01], [0.0, h, 0.03]], [0.016, 0.012, 0.006], 5, { tile: 0.8 }); heap(k, 0, h * 0.86, 0, 0.2 + years * 0.06, 0.26 + years * 0.08, 0.2 + years * 0.06, { ...GREEN.shrub, c: 0x5a7040 }, { n: 9 + years * 3, size: 0.17 }); return; }
    if (name === 'a live oak') { const h = grown(1.8, 9.5, 20, years); if (h < 4.6) { myrtle(k, 0, 0, 0, { h, r: h * 0.5, seed, stems: 1, leaf: 0x415030, fine: 1.2 }); } else /* Somebody has kept the road and the front door open under it. */ liveOak(k, 0, 0, 0, { r: h * 0.66, h: h * 0.92, low: 0.46, fork: Math.min(2.6, h * 0.3), clear: p => p[1] > Math.min(3.9, h * 0.42), girth: 0.05 * h, seed, moss: Math.min(0.6, (years - 12) / 40) }); return; }
    if (name === 'a red cedar') { cedar(k, 0, 0, 0, grown(1.2, 9, 15, years), seed); return; }
    if (name === 'a crape myrtle') { const h = grown(1.4, 6.2, 8, years); myrtle(k, 0, 0, 0, { h, r: h * 0.4, seed, stems: 4, leaf: 0x566b3e, fine: 1.4 }); return; }
    if (name === 'a pecan') { const h = grown(1.6, 15, 20, years); myrtle(k, 0, 0, 0, { h, r: h * 0.36, seed, stems: 1, leaf: 0x56693c, fine: 1.2 }); return; }
    if (name === 'a fig') { const h = grown(1.1, 4.4, 7, years); myrtle(k, 0, 0, 0, { h, r: h * 0.58, seed, stems: 5, leaf: 0x58713f, fine: 1.4 }); return; }
    if (name === 'a loquat') { const h = grown(1.3, 5.6, 8, years); myrtle(k, 0, 0, 0, { h, r: h * 0.44, seed, stems: 2, leaf: 0x3d5230, fine: 1.7 }); for (let i = 0; i < Math.min(26, years * 2); i++) { const a = roll() * TAU, q = h * 0.42 * (0.5 + 0.45 * roll()); k.paint({ c: 0xd99a3c, m: M.paint, vary: 0.08 }).ball(0.024, 0.03, 0.024, Math.cos(a) * q, h * (0.56 + 0.34 * roll()), Math.sin(a) * q, 7, 5); } return; }
    if (name === 'a lemon') { const h = grown(1.0, 3.2, 6, years), r = h * 0.44; bush(k, 0, h * 0.28, 0, { r, h: h * 0.72, seed, leaf: { ...GREEN.shrub, c: 0x4f6a34 }, stems: false }); k.paint({ c: 0x746755, m: M.leaf, v: 1 }); limb(k, [[0, -0.05, 0], [0.03, h * 0.3, 0.02], [0, h * 0.6, 0]], [0.05, 0.04, 0.02], 6, { tile: 0.8 }); for (let i = 0; i < Math.min(22, 4 + years); i++) { const a = roll() * TAU, u = roll(); k.paint({ c: 0xe0bf3e, m: M.paint, vary: 0.05 }).ball(0.034, 0.044, 0.034, Math.cos(a) * r * (0.92 - 0.25 * u), h * (0.42 + 0.44 * u), Math.sin(a) * r * (0.92 - 0.25 * u), 8, 6); } return; }
    const h = grown(0.8, 3.6, 11, years); bush(k, 0, 0, 0, { r: h * 0.44, h, seed, leaf: { ...GREEN.shrub, c: 0x36502c }, bloom: 0xc24d63, much: 26 });
  });
}
/** From the door, along the wall, to the ground. The long boards are cut to fit the lot. */
export function ramp(k: Kit, x: number, y: number, z: number, ry: number, drop: number, side: 1 | -1, years: number, run = drop * 9) {
  const L = Math.max(1.6, run), W = 1.15, wood = years < 3 ? tint(P.pale, 0xb99a6e) : years < 12 ? tint(P.deck, 0x8f7c66) : tint(P.pier, 0x857a6b); k.at(x, y, z, ry, k => {
    k.paint(wood); k.boards(W + 0.25, W, 0, -0.02, W / 2 + 0.03, { board: 0.14, thick: 0.035 }); const s = side, x0 = s * (W / 2 + 0.12), n = Math.round(L / 0.145), at = (t: number): V3 => [x0 + s * L * t, -0.02 - drop * t, W / 2 + 0.03];
    for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 0.94) / n); k.quad(...(s > 0 ? [[a[0], a[1], W + 0.03], [b[0], b[1], W + 0.03], [b[0], b[1], 0.03], [a[0], a[1], 0.03]] : [[b[0], b[1], W + 0.03], [a[0], a[1], W + 0.03], [a[0], a[1], 0.03], [b[0], b[1], 0.03]]) as [V3, V3, V3, V3]); }
    for (const q of [0.06, W]) k.beam([x0, -0.13, q], [x0 + s * L, -0.13 - drop + 0.06, q], 0.045, 0.17); for (let i = 0; i <= Math.ceil(L / 1.3); i++) { const t = Math.min(1, i * 1.3 / L), p = at(t); for (const q of [0.05, W + 0.01]) { k.box(0.08, 0.94 + (drop * (1 - t)), 0.08, p[0], -drop - 0.03, q, { bottom: true }); } }
    k.paint(tint(P.white, 0xd3cbb6)); for (const q of [0.05, W + 0.01]) for (const h of [0.52, 0.9]) k.beam([x0, h - 0.02, q], [x0 + s * L, h - 0.02 - drop, q], 0.05, h > 0.6 ? 0.075 : 0.045); railing(k, [-s * (W / 2 + 0.1), -0.02, 0.05], [-s * (W / 2 + 0.1), -0.02, W + 0.05], tint(P.white, 0xd3cbb6), { h: 0.9, bal: 0.2, ends: false, every: 9 });
    const mid = at(0.5); k.at(mid[0], 0, mid[2], 0, k => k.floor(L, W, 0, s > 0 ? -0.02 : -0.02 - drop, 0, s > 0 ? -0.02 - drop : -0.02)); k.floor(W + 0.25, W, 0, -0.02, W / 2 + .03);
  });
}
/** A bench by the water, and whose it is, on a plate the size of a hand. Faces along +z from where it stands. */
export function remembered(k: Kit, x: number, y: number, z: number, ry: number, name: string, years: number) {
  const wood = years < 2 ? tint(P.pale, 0xb8905c) : years < 9 ? tint(P.deck, 0x93795c) : tint(P.pier, 0x8a8071); k.at(x, y, z, ry, k => {
    k.paint(tint(P.iron, 0x2f3a38)); for (const s of [-0.72, 0.72]) { k.beam([s, 0, 0.2], [s, 0.42, 0.17], 0.045, 0.05).beam([s, 0, -0.28], [s, 0.43, -0.17], 0.045, 0.05).beam([s, 0.42, 0.2], [s, 0.4, -0.2], 0.045, 0.05).beam([s, 0.4, -0.18], [s, 0.88, -0.3], 0.04, 0.045).beam([s, 0.63, 0.2], [s, 0.63, -0.24], 0.05, 0.03).beam([s, 0.42, 0.19], [s, 0.63, 0.19], 0.035, 0.04); }
    k.paint(wood); for (let i = 0; i < 5; i++) k.box(1.72, 0.028, 0.078, 0, 0.44 - (i === 0 ? 0.008 : 0) - i * 0.004, 0.17 - i * 0.088); for (const [h, d] of [[0.56, -0.215], [0.67, -0.243], [0.78, -0.27]] as const) { k.push().move(0, h, d).pitch(-0.24); k.box(1.72, 0.09, 0.024, 0, -0.045, 0); k.pop(); }
    const s = Math.min(0.036, 0.3 / Math.max(1, wide(name))); k.push().move(0, 0.68, -0.226).pitch(-0.24); k.paint(tint(P.brass, 0xb08a45)).box(0.36, 0.07, 0.004, 0, -0.035, 0); k.paint({ c: 0x2a2114, m: M.paint, vary: 0 }).letters(name.toUpperCase(), s, 0, -s * 0.45, 0.0025, { weight: s * 0.14, track: 0.12 }); for (const u of [-0.165, 0.165]) card(k, u - 0.005, -0.005, u + 0.005, 0.005, 0.0024); k.pop(); k.solid(1.8, 0.62, 0, 0, 0, 0.9);
  });
}
/** Two lines rather than one that cannot be read. */
export function board(k: Kit, x: number, y: number, z: number, ry: number, text: string, ground: Paint, years: number) {
  const words = text.split(' '), all = text.length; let a = '', b = ''; if (all < 17) a = text; else for (const w of words) if (!b && (a + ' ' + w).length <= Math.ceil(all / 2) + 3) a = a ? a + ' ' + w : w; else b = b ? b + ' ' + w : w; const lines = b ? [a, b] : [a], s = 0.105, w = Math.max(...lines.map(l => wide(l))) * s * 1.12 + 0.22, h = lines.length * 0.175 + 0.12;
  k.at(x, y, z, ry, k => { k.paint(tint(P.pier, 0x7d7060)); for (const u of [-w / 2 + 0.12, w / 2 - 0.12]) k.box(0.085, 1.0 + h, 0.085, u, -0.05, -0.06, { bottom: true }); k.roll(years > 8 ? 0.018 : 0).paint(ground).box(w, h, 0.032, 0, 0.98, 0); const c = (ground.c >> 16 & 255) * 0.3 + (ground.c >> 8 & 255) * 0.59 + (ground.c & 255) * 0.11 > 118 ? 0x2b3236 : 0xe9dfc4; k.paint({ c, m: M.paint, vary: 0.02 }); lines.forEach((l, i) => k.letters(l, s, 0, 0.98 + h - 0.06 - (i + 1) * 0.175 + 0.045, 0.0185, { weight: s * 0.16, track: 0.12, hand: 0.03 })); });
}
/** A frame, and `n` swings on it, one of them longer than it ought to be. Along x, swinging along z. */
export function swings(k: Kit, x: number, y: number, z: number, ry: number, n: number, paint: Paint, years: number) {
  const gap = 1.35, half = (n * gap + 0.5) / 2, H = 2.75; k.at(x, y, z, ry, k => {
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * gap, r = 0.32 + Math.min(0.35, years * 0.04); k.paint({ c: 0x8f7d61, m: M.ground, v: 0, vary: 0.03 }).push().move(u, 0.012, 0).size(1, 1, 2.1); k.fan(Array.from({ length: 14 }, (_, j): V3 => { const a = -j / 14 * TAU; return [Math.cos(a) * r, 0, Math.sin(a) * r]; })); k.pop(); }
    k.paint(paint); for (const s of [-1, 1]) { for (const d of [-1, 1]) k.beam([s * (half + 0.28), 0, d * 1.05], [s * half, H, d * 0.03], 0.11); k.beam([s * (half + 0.2), 0.78, -0.75], [s * (half + 0.2), 0.78, 0.75], 0.07); k.solid(0.4, 2.2, s * (half + 0.2), 0, 0, 2); } k.beam([-half - 0.25, H, 0], [half + 0.25, H, 0], 0.12, 0.15);
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * gap, long = i === 0, seat = long ? 0.36 : 0.5, sway = (i % 2 ? -1 : 1) * 0.09; k.paint(P.iron); for (const e of [-0.24, 0.24]) k.torus(0.03, 0.008, u + e, H - 0.1, 0, 8, 4); k.paint(P.rope); for (const e of [-0.24, 0.24]) k.tube([[u + e, H - 0.12, 0], [u + e, (H + seat) / 2, sway * 0.55], [u + e * 0.98, seat - 0.05, sway]], 0.013, 5, false); k.paint(years < 4 ? tint(P.pale, 0xb8905c) : P.deck).box(0.56, 0.032, 0.2, u, seat, sway); }
  });
}
/** A launch that will not go out again, let down on its keel for climbing on: every rib a rung, and a wheel at the end that steers it. Bow along +x. */
export function ribs(k: Kit, x: number, y: number, z: number, ry: number, years: number) {
  const L = 5.6, N = 8, bare = tint(P.pier, 0x8c8172), C = [tint(P.teal, 0x5f8683, { m: M.wood, v: 1 }), tint(P.oxblood, 0x86463a, { m: M.wood, v: 1 }), tint(P.mustard, 0xc09a4c, { m: M.wood, v: 1 })]; k.at(x, y, z, ry, k => {
    k.paint({ c: 0xb7a680, m: M.ground, v: 3, vary: 0.03 }); k.fan(Array.from({ length: 22 }, (_, j): V3 => { const a = -j / 22 * TAU, w = 1 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); return [Math.cos(a) * (L / 2 + 0.95) * w, 0.016, Math.sin(a) * 2.35 * w]; }));
    k.paint(bare).beam([-L / 2, 0.1, 0], [L / 2 - 0.2, 0.1, 0], 0.16, 0.2); k.tube([[L / 2 - 0.35, 0.1, 0], [L / 2 + 0.15, 0.5, 0], [L / 2 + 0.42, 1.25, 0], [L / 2 + 0.5, 1.75, 0]], 0.075, 7);
    const wide = (t: number) => 1.32 * Math.sin(Math.PI * (0.2 + 0.72 * (1 - t))) ** 0.7 * (t > 0.82 ? 1 - (t - 0.82) * 2.2 : 1), high = (t: number) => 1.12 + 0.5 * t * t, rib = (t: number, s: number, u: number): V3 => { const w = wide(t), h = high(t); return [lerp(-L / 2 + 0.2, L / 2 - 0.15, t), 0.12 + h * (1 - Math.cos(u * HALF * 1.08)) * 0.94, s * w * Math.sin(u * HALF * 1.02)]; };
    for (let i = 0; i < N; i++) { const t = i / (N - 1) * 0.96; k.paint(years > 20 && i % 3 === 1 ? bare : C[i % 3]); for (const s of [-1, 1]) k.tube([0, 0.2, 0.42, 0.64, 0.84, 1].map(u => rib(t, s, u)), 0.05, 6); }
    k.paint(tint(P.white, 0xd8d0bb, { v: 1 })); for (const s of [-1, 1]) for (const u of [0.98, 0.66]) k.tube(Array.from({ length: 9 }, (_, i) => rib(i / 8 * 0.96, s, u)), u > 0.8 ? 0.045 : 0.034, 6);
    // Rope between two of the ribs, for whoever is not big enough for the ribs.
    k.paint(P.rope); const at = (a: number, u: number) => rib(lerp(0.28, 0.55, a), 1, u); for (let i = 0; i <= 5; i++) rod(k, at(i / 5, 0.3), at(i / 5, 0.98), 0.011, 4); for (let j = 1; j < 6; j++) { const u = lerp(0.3, 0.98, j / 6); rod(k, at(0, u), at(1, u), 0.011, 4); }
    k.paint(years < 5 ? tint(P.pale, 0xb8986a) : P.deck); k.boards(1.15, 1.7, -L / 2 + 0.72, 0.55, 0, { board: 0.14, thick: 0.035 }); k.paint(bare).box(0.09, 0.95, 0.09, -L / 2 + 1.02, 0.55, 0); k.paint(P.iron).push().move(-L / 2 + 0.98, 1.42, 0).turn(-HALF).pitch(-0.35).torus(0.22, 0.017, 0, 0, 0, 18, 6); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.4; rod(k, [0, 0, 0], [Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0], 0.012, 4); } k.pop(); k.solid(L, 2.2, 0, 0, 0, 1.2);
  });
}
/** A boat laid up for the winter: blocks under the keel, props at the bilge, and a sheet over all of it. Bow along +x. */
export function laidUp(k: Kit, x: number, y: number, z: number, ry: number, L: number, seed: number) {
  const roll = dice(seed), skin = [tint(P.white, 0xcfd0c6, { v: 1 }), tint(P.teal, 0x4f7672, { v: 1 }), tint(P.navy, 0x33465a, { v: 1 }), tint(P.oxblood, 0x7d3c32, { v: 1 })][seed % 4], sheet: Paint = { c: [0x6f7f6e, 0x4e6f86, 0x8c8672][seed % 3], m: M.cloth, v: 3, vary: 0.05 }, B = L * 0.31; k.at(x, y, z, ry, k => {
    k.paint(tint(P.pier, 0x7c6f5e)); for (const u of [-0.3, 0, 0.3]) for (let i = 0; i < 2; i++) k.box(i ? 0.2 : 0.7, 0.16, i ? 0.7 : 0.2, u * L, i * 0.16, 0); for (const u of [-0.24, 0.16]) for (const s of [-1, 1]) k.beam([u * L, 0, s * (B * 0.62)], [u * L, 0.98, s * B * 0.4], 0.08);
    k.push().move(0, 0.72, 0); hull(k, L, B, { free: 0.62, bow: 0.98, draft: 0.4, n: 10, skin, boot: tint(P.oxblood, 0x5b3a33, { v: 1 }) });
    // The sheet hangs from a pole down the middle and is tied off wherever there was something to tie it to.
    const n = 9, ring = (i: number): V3[] => { const t = i / n, u = (t - 0.5) * L * 1.03, w = B / 2 * (t < 0.45 ? lerp(0.74, 1.05, Math.sin(t / 0.45 * HALF)) : Math.max(0.1, Math.cos((t - 0.45) / 0.55 * HALF) ** 0.7 * 1.05)), top = 1.38 - 0.35 * Math.abs(t - 0.42), side = 0.62 + 0.36 * Math.max(0, (t - 0.35) / 0.65) ** 2, d = 0.05 * Math.sin(i * 2.1 + seed); return [[u, side - 0.28 + d, -w], [u, side + 0.05, -w * 1.01], [u, (top + side) / 2 - 0.05, -w * 0.52], [u, top, 0], [u, (top + side) / 2 - 0.05, w * 0.52], [u, side + 0.05, w * 1.01], [u, side - 0.28 - d, w]]; };
    k.paint(sheet).skin(Array.from({ length: n + 1 }, (_, i) => ring(i)), { closed: false }); k.paint(P.rope); for (let i = 1; i < n; i += 2) { const r = ring(i); for (const e of [0, 6]) k.sag(r[e], [r[e][0] + 0.1 * (roll() - 0.5), 0.08, r[e][2] * 0.55], 0.04, 0.007, 3, 3); } k.pop(); k.solid(L, B, 0, 0, 0, 2.2);
  });
}
/** The same ground from out on the water: enough of it to be the same ground. */
export function playgroundFar(k: Kit, x: number, y: number, z: number, h: { a?: [string, number, string?, number?][] }) {
  const has = (what: string) => h.a?.find(a => a[0] === what), r = has('ribs'), s = has('swings'), t = has('tree');
  if (r) for (let i = 0; i < 7; i++) { const u = i / 6, w = 1.3 * Math.sin(Math.PI * (0.2 + 0.72 * (1 - u))) ** 0.7; k.paint({ c: [0x5f8683, 0x86463a, 0xc09a4c][i % 3], m: M.wood }); for (const e of [-1, 1]) k.beam([x + 1.35 - 2.4 + u * 4.8, y + 0.15, z + 0.7 + e * w * 0.5], [x + 1.35 - 2.4 + u * 4.8, y + 1.25 + 0.4 * u, z + 0.7 + e * w], 0.1); }
  if (s) { k.paint({ c: 0x35594f, m: M.wood }); for (const e of [-1, 1]) for (const d of [-1, 1]) k.beam([x - 3.35 + d, y, z + 0.9 + e * 1.5], [x - 3.35, y + 2.75, z + 0.9 + e * 1.4], 0.12); k.beam([x - 3.35, y + 2.75, z - 0.7], [x - 3.35, y + 2.75, z + 2.5], 0.14); }
  if (t && t[1] >= 3) planted(k, x + 3.7, y, z - 1.85, t[2] ?? '', t[1], 77);
}
/** Ground that children have had for so many years. The plot is 9 by 6.4, its near side along -z. */
export function playground(k: Kit, x: number, y: number, z: number, ry: number, h: { a?: [string, number, string?, number?][]; s?: string; c?: string; f?: number }, ground: Paint) {
  const has = (what: string) => h.a?.find(a => a[0] === what); k.at(x, y, z, ry, k => {
    const s = has('swings'), r = has('ribs'), t = has('tree'); const years = Math.max(...(h.a ?? []).map(a => a[1]), 0);
    if (r) ribs(k, 1.35, 0, 0.7, 0.16, r[1]); if (s) swings(k, -3.35, 0, 0.9, HALF - 0.08, Math.max(1, Math.min(3, s[3] ?? 1)), tint(P.river, 0x35594f, { m: M.wood, v: 1 }), s[1]); if (t) planted(k, 3.7, 0, -1.85, t[2] ?? '', t[1], 77);
    if (h.s) board(k, -0.9, 0, -2.75, Math.PI, h.s, ground, h.f ?? years); for (const [i, u] of [-2.1, 0.2, 2.6, 4.2].entries()) tuft(k, u, 0, 2.7 - (i % 2) * 0.3, 0.24, 2, GREEN.weed);
  });
}
