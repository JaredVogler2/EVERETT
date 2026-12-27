// Everything on this side that grows, and two animals that hardly move.
import type { Kit, Paint, V2, V3 } from '../../kit.ts';
import { M } from '../../kit.ts';
import { GREEN, bananas, beard, bush, heap, liveOak, sabal, tuft } from '../grow.ts';
import { P } from '../palette.ts';
import { TAU, clamp, lerp, mix, patch, pipe, tint } from './bits.ts';

export const BARK: Paint = { c: 0x5d5148, m: M.wood, vary: 0.08 };

/** A leaf from its stalk to its tip, seen from both sides. */
export function blade(k: Kit, a: V3, tip: V3, w: number, side: V3 = [1, 0, 0]) {
  const m: V3 = [lerp(a[0], tip[0], 0.45), lerp(a[1], tip[1], 0.55), lerp(a[2], tip[2], 0.45)], s: V3 = [side[0] * w / 2, side[1] * w / 2, side[2] * w / 2];
  k.sheet(a, [m[0] + s[0], m[1] + s[1], m[2] + s[2]], tip, [m[0] - s[0], m[1] - s[1], m[2] - s[2]]);
}
/** Whatever comes up where nobody treads. */
export function weed(k: Kit, x: number, y: number, z: number, h: number, n = 3, paint: Paint = P.leaf) { tuft(k, x, y, z, h * 1.15, h > 0.3 && n > 2 ? 3 : 2, { ...GREEN.weed, c: paint === P.leaf ? GREEN.weed.c : paint.c }, h * 1.15); }
const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** The greens these pieces were first painted in were for solid leaves. A picture of leaves has its own shade in it, and wants a lighter one. */
const leafy = (p: Paint): Paint => ({ ...GREEN.shrub, c: mix(p.c, 0x56693f, 0.38), wind: p.wind ?? 0.2 });
/** One clump of foliage. */
export function lump(k: Kit, x: number, y: number, z: number, rx: number, ry: number, rz: number, paint: Paint, leaves = 14, size = 0.4, _seg = 5) { heap(k, x, y, z, rx, ry, rz, leafy(paint), { n: Math.max(5, Math.round(leaves * 0.6)), size: Math.max(size * 1.5, Math.min(rx, rz) * 0.95) }); }
/** A shelf of leaves with air in it. Thickest underneath, where people are. */
export function spray(k: Kit, x: number, y: number, z: number, rx: number, ry: number, rz: number, paint: Paint, n: number, size: number, _hearts = 7) { heap(k, x, y, z, rx, ry, rz, leafy(paint), { n: Math.max(5, Math.round(n * 0.5)), size: Math.max(size * 1.7, Math.min(rx, rz) * 0.9), dark: 0.36 }); }
/** Gray moss, let down a few threads at a time. */
export function moss(k: Kit, x: number, y: number, z: number, l: number, w = 0.1, threads = 3) { beard(k, x, y, z, l * 1.15, w * 1.6 + 0.08, threads > 3 ? 2 : 1); }
export interface Oak { r: number; rz?: number; h: number; dome?: number; n?: number; trunk?: number; limbs?: number; leaves?: number; lean?: V2; shift?: V2; moss?: number; lump?: number; leaf?: number; seed?: number; fine?: number; /** Where it may grow. Somebody keeps it off the roofs and over the heads of people. */ keep?: (x: number, z: number, y: number) => boolean }
/** A live oak. Wider than it is high. `r` and `rz` are how far it reaches, `h` where the crown starts to close, `shift` how far the light has pulled it. */
export function oak(k: Kit, x: number, y: number, z: number, o: Oak) {
  const rx = o.r, rz = o.rz ?? rx, r = Math.max(rx, rz), dome = o.dome ?? r * 0.42, [sx, sz] = o.shift ?? [0, 0];
  return liveOak(k, x, y, z, { r, h: o.h + dome + 0.8, girth: o.trunk ?? 0.5, fork: o.h * 0.42, seed: o.seed ?? Math.round(k.rand() * 9999), moss: o.moss ?? 0.8, lean: o.lean ?? [0.2, 0], off: o.shift, fine: o.fine, clear: p => ((p[0] - sx) / rx) ** 2 + ((p[2] - sz) / rz) ** 2 < 1.12 && (!o.keep || o.keep(x + p[0], z + p[2], y + p[1])) });
}
/** Cabbage palm. `lean` is how far the crown has wandered from the foot. */
export function palm(k: Kit, x: number, y: number, z: number, h: number, lean: V2, fronds = 15, _blades = 6) { k.solid(0.36, 0.36, x, z, y, 2.5, true); sabal(k, x, y, z, { h, seed: Math.round(h * 100 + x), lean, fronds: Math.round(fronds * 1.6), girth: 0.18 }); }
/** Bananas. Every leaf torn by the same August. */
export function banana(k: Kit, x: number, y: number, z: number, h: number, n = 7) { k.solid(0.7, 0.7, x, z, y, 1.6, true); bananas(k, x, y, z, h, n + 1, Math.round(h * 100 + x)); }
/** Sea grape, on a frame that never decided on a trunk. */
export function seaGrape(k: Kit, x: number, y: number, z: number, h: number, spread: number, leaves = 46, toward: V2 = [0, 0]) {
  k.solid(spread * 0.9, spread * 0.9, x, z, y, 1.6, true); bush(k, x + toward[0] * 0.4, y, z + toward[1] * 0.4, { r: spread * 0.85, h, seed: Math.round(x * 7 + z), size: 0.62, leaf: { ...GREEN.shrub, c: 0x526640 }, n: Math.round(leaves * 1.2) });
}
const HALFPI = Math.PI / 2;
/** Something climbing: leaves over a dark bed, a few white stars in them. Runs along local x, faces +z, hangs over y = 0. */
export function vine(k: Kit, w: number, up: number, down: number, opt: { deep?: number; stars?: number; leaves?: number; paint?: Paint; size?: number; /** Off where it hangs over a wall it has already grown into. */ loose?: boolean } = {}) {
  const deep = opt.deep ?? 0.3, paint = opt.paint ?? tint(P.leafDark, 0x455c36), size = (opt.size ?? 0.17) * 2.6, nx = Math.max(3, Math.round(w / 0.42)), rows = 4, hang = Array.from({ length: nx + 1 }, (_, i) => down * (0.45 + 0.4 * Math.abs(Math.sin(i * 1.9 + w)) + k.rand() * 0.3) * (i === 0 || i === nx ? 0.35 : 1)), top = hang.map((_, i) => up * (0.6 + k.rand() * 0.5) * (i === 0 || i === nx ? 0.5 : 1)), swell = [0.12, 0.8, 1, 0.1];
  const G = Array.from({ length: rows }, (_, j) => Array.from({ length: nx + 1 }, (_, i): V3 => { const t = j / (rows - 1), y = lerp(-hang[i], top[i], t); return [(i / nx - 0.5) * w + (k.rand() - 0.5) * 0.12, y, (j === rows - 1 ? -0.16 : 0) + deep * swell[j] * (0.66 + 0.5 * k.rand())]; }));
  k.paint(tint(paint, mix(paint.c, 0x10170c, 0.72), { wind: 0, vary: 0.03 })).skin(G.map(r => r.map(([x, y, z]): V3 => [x * 0.94, y * 0.82, z * 0.6])), { closed: false });
  const at = (u: number, v: number): V3 => { const i = Math.min(nx - 1, Math.floor(u * nx)), j = Math.min(rows - 2, Math.floor(v * (rows - 1))), f = u * nx - i, g = v * (rows - 1) - j, a = G[j][i], b = G[j][i + 1], c = G[j + 1][i + 1], d = G[j + 1][i]; return [0, 1, 2].map(q => lerp(lerp(a[q], b[q], f), lerp(d[q], c[q], f), g)) as unknown as V3; };
  const n = Math.max(6, Math.round((opt.leaves ?? 60) * 0.42)), leaf: Paint = { ...GREEN.shrub, c: mix(paint.c, 0x6f8a55, 0.36), wind: 0.18 }, stars = opt.stars ?? 24; let star = 0;
  for (let i = 0; i < n; i++) {
    const u = (i * 0.61803 + 0.13) % 1, rim = i % 3 === 0, v = rim ? 0.02 + k.rand() * 0.1 : 0.1 + k.rand() * 0.88, p = at(u, v), out = norm([(k.rand() - 0.5) * 0.8, (v - 0.4) * 1.3, 1]), g = -HALFPI + (k.rand() - 0.5) * (rim ? 1.3 : 3), d0: V3 = [Math.cos(g), Math.sin(g), 0.12 + 0.3 * k.rand()], q = d0[0] * out[0] + d0[1] * out[1] + d0[2] * out[2], d = norm([d0[0] - out[0] * q * 0.7, d0[1] - out[1] * q * 0.7, d0[2] - out[2] * q * 0.7]), s = norm([d[1] * out[2] - d[2] * out[1], d[2] * out[0] - d[0] * out[2], d[0] * out[1] - d[1] * out[0]]), l = size * (0.75 + k.rand() * 0.55);
    k.paint(leaf).spray([p[0] - d[0] * l * 0.4, p[1] - d[1] * l * 0.4, p[2] + 0.02 - d[2] * l * 0.4], d, s, l, l, { out, dim: 0.5 + 0.25 * v, tip: 0.72 + 0.28 * v, droop: 0.1, rows: 1, still: true, flip: k.rand() < 0.5 });
    if (star < stars && !rim) { const e = l * 0.7; star += 5; k.paint({ ...GREEN.bloom, c: 0xe9e4d2 }).spray([p[0] - d[0] * e * 0.4, p[1] - d[1] * e * 0.4, p[2] + 0.07 - d[2] * e * 0.4], d, s, e, e, { out, dim: 0.8, tip: 1, rows: 1, still: true, flip: k.rand() < 0.5 }); }
  }
  // The ones that are still looking for something to hold.
  if (opt.loose !== false) for (let i = 0; i < Math.round(w * 1.4); i++) { const p = at(k.rand(), 0.03), l = 0.3 + k.rand() * 0.4, a = k.rand(); k.paint(leaf).spray([p[0], p[1] + 0.08, p[2] + 0.02], norm([(k.rand() - 0.5) * 0.4, -1, 0.1]), [1, 0, 0], l, 0.16, { out: norm([0, 0.3, 1]), dim: 0.7, rows: 2, still: true, u: [0.2 + a * 0.3, 0.4 + a * 0.3], root: 0.3 }); }
}
export { potted } from '../grow.ts';
export const pot = (k: Kit, x: number, y: number, z: number, r = 0.13, h = 0.2, paint: Paint = { c: 0xa0604a, m: M.stone, vary: 0.1 }) => { k.paint(paint).lathe([[r * 0.72, 0], [r * 0.96, h * 0.82], [r * 1.09, h * 0.84], [r * 1.06, h], [r * 0.9, h * 0.97]], 9, x, y, z, { caps: false }); k.paint({ c: 0x4b3b2c, m: M.ground, v: 0 }); patch(k, Array.from({ length: 7 }, (_, i): V2 => [x + Math.cos(i / 7 * TAU) * r, z - Math.sin(i / 7 * TAU) * r]), y + h * 0.9); };
/** Cordgrass, a few stems at a time. */
export function reeds(k: Kit, x: number, y: number, z: number, h: number, n = 5, spread = 0.2, paint: Paint = P.reed) {
  k.paint(paint); for (let i = 0; i < n; i++) { const a = k.rand() * TAU, c = Math.cos(a), s = Math.sin(a), l = h * (0.65 + k.rand() * 0.6), o = 0.12 + k.rand() * 0.3, px = x + c * spread * k.rand(), pz = z + s * spread * k.rand(); k.sheet([px - s * 0.022, y, pz + c * 0.022], [px + s * 0.022, y, pz - c * 0.022], [px + c * o + s * 0.004, y + l, pz + s * o], [px + c * o - s * 0.004, y + l, pz + s * o]); }
}

/** A hen with somewhere to be. Faces +z. */
export function hen(k: Kit, c = 0x8a4f2c) {
  const F: Paint = { c, m: M.cloth, vary: 0.05 }, D: Paint = { c: 0x4a2f22, m: M.cloth }, L: Paint = { c: 0xb98a3a, m: M.paint }, ring = (z: number, y: number, rx: number, ry: number): V3[] => Array.from({ length: 7 }, (_, i) => { const a = (i + 0.25) / 7 * TAU; return [rx * Math.cos(a), y + ry * Math.sin(a), z]; });
  k.paint(F).skin([ring(-0.17, 0.3, 0.02, 0.05), ring(-0.1, 0.25, 0.075, 0.085), ring(0.0, 0.215, 0.098, 0.1), ring(0.09, 0.225, 0.082, 0.095), ring(0.135, 0.29, 0.045, 0.06), ring(0.15, 0.36, 0.03, 0.034), ring(0.175, 0.4, 0.029, 0.031), ring(0.205, 0.402, 0.012, 0.014)], { caps: true });
  k.paint(D); for (let i = 0; i < 6; i++) { const s = (i - 2.5) * 0.02, h = 0.4 - Math.abs(i - 2.5) * 0.02; k.sheet([s * 0.6, 0.24, -0.11], [s * 0.6 + 0.02, 0.24, -0.11], [s * 1.8 + 0.018, h + 0.03, -0.24], [s * 1.8 - 0.018, h, -0.25]); }
  for (const s of [-1, 1]) { k.paint({ ...F, c: 0x9a5c34 }); k.sheet([s * 0.098, 0.25, 0.07], [s * 0.1, 0.17, 0.0], [s * 0.07, 0.19, -0.16], [s * 0.085, 0.26, -0.08]); k.paint(P.black).ball(0.006, 0.006, 0.005, s * 0.027, 0.408, 0.182, 5, 3); }
  k.paint(L).tri([-0.008, 0.402, 0.2], [0.008, 0.402, 0.2], [0, 0.394, 0.235]).tri([0.008, 0.402, 0.2], [0, 0.41, 0.2], [0, 0.394, 0.235]).tri([0, 0.41, 0.2], [-0.008, 0.402, 0.2], [0, 0.394, 0.235]);
  k.paint({ c: 0x9c3b34, m: M.skin }); for (let i = 0; i < 3; i++) k.sheet([0, 0.422, 0.15 + i * 0.017], [0, 0.424, 0.168 + i * 0.017], [0, 0.456 - i * 0.004, 0.158 + i * 0.017], [0, 0.45 - i * 0.004, 0.15 + i * 0.017]); k.ball(0.008, 0.017, 0.006, 0, 0.372, 0.2, 5, 4);
  k.paint(L); for (const [s, z] of [[-1, 0.03], [1, -0.02]]) { const p: V3 = [s * 0.035, 0.0, z + 0.012]; pipe(k, [[s * 0.035, 0.14, z - 0.005], [s * 0.035, 0.07, z - 0.012], p], 0.007, 4); for (const t of [-0.5, 0, 0.5, Math.PI]) { const u = Math.sin(t), v = Math.cos(t), l = t === Math.PI ? 0.025 : 0.05; k.quad([p[0] - v * 0.004, 0.005, p[2] + u * 0.004], [p[0] + v * 0.004, 0.005, p[2] - u * 0.004], [p[0] + u * l + v * 0.003, 0.003, p[2] + v * l - u * 0.003], [p[0] + u * l - v * 0.003, 0.003, p[2] + v * l + u * 0.003]); } }
}
/** Asleep, in a curl. About .45 across, nose under tail, and heavier than it looks. */
export function cat(k: Kit, c = 0x8f7a63, hang = 0) {
  const F: Paint = { c, m: M.cloth, vary: 0.02 }, D: Paint = tint(F, mix(c, 0x2a1a10, 0.45)), W: Paint = tint(F, 0xddd0ba), n = 12;
  // One loaf, thicker at the haunch, hollow where the head goes.
  const ring = (q: number, y: number): V3[] => Array.from({ length: n }, (_, i) => { const a = -i / n * TAU, r = 0.205 * q * (1 + 0.1 * Math.cos(a - 0.6)) * (Math.abs(a + 4.9) < 0.75 ? 0.82 : 1); return [Math.cos(a) * r * 1.06, y + (q > 0.3 ? 0.012 * Math.cos(a - 0.4) : 0), Math.sin(a) * r * 0.86]; });
  k.paint(F).skin([ring(0.8, 0), ring(1, 0.035), ring(0.97, 0.085), ring(0.72, 0.13), ring(0.34, 0.147), ring(0.03, 0.148)]); k.ball(0.1, 0.075, 0.095, 0.095, 0.075, -0.02, 9, 6);
  k.paint(D); for (let i = 0; i < 5; i++) { const a = -2.7 + i * 0.52, u = Math.cos(a), v = Math.sin(a); k.sheet([u * 0.215, 0.05, v * 0.176], [u * 0.215 - v * 0.02, 0.05, v * 0.176 + u * 0.02], [u * 0.1 - v * 0.013, 0.148, v * 0.082 + u * 0.013], [u * 0.1, 0.148, v * 0.082]); }
  k.at(-0.075, 0.065, 0.135, -0.5, k => { k.paint(F).ball(0.062, 0.052, 0.06, 0, 0.012, 0, 9, 6); k.paint(W).ball(0.031, 0.022, 0.026, 0, -0.004, 0.048, 7, 5); for (const s of [-1, 1]) { k.paint(D).sheet([s * 0.043 - 0.018, 0.044, 0], [s * 0.043 + 0.018, 0.044, 0], [s * 0.052 + 0.003, 0.094, -0.008], [s * 0.052 - 0.003, 0.094, -0.008]); k.paint({ c: 0x34241c, m: M.paint }).quad([s * 0.026 - 0.013, 0.015, 0.056], [s * 0.026 + 0.013, 0.015, 0.056], [s * 0.026 + 0.013, 0.0185, 0.0555], [s * 0.026 - 0.013, 0.0185, 0.0555]); } });
  const tail: V3[] = hang ? [[0.17, 0.05, 0.07], [0.13, 0.035, 0.19], [0.09, -0.02, 0.32], [0.085, -hang * 0.55, 0.41], [0.1, -hang, 0.42]] : [[0.18, 0.045, 0.05], [0.12, 0.035, 0.16], [0.0, 0.03, 0.19], [-0.1, 0.032, 0.2]]; k.paint(F).tube(tail, t => 0.027 - t * 0.008, 6); const e = tail[tail.length - 1]; k.paint(D).ball(0.021, 0.026, 0.021, e[0], e[1] - 0.004, e[2], 6, 5);
}
