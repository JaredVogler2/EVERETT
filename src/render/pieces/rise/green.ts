// Everything on this side that grows, and two animals that hardly move.
import type { Kit, Paint, V2, V3 } from '../../kit.ts';
import { M } from '../../kit.ts';
import { P } from '../palette.ts';
import { TAU, clamp, lerp, mix, patch, pipe, tint } from './bits.ts';

export const BARK: Paint = { c: 0x5d5148, m: M.wood, vary: 0.08 };
const GREEN = [tint(P.leaf, 0x4a673c), tint(P.leaf, 0x55703f), tint(P.leaf, 0x3d5a38), tint(P.leaf, 0x5f7644)], UNDER = tint(P.leafDark, 0x35502f), STAR: Paint = { c: 0xf1ead6, m: M.leaf, wind: 0.4, vary: 0.02 };

/** A leaf from its stalk to its tip, seen from both sides. */
export function blade(k: Kit, a: V3, tip: V3, w: number, side: V3 = [1, 0, 0]) {
  const m: V3 = [lerp(a[0], tip[0], 0.45), lerp(a[1], tip[1], 0.55), lerp(a[2], tip[2], 0.45)], s: V3 = [side[0] * w / 2, side[1] * w / 2, side[2] * w / 2];
  k.sheet(a, [m[0] + s[0], m[1] + s[1], m[2] + s[2]], tip, [m[0] - s[0], m[1] - s[1], m[2] - s[2]]);
}
/** Whatever comes up where nobody treads. */
export function weed(k: Kit, x: number, y: number, z: number, h: number, n = 3, paint: Paint = P.leaf) {
  k.paint(paint); for (let i = 0; i < n; i++) { const a = k.rand() * TAU, l = h * (0.6 + k.rand() * 0.6), o = h * (0.15 + k.rand() * 0.5), c = Math.cos(a), s = Math.sin(a); blade(k, [x + c * 0.02, y, z + s * 0.02], [x + c * o, y + l, z + s * o], h * 0.13 + 0.008, [-s, 0, c]); }
}
/** One leaf or one sprig lying on a surface at `p` that faces `n`, running along `t`, its tip let go by `lift`. Seen from outside only: there is always something dark behind it. */
function slate(k: Kit, p: V3, n: V3, t: V3, l: number, w: number, lift: number) {
  const b: V3 = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], u = w / 2, h = l * 0.42;
  k.quad([p[0] - t[0] * h, p[1] - t[1] * h, p[2] - t[2] * h], [p[0] - b[0] * u, p[1] - b[1] * u, p[2] - b[2] * u], [p[0] + t[0] * l * 0.58 + n[0] * lift, p[1] + t[1] * l * 0.58 + n[1] * lift, p[2] + t[2] * l * 0.58 + n[2] * lift], [p[0] + b[0] * u, p[1] + b[1] * u, p[2] + b[2] * u]);
}
const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** One clump of foliage: a dark lump nobody looks at, sprigs lying over it like slates, a few standing out against the sky. */
export function lump(k: Kit, x: number, y: number, z: number, rx: number, ry: number, rz: number, paint: Paint, leaves = 14, size = 0.4, seg = 5) {
  const rows: V2[] = [[0.34, -0.6], [0.82, -0.1], [0.68, 0.46], [0.22, 0.82]], dark = tint(paint, mix(paint.c, 0x18240f, 0.34), { vary: 0.05 }), big = Math.max(rx, rz) > 0.5;
  k.ground(y - ry * 0.95, ry * 1.7, 0.34).paint(dark).skin((big ? rows : [rows[0], rows[1], rows[3]]).map(([q, h], j) => Array.from({ length: seg }, (_, i): V3 => { const a = -(i + j * 0.5) / seg * TAU, r = q * (0.74 + k.rand() * 0.34); return [x + rx * r * Math.cos(a), y + ry * h * (0.86 + k.rand() * 0.2), z + rz * r * Math.sin(a)]; })), { flat: true }); k.paint(dark);
  const turn = k.rand() * TAU; for (let i = 0; i < leaves; i++) {
    const a = i * 2.39996 + turn, u = 0.97 - 1.72 * Math.pow((i + 0.5) / leaves, 1.05), q = Math.sqrt(Math.max(0.03, 1 - u * u)), c = Math.cos(a), s = Math.sin(a), l = size * (0.8 + k.rand() * 0.55), o = 0.84 + k.rand() * 0.16, edge = i % 4 === 3;
    const p: V3 = [x + rx * q * c * o, y + ry * u * o, z + rz * q * s * o], n = norm([q * c / rx, u / ry, q * s / rz]), g = (k.rand() - 0.5) * 2.4, t0: V3 = [c * Math.cos(g) - s * Math.sin(g), 0.25 - k.rand() * 0.6, s * Math.cos(g) + c * Math.sin(g)], d = t0[0] * n[0] + t0[1] * n[1] + t0[2] * n[2], t = norm([t0[0] - n[0] * d, t0[1] - n[1] * d, t0[2] - n[2] * d]);
    k.paint(paint); if (edge) { const e = norm([c * q + t[0] * 0.5, u * 0.7 + 0.1, s * q + t[2] * 0.5]); blade(k, [p[0] - e[0] * l * 0.2, p[1] - e[1] * l * 0.2, p[2] - e[2] * l * 0.2], [p[0] + e[0] * l * 0.72, p[1] + e[1] * l * 0.72, p[2] + e[2] * l * 0.72], l * 0.5, norm([-s, (k.rand() - 0.5) * 1.6, c])); } else slate(k, p, n, t, l, l * 0.62, l * (0.12 + k.rand() * 0.2));
  }
  k.noGround();
}
/** A shelf of leaves with air in it: broad dark ones at the heart, small ones lying over them like slates, and the sky getting in at the hem. Thickest underneath, where people are. */
export function spray(k: Kit, x: number, y: number, z: number, rx: number, ry: number, rz: number, paint: Paint, n: number, size: number, hearts = 7) {
  k.ground(y - ry * 1.1, ry * 1.8, 0.5); const turn = k.rand() * TAU;
  k.paint(tint(paint, mix(paint.c, 0x141f12, 0.55), { vary: 0.02, wind: 0 })).skin((hearts ? [[0.26, -0.42], [0.56, -0.12], [0.5, 0.3], [0.16, 0.56]] : [[0.4, -0.52], [0.78, 0.02], [0.3, 0.66]]).map(([r, h], j) => Array.from({ length: hearts ? 6 : 5 }, (_, i, S = hearts ? 6 : 5): V3 => { const a = -(i + j * 0.5) / S * TAU + turn, e = r * (0.74 + k.rand() * 0.42); return [x + rx * e * Math.cos(a), y + ry * h * (0.8 + k.rand() * 0.4), z + rz * e * Math.sin(a)]; })), { closed: true, flat: !hearts });
  for (let i = 0; i < hearts; i++) {
    const u = 0.8 - 1.7 * (i + 0.5) / hearts, q = Math.sqrt(1 - u * u), a = i * 2.39996 + turn + k.rand() * 0.8, o = 0.34 + k.rand() * 0.24, s = size * (1.4 + k.rand() * 0.6), t = k.rand() * TAU, c = Math.cos(a), g = Math.sin(a), at = (r: number, b: number): V3 => [x + rx * q * c * o + r * s * (-g * Math.cos(b) - u * c * Math.sin(b)), y + ry * u * o + r * s * q * Math.sin(b), z + rz * q * g * o + r * s * (c * Math.cos(b) - u * g * Math.sin(b))];
    k.paint(tint(paint, mix(paint.c, 0x141f12, 0.4 + 0.25 * k.rand()), { vary: 0.03, wind: 0.08 })).tri(at(0.95, t), at(0.62, t - 2.2), at(0.62, t + 2.2));
  }
  for (let i = 0; i < n; i++) {
    const inner = i % 3 === 0, u = 0.96 - 1.9 * Math.pow((i + 0.5) / n, 0.72), q = Math.sqrt(Math.max(0.03, 1 - u * u)), a = i * 2.39996 + turn + (k.rand() - 0.5) * 0.7, c = Math.cos(a), s = Math.sin(a), o = inner ? 0.6 + k.rand() * 0.16 : hearts ? 0.78 + k.rand() * 0.36 : 0.7 + k.rand() * 0.24, b = a + (k.rand() - 0.5) * 2.2, f = 0.35 + 0.65 * Math.abs(u), l = size * (inner ? 1.25 : 0.78 + k.rand() * 0.55), N: V3 = [q * c, u, q * s], D = norm([Math.cos(b) * f, 0.2 - q * 0.6, Math.sin(b) * f]);
    k.paint(inner ? tint(paint, mix(paint.c, 0x1b2817, 0.36)) : paint); slate(k, [x + rx * q * c * o, y + ry * u * o, z + rz * q * s * o], N, D, l, l * (inner ? 0.84 : 0.56 + k.rand() * 0.18), l * 0.18);
  }
  k.noGround();
}
/** Grey moss, let down a few threads at a time. */
export function moss(k: Kit, x: number, y: number, z: number, l: number, w = 0.1, threads = 3) {
  k.paint(tint(P.moss, 0x7f8574)); for (let i = 0; i < threads; i++) { const a = k.rand() * TAU, q = w * (0.4 + k.rand() * 0.4), c = Math.cos(a) * q, s = Math.sin(a) * q, px = x + (k.rand() - 0.5) * w * 2.2, pz = z + (k.rand() - 0.5) * w * 2.2, h = l * (0.45 + k.rand() * 0.6), dx = (k.rand() - 0.5) * 0.1; k.sheet([px + dx - c * 0.12, y - h, pz - s * 0.12], [px + dx + c * 0.12, y - h, pz + s * 0.12], [px + c, y, pz + s], [px - c, y, pz - s]); }
}
export interface Oak { r: number; rz?: number; h: number; dome?: number; n?: number; trunk?: number; limbs?: number; leaves?: number; lean?: V2; shift?: V2; moss?: number; lump?: number; leaf?: number; keep?: (x: number, z: number) => boolean }
/** A live oak. Wider than it is high. `r` and `rz` are how far it reaches, `h` where the crown starts to close, `shift` how far the light has pulled it. */
export function oak(k: Kit, x: number, y: number, z: number, o: Oak) {
  const R = o.r, Z = o.rz ?? R, dome = o.dome ?? R * 0.42, n = o.n ?? 22, t0 = o.trunk ?? 0.5, [lx, lz] = o.lean ?? [0.2, 0], [sx, sz] = o.shift ?? [0, 0], fork = o.h * 0.42, q0 = (o.lump ?? 1) * Math.sqrt(R * Z / n) * 1.22, pads: V3[] = [];
  k.push().move(x, y, z).ground(y, 0.9, 0.6).paint(BARK); const ring = (at: number, q: number, flute: number): V3[] => Array.from({ length: 9 }, (_, i) => { const a = -i / 9 * TAU, w = q * (1 + flute * Math.cos(a * 4 + 0.6) + flute * 0.5 * Math.cos(a * 7)), t = at / fork; return [lx * t + w * Math.cos(a), at, lz * t + w * Math.sin(a)]; });
  k.skin([ring(-0.35, t0 * 2, 0.17), ring(0.14, t0 * 1.45, 0.13), ring(0.6, t0 * 1.06, 0.07), ring(fork * 0.75, t0 * 0.96, 0.05), ring(fork, t0 * 1.14, 0.07), ring(fork + 0.45, t0 * 0.7, 0.05)], { caps: true }); for (let i = 0; i < 4; i++) { const a = 0.5 + i * 1.62, l = t0 * 2.6 * (0.8 + k.rand() * 0.5); k.tube([0, 0.5, 1].map((t): V3 => [Math.cos(a + t * 0.25) * (t0 + t * l), 0.16 * (1 - t) * (1 - t) - t * 0.12, Math.sin(a + t * 0.25) * (t0 + t * l)]), t => t0 * 0.3 * (1 - t * 0.75), 5, false); } k.noGround();
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + 0.5, t = Math.sqrt((i + 0.6) / n), u = Math.cos(a) * R * t + sx * (0.4 + t * 0.6), v = Math.sin(a) * Z * t + sz * (0.4 + t * 0.6); if (o.keep && !o.keep(x + u, z + v)) continue; pads.push([u, o.h + dome * (1 - Math.pow(t, 2.3)) + (k.rand() - 0.5) * 0.5 - (t > 0.8 ? 0.35 : 0), v]); }
  // Great limbs to the outside of the crown, and what they put out on the way.
  const m = o.limbs ?? 6, outer = pads.slice(Math.floor(pads.length * 0.42)).sort((p, q) => Math.atan2(p[2], p[0]) - Math.atan2(q[2], q[0])); for (let i = 0; i < m && outer.length; i++) { const e = outer[Math.floor((i + 0.5) / m * outer.length)], g = t0 * (0.62 - 0.05 * (i % 3)), path = Array.from({ length: 6 }, (_, j): V3 => { const t = j / 5, s = 0.35 * Math.sin(t * 5 + i * 1.7) * t; return [lerp(lx, e[0], t) - (e[2] - lz) * 0.07 * Math.sin(t * Math.PI) * (i % 2 ? 1 : -1), lerp(fork, e[1] - q0 * 0.3, Math.pow(t, 0.7)) - 0.5 * Math.sin(t * Math.PI) + s * 0.4, lerp(lz, e[2], t) + (e[0] - lx) * 0.07 * Math.sin(t * Math.PI) * (i % 2 ? 1 : -1)]; }); k.paint(BARK).tube(path, t => g * (1 - 0.78 * Math.pow(t, 0.8)), 6, false); k.paint(tint(P.leaf, 0x5f7040, { wind: 0.05 })); for (let j = 1; j < 4; j++) { const p = path[j], q = path[j + 1], w = g * (0.62 - j * 0.09); k.quad([p[0] - w, p[1] + w * 0.75, p[2]], [p[0], p[1] + w * 0.75, p[2] + w], [q[0] + w, q[1] + w * 0.72, q[2]], [q[0], q[1] + w * 0.72, q[2] - w]); }
    for (const j of [2, 3]) { const p = path[j], near = pads.filter(q => q !== e).sort((a, b) => Math.hypot(a[0] - p[0], a[2] - p[2]) - Math.hypot(b[0] - p[0], b[2] - p[2]))[j - 2 + (i % 2)]; if (near) k.paint(BARK).tube([p, [lerp(p[0], near[0], 0.5), lerp(p[1], near[1], 0.4), lerp(p[2], near[2], 0.5)], [near[0], near[1] - 0.1, near[2]]], t => g * 0.34 * (1 - t * 0.7), 4, false); if (k.rand() < (o.moss ?? 0.8)) moss(k, p[0] + (k.rand() - 0.5) * 0.6, p[1] - 0.05, p[2] + (k.rand() - 0.5) * 0.6, 0.5 + k.rand() * 0.9, 0.12); } }
  for (const [i, p] of pads.entries()) { const q = q0 * (0.86 + k.rand() * 0.34), low = p[1] < o.h + dome * 0.35; spray(k, p[0], p[1], p[2], q * 1.16, q * 0.5, q * 1.06, i % 5 === 3 ? UNDER : GREEN[i % 4], o.leaves ?? 34, o.leaf ?? 0.42); if (low && k.rand() < (o.moss ?? 0.8)) { const a = k.rand() * TAU; moss(k, p[0] + Math.cos(a) * q * 0.6, p[1] - q * 0.36, p[2] + Math.sin(a) * q * 0.6, 0.6 + k.rand() * 0.9, 0.13); } }
  k.pop();
}
/** Cabbage palm. `lean` is how far the crown has wandered from the foot. */
export function palm(k: Kit, x: number, y: number, z: number, h: number, lean: V2, fronds = 15, blades = 6) {
  k.solid(0.36, 0.36, x, z, y, 2.5, true); 
  k.push().move(x, y, z); const at = (t: number): V3 => [lean[0] * Math.pow(Math.max(0, t), 1.7), h * t, lean[1] * Math.pow(Math.max(0, t), 1.5)];
  k.ground(y, 0.6, 0.65).paint(tint(BARK, 0x6d6055)).tube([-0.05, 0.12, 0.35, 0.6, 0.82, 0.93, 1].map(at), t => 0.16 + 0.09 * Math.pow(1 - t, 6) - 0.02 * t + (t > 0.85 ? 0.05 : 0), 7).noGround(); const top = at(1);
  for (let i = 0; i < fronds; i++) {
    const old = i >= fronds - 3, a = i * 2.399 + k.rand() * 0.3, up = old ? -1.0 - k.rand() * 0.3 : 1.2 - 1.75 * (i / fronds) + k.rand() * 0.15, l = old ? 0.8 : 1.15 + k.rand() * 0.25, c = Math.cos(a), s = Math.sin(a);
    const stem = (t: number): V3 => { const r = l * t * Math.cos(up * (1 - t * 0.2)); return [top[0] + c * r, top[1] + 0.1 + Math.sin(up) * l * t - t * t * 0.2, top[2] + s * r]; }, hub = stem(1); k.paint(old ? tint(P.reed, 0x7f6b47, { wind: 0.3 }) : tint(P.leaf, i % 3 ? 0x5a6d40 : 0x6b7c4c, { wind: 0.45 })); k.sheet([stem(0.08)[0], stem(0.08)[1] - 0.02, stem(0.08)[2]], [hub[0], hub[1] - 0.02, hub[2]], [hub[0], hub[1] + 0.02, hub[2]], stem(0.08));
    // A folded fan, its middle held up and its fingers let go.
    const span = old ? 3 : blades, size = (old ? 0.8 : 1.3) * (0.9 + k.rand() * 0.2), rise = Math.sin(up) * 0.55; for (let j = 0; j < span; j++) { const f = (j / (span - 1) - 0.5) * 2, b = a + f * 1.45, q = size * (1 - Math.abs(f) * 0.28), droop = -0.16 - Math.abs(f) * 0.3 - (old ? 0.5 : 0), w = old ? 0.2 : 0.38, m: V3 = [hub[0] + Math.cos(b) * q * 0.5, hub[1] + rise * q * 0.62, hub[2] + Math.sin(b) * q * 0.5], n = -Math.sin(b), g = Math.cos(b); k.sheet([hub[0], hub[1], hub[2]], [m[0] + n * w / 2, m[1] - 0.05, m[2] + g * w / 2], [hub[0] + Math.cos(b) * q, hub[1] + (rise + droop) * q, hub[2] + Math.sin(b) * q], [m[0] - n * w / 2, m[1] + 0.03, m[2] - g * w / 2]); }
  }
  k.pop();
}
/** Bananas. Every leaf torn by the same August. */
export function banana(k: Kit, x: number, y: number, z: number, h: number, n = 7) {
  k.solid(0.7, 0.7, x, z, y, 1.6, true); 
  for (let s = 0; s < 2; s++) { const ox = x + s * 0.34, oz = z + s * 0.2, H = h * (s ? 0.62 : 1); k.ground(y, 0.4, 0.7).paint(tint(P.leaf, 0x7a7a4a, { wind: 0 })).tube([[ox, y - 0.05, oz], [ox + 0.03, y + H * 0.5, oz], [ox + 0.08, y + H, oz + 0.04]], t => 0.1 - t * 0.05, 6, false).noGround();
    for (let i = 0; i < (s ? n - 3 : n); i++) { const a = i * 2.4 + s + k.rand() * 0.4, up = 1.15 - 0.85 * i / n, l = H * (0.62 + k.rand() * 0.2), c = Math.cos(a), q = Math.sin(a), at = (t: number): V3 => { const r = l * t * Math.cos(up) + t * t * 0.25; return [ox + 0.08 + c * r, y + H + Math.sin(up) * l * t - t * t * t * l * 0.75, oz + q * r]; }; k.paint(GREEN[(i + s) % 4]);
      for (let j = 0; j < 4; j++) { const A = at(0.12 + j * 0.22), B = at(0.12 + (j + 1) * 0.22 - (k.rand() > 0.6 ? 0.03 : 0)), w = [0.05, 0.19, 0.22, 0.16, 0.02], u = w[j] * h * 0.62, v = w[j + 1] * h * 0.62; k.sheet([A[0] - q * u, A[1] - 0.05, A[2] + c * u], A, B, [B[0] - q * v, B[1] - 0.06, B[2] + c * v]); k.sheet(A, [A[0] + q * u, A[1] - 0.05, A[2] - c * u], [B[0] + q * v, B[1] - 0.06, B[2] - c * v], B); } } }
}
/** Sea grape: leaves like saucers, on a frame that never decided on a trunk. */
export function seaGrape(k: Kit, x: number, y: number, z: number, h: number, spread: number, leaves = 46, toward: V2 = [0, 0]) {
  k.solid(spread * 0.9, spread * 0.9, x, z, y, 1.6, true); 
  const tips: V3[] = [], arms = leaves > 40 ? 5 : 4; for (let i = 0; i < arms; i++) { const a = i * TAU / arms + 0.4 + k.rand() * 0.6, q = spread * (0.35 + k.rand() * 0.45), e: V3 = [x + Math.cos(a) * q + toward[0], y + h * (0.55 + k.rand() * 0.3), z + Math.sin(a) * q + toward[1]], m: V3 = [lerp(x, e[0], 0.4), y + h * 0.36, lerp(z, e[2], 0.5)]; k.paint(tint(BARK, 0x7a6a5a)).tube([[x + Math.cos(a) * 0.12, y - 0.1, z + Math.sin(a) * 0.12], m, e], t => 0.06 - t * 0.035, 5, false); tips.push([e[0], e[1], e[2]], [lerp(m[0], e[0], 0.4) + 0.12, y + h * 0.5, lerp(m[2], e[2], 0.4) - 0.1]); }
  // Each leaf is folded a little along its red vein. One in four is on the inside, where it is dark.
  for (let i = 0; i < leaves; i++) {
    const t = tips[i % tips.length], deep = i % 4 === 3, a = i * 2.4 + k.rand(), u = 0.95 - 1.55 * ((i * 0.618) % 1), q = Math.sqrt(Math.max(0, 1 - u * u)), o = deep ? 0.6 : 1, r = (deep ? 0.17 : 0.125) + k.rand() * 0.055;
    k.paint(deep ? tint(P.leaf, 0x35482a, { wind: 0.15 }) : i % 13 === 5 ? tint(P.leaf, 0x9a6540) : tint(P.leaf, [0x5d7446, 0x4f6a40, 0x74864f, 0x607a4a][i % 4], { wind: 0.3, vary: 0.12 })).push().move(t[0] + Math.cos(a) * q * spread * 0.4 * o, t[1] + 0.06 + u * h * 0.2 * o, t[2] + Math.sin(a) * q * spread * 0.38 * o).turn(HALFPI - a + (k.rand() - 0.5) * 0.9).pitch(clamp(1.35 - u * 0.9 + (k.rand() - 0.5) * 0.7, 0.1, 1.9));
    const f = r * 0.2, w = r * 1.02; for (const s of [-1, 1]) { const b: V3 = [0, 0, -r], c: V3 = [s * w * 0.8, f, -r * 0.55], d: V3 = [s * w, f, r * 0.38], e: V3 = [0, 0, r]; if (s < 0) k.sheet(b, c, d, e); else k.sheet(e, d, c, b); } k.pop();
  }
}
const HALFPI = Math.PI / 2;
/** Something climbing: small leaves over an uneven bed, white stars in it. Runs along local x, faces +z, hangs over y = 0. */
export function vine(k: Kit, w: number, up: number, down: number, opt: { deep?: number; stars?: number; leaves?: number; paint?: Paint; size?: number; /** Off where it hangs over a wall it has already grown into. */ loose?: boolean } = {}) {
  const deep = opt.deep ?? 0.3, paint = opt.paint ?? tint(P.leafDark, 0x455c36), size = opt.size ?? 0.17, nx = Math.max(3, Math.round(w / 0.42)), rows = 5, hang = Array.from({ length: nx + 1 }, (_, i) => down * (0.45 + 0.4 * Math.abs(Math.sin(i * 1.9 + w)) + k.rand() * 0.3) * (i === 0 || i === nx ? 0.35 : 1)), top = hang.map((_, i) => up * (0.6 + k.rand() * 0.5) * (i === 0 || i === nx ? 0.5 : 1)), swell = [0.12, 0.62, 1, 0.92, 0.1];
  const G = Array.from({ length: rows }, (_, j) => Array.from({ length: nx + 1 }, (_, i): V3 => { const t = j / (rows - 1), y = lerp(-hang[i], top[i], t); return [(i / nx - 0.5) * w + (k.rand() - 0.5) * 0.12, y, (j === rows - 1 ? -0.16 : 0) + deep * swell[j] * (0.66 + 0.5 * k.rand())]; }));
  k.paint(tint(paint, mix(paint.c, 0x10170c, 0.66), { wind: 0.12, vary: 0.03 })).skin(G.map(r => r.map(([x, y, z]): V3 => [x * 0.96, y * 0.88, z * 0.84])), { closed: false, flat: true });
  const at = (u: number, v: number): V3 => { const i = Math.min(nx - 1, Math.floor(u * nx)), j = Math.min(rows - 2, Math.floor(v * (rows - 1))), f = u * nx - i, g = v * (rows - 1) - j, a = G[j][i], b = G[j][i + 1], c = G[j + 1][i + 1], d = G[j + 1][i]; return [0, 1, 2].map(q => lerp(lerp(a[q], b[q], f), lerp(d[q], c[q], f), g)) as unknown as V3; };
  for (let i = 0; i < (opt.leaves ?? 60); i++) { const u = (i * 0.61803) % 1, rim = i % 4 === 0, v = rim ? (i % 12 ? 0.015 : 0.9) : k.rand() * 0.97, p = at(u, v), n = norm([(k.rand() - 0.5) * 0.9, (v - 0.45) * 1.5, 1]), g = -HALFPI + (k.rand() - 0.5) * 2.2, t0: V3 = [Math.cos(g), Math.sin(g), 0.1], d = t0[0] * n[0] + t0[1] * n[1] + t0[2] * n[2]; k.paint(i % 3 ? paint : tint(paint, mix(paint.c, 0x7f9450, 0.3))); slate(k, [p[0], p[1] - (rim && v < 0.1 ? size * 0.25 : 0), p[2] + (rim ? 0.05 : 0.03)], n, norm([t0[0] - n[0] * d, t0[1] - n[1] * d, t0[2] - n[2] * d]), size * (0.8 + k.rand() * 0.7), size * 0.7, size * 0.25); }
  // The ones that are still looking for something to hold.
  if (opt.loose !== false) for (let i = 0; i < Math.round(w * 1.6); i++) { const u = k.rand(), p = at(u, 0.02), l = 0.18 + k.rand() * 0.38, s = (k.rand() - 0.5) * 0.12; k.paint(paint); k.sheet([p[0] - 0.006, p[1] + 0.1, p[2]], [p[0] + 0.006, p[1] + 0.1, p[2]], [p[0] + s + 0.004, p[1] - l, p[2] + 0.02], [p[0] + s - 0.004, p[1] - l, p[2] + 0.02]); for (let j = 0; j < 3; j++) { const q = (j + 0.6) / 3; blade(k, [p[0] + s * q, p[1] - l * q, p[2]], [p[0] + s * q + (j % 2 ? 0.09 : -0.09), p[1] - l * q - 0.05, p[2] + 0.03], size * 0.42, [0, 1, 0]); } }
  k.paint(STAR); for (let i = 0; i < (opt.stars ?? 24); i++) { const p = at(k.rand(), 0.08 + k.rand() * 0.86), r = 0.02 + k.rand() * 0.014; k.push().move(p[0], p[1], p[2] + 0.055).roll(k.rand() * 3).pitch((k.rand() - 0.6) * 0.7); k.quad([-r, 0, 0], [0, -r * 0.36, 0.006], [r, 0, 0], [0, r * 0.36, 0.006]).quad([0, -r, 0.002], [r * 0.36, 0, 0.006], [0, r, 0.002], [-r * 0.36, 0, 0.006]); k.pop(); }
}
/** In a pot, a tin or a sink, and watered by somebody. */
export function potted(k: Kit, x: number, y: number, z: number, kind: 'geranium' | 'tomato' | 'herb' | 'fern' | 'snake' | 'aloe' | 'marigold', s = 1) {
  if (kind === 'tomato') { k.paint(P.pale).beam([x, y, z], [x + 0.03, y + 1.15 * s, z], 0.016); k.paint(P.leaf); for (let i = 0; i < 11; i++) { const a = i * 2.2, h = 0.12 + i * 0.09 * s, r = 0.16 + 0.06 * Math.sin(i); blade(k, [x, y + h, z], [x + Math.cos(a) * r, y + h + 0.05 - 0.1 * k.rand(), z + Math.sin(a) * r], 0.1, [-Math.sin(a), 0.1, Math.cos(a)]); } for (const [i, c] of [0xa8432c, 0xb7742f, 0x7f8a45].entries()) k.paint({ c, m: M.paint }).ball(0.03, 0.028, 0.03, x + 0.07 * Math.cos(i * 2.1), y + 0.32 + i * 0.2 * s, z + 0.07 * Math.sin(i * 2.1), 6, 4); return; }
  if (kind === 'fern' || kind === 'snake' || kind === 'aloe') { const n = kind === 'fern' ? 14 : kind === 'aloe' ? 9 : 8, stiff = kind !== 'fern'; for (let i = 0; i < n; i++) { const a = i * 2.4 + k.rand() * 0.4, l = s * (stiff ? (kind === 'snake' ? 0.42 : 0.26) : 0.34) * (0.7 + k.rand() * 0.5), out = stiff ? (kind === 'snake' ? 0.14 : 0.7) : 0.95, c = Math.cos(a), q = Math.sin(a), m: V3 = [x + c * l * out * 0.55, y + l * (stiff ? 0.6 : 0.62), z + q * l * out * 0.55], e: V3 = [x + c * l * out, y + l * (stiff ? 1.0 : 0.28), z + q * l * out], w = stiff ? 0.045 * s : 0.075 * s; k.paint(tint(P.leaf, kind === 'aloe' ? 0x7d9274 : i % 2 ? 0x59713f : 0x6c8048, { wind: stiff ? 0 : 0.25 })); k.sheet([x - q * 0.012, y, z + c * 0.012], [x + q * 0.012, y, z - c * 0.012], [m[0] + q * w / 2, m[1], m[2] - c * w / 2], [m[0] - q * w / 2, m[1], m[2] + c * w / 2]); k.sheet([m[0] - q * w / 2, m[1], m[2] + c * w / 2], [m[0] + q * w / 2, m[1], m[2] - c * w / 2], [e[0] + q * 0.004, e[1], e[2]], [e[0] - q * 0.004, e[1], e[2]]); } return; }
  const leaf = kind === 'herb' ? tint(P.leaf, 0x6f7f5b) : P.leaf; const many = kind === 'herb' ? 15 : 12; for (let i = 0; i < many; i++) { const a = i * 2.4 + k.rand() * 0.5, t = i / many, r = (0.07 + 0.13 * (1 - t)) * s, l = (0.07 + 0.15 * t + 0.03 * k.rand()) * s, c = Math.cos(a), q = Math.sin(a), w = (kind === 'herb' ? 0.05 : 0.085) * s; k.paint(i % 3 ? leaf : tint(leaf, mix(leaf.c, 0x8f9d5c, 0.35))); const m: V3 = [x + c * r * 0.72, y + l, z + q * r * 0.72]; k.sheet([x + c * 0.02, y + l * 0.2, z + q * 0.02], [m[0] + q * w / 2, m[1] - 0.012, m[2] - c * w / 2], [x + c * r * 1.15, y + l * 0.82, z + q * r * 1.15], [m[0] - q * w / 2, m[1] - 0.012, m[2] + c * w / 2]); } if (kind === 'herb') return;
  const c = kind === 'geranium' ? 0xb0566a : 0xc4913a; for (let i = 0; i < 4; i++) { const a = i * 1.9 + k.rand(), r = (0.05 + 0.07 * (i % 2)) * s, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, py = y + (0.23 + k.rand() * 0.08) * s, q = (kind === 'geranium' ? 0.036 : 0.03) * s; k.paint(tint(P.leaf, 0x6c7a48)).sheet([px - 0.003, y + 0.08 * s, pz], [px + 0.003, y + 0.08 * s, pz], [px + 0.003, py, pz], [px - 0.003, py, pz]); k.paint(tint(P.leaf, c, { vary: 0.14 })); k.push().move(px, py, pz).turn(a).pitch(0.35 * (i % 3 - 1)); for (let j = 0; j < 5; j++) { const b = j / 5 * TAU, e = (j + 1) / 5 * TAU; k.tri([0, 0.022 * s, 0], [Math.cos(b) * q, 0.004, -Math.sin(b) * q], [Math.cos(e) * q, 0.004, -Math.sin(e) * q]).tri([0, -0.014 * s, 0], [Math.cos(e) * q, 0.004, -Math.sin(e) * q], [Math.cos(b) * q, 0.004, -Math.sin(b) * q]); } k.pop(); }
}
export const pot = (k: Kit, x: number, y: number, z: number, r = 0.13, h = 0.2, paint: Paint = { c: 0xa0604a, m: M.stone, vary: 0.1 }) => { k.paint(paint).lathe([[r * 0.72, 0], [r * 0.96, h * 0.82], [r * 1.09, h * 0.84], [r * 1.06, h], [r * 0.9, h * 0.97]], 9, x, y, z, { caps: false }); k.paint({ c: 0x3a2d24, m: M.ground }); patch(k, Array.from({ length: 7 }, (_, i): V2 => [x + Math.cos(i / 7 * TAU) * r, z - Math.sin(i / 7 * TAU) * r]), y + h * 0.9); };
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
