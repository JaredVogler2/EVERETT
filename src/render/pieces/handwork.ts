// What a joiner, a fitter and an upholsterer need and a house builder doesn't:
// moldings, dials, screws, and leather that has something under it. For things
// that are looked at from as far away as your own hand.
import { cross, type Kit, sub, unit, type V2, type V3 } from '../kit.ts';

export const HALF = Math.PI / 2, TAU = Math.PI * 2;

/** A length of molding along x on a wall that looks toward -z. Its section goes [out, up] from the foot of it, counter-clockwise. */
export const molding = (k: Kit, x0: number, x1: number, y: number, z: number, section: readonly V2[]) => k.skin([x0, x1].map(x => section.map(([o, u]): V3 => [x, y + u, z - o])), { flat: true, caps: true });
/** A panel let into the same kind of wall: a bead round the edge of the frame, then a step down to the field. */
export function fielded(k: Kit, x0: number, x1: number, y0: number, y1: number, z: number) {
  const ring = (d: number, out: number): V3[] => [[x1 - d, y0 + d, z - out], [x0 + d, y0 + d, z - out], [x0 + d, y1 - d, z - out], [x1 - d, y1 - d, z - out]];
  k.skin([ring(0, 0), ring(.005, .007), ring(.013, .007), ring(.020, -.009), ring(.046, -.009), ring(.062, .002)], { flat: true }); const f = ring(.062, .002); k.quad(f[0], f[1], f[2], f[3], true);
}
/** A round thing that hangs on a wall and is looked at from in front, which is +z. Profile [radius, out]. */
export const dish = (k: Kit, profile: V2[], seg = 40, caps = false) => k.push().pitch(HALF).lathe(profile, seg, 0, 0, 0, { caps }).pop();
/** A line drawn on something flat that faces +z. */
export const line = (k: Kit, a: V2, b: V2, w: number, z: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ox = -dy / l * w / 2, oy = dx / l * w / 2; k.quad([a[0] - ox, a[1] - oy, z], [b[0] - ox, b[1] - oy, z], [b[0] + ox, b[1] + oy, z], [a[0] + ox, a[1] + oy, z]); };
export const screw = (k: Kit, x: number, y: number, z: number, r = .004) => k.push().move(x, y, z).pitch(HALF).lathe([[r, 0], [r * .8, r * .5], [.0004, r * .6]], 8, 0, 0, 0, { caps: false }).pop();

/** A smooth line through a few points, from 0 at the first to 1 at the last. */
export function through(p: readonly V2[]): (t: number) => V2 {
  return t => { const n = p.length - 1, x = Math.max(0, Math.min(n - 1e-6, t * n)), i = Math.floor(x), f = x - i, [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(n, i + 2)]], q = (j: 0 | 1) => .5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f); return [q(0), q(1)]; };
}
/** The same line with more points on it, n for every one there was. */
export function smoother(p: readonly V3[], n: number, closed = false): V3[] {
  const m = p.length, at = (i: number) => closed ? p[(i + m) % m] : p[Math.max(0, Math.min(m - 1, i))], out: V3[] = []; for (let i = 0; i < (closed ? m : m - 1); i++) for (let j = 0; j < n; j++) { const f = j / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f)) as V3); } if (!closed) out.push(p[m - 1]); return out;
}
/** Skin over a few ribs, smooth both ways. */
export function loft(ribs: readonly (readonly V3[])[], along: number, round: number, closed = false): V3[][] { const r = ribs.map(q => smoother(q, round, closed)), lines = r[0].map((_, j) => smoother(r.map(q => q[j]), along)); return lines[0].map((_, i) => lines.map(l => l[i])); }
/** A corner rounded off: the points between `a` and `c` that go round `b` at a distance. */
export const bend = (a: V3, b: V3, c: V3, r: number, n = 5): V3[] => { const p = unit(sub(a, b)), q = unit(sub(c, b)), A: V3 = [b[0] + p[0] * r, b[1] + p[1] * r, b[2] + p[2] * r], C: V3 = [b[0] + q[0] * r, b[1] + q[1] * r, b[2] + q[2] * r]; return Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n, u = 1 - t; return [0, 1, 2].map(j => u * u * A[j] + 2 * u * t * b[j] + t * t * C[j]) as V3; }); };
/** Tube bent on a former: straight between the corners, round at them. */
export function piped(k: Kit, p: readonly V3[], r: number, turn = .04, seg = 8, caps = true) { const way: V3[] = [p[0]]; for (let i = 1; i + 1 < p.length; i++) way.push(...bend(p[i - 1], p[i], p[i + 1], Math.min(turn, .48 * Math.hypot(...sub(p[i], p[i - 1])), .48 * Math.hypot(...sub(p[i + 1], p[i]))))); way.push(p[p.length - 1]); return k.tube(way, r, seg, caps); }

/**
 * Something that isn't flat, from a rule for where each point of it is. `us`
 * goes to the right of whoever looks at its good side and `vs` goes up; the rule
 * has to hold a hair's breadth past both ends. Which way it faces is measured,
 * so whatever the rule does to the surface shows in the light on it.
 */
export function drape(k: Kit, us: readonly number[], vs: readonly number[], at: (u: number, v: number) => V3, opt: { uv?: (u: number, v: number) => V2; dim?: (u: number, v: number) => number; eps?: number } = {}) {
  const e = opt.eps ?? 1e-3;
  return k.net(vs.length - 1, us.length - 1, (r, c) => { const u = us[c], v = vs[r], p = at(u, v), t = opt.uv?.(u, v) ?? [p[0], p[2] + p[1]]; return { p, n: unit(cross(sub(at(u + e, v), at(u - e, v)), sub(at(u, v + e), at(u, v - e)))), u: t[0], v: t[1], dim: opt.dim?.(u, v) }; });
}
/** From a to b in n steps. */
export const steps = (n: number, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/** Stitched into `n` long pillows side by side. Where to put the threads of a drape across them, how far the leather has gone in there, and how dark it is in the crease. */
export function fluted(n: number, deep: number) {
  const parts = [0, .13, .5, .87], us: number[] = []; for (let i = 0; i < n; i++) for (const p of parts) us.push((i + p) / n); us.push(1);
  const crease = (u: number) => { const f = Math.abs(((u * n) % 1 + 1) % 1 * 2 - 1); return f; };
  return { us, inset: (u: number) => deep * (1 - Math.sqrt(Math.max(0, 1 - crease(u) ** 2.6))), dim: (u: number) => 1 - .5 * Math.max(0, crease(u) - .72) / .28 };
}
/** A strap: something flat, `w` wide, along a line. `across` is which way its width goes. It shows on both sides. */
export function strap(k: Kit, p: readonly V3[], w: number, across: V3, thick = .003) {
  const n = p.length, h = w / 2, off = (i: number) => { const t = unit(sub(p[Math.min(n - 1, i + 1)], p[Math.max(0, i - 1)])); return unit(cross(across, t)); };
  const side = (s: number) => { const len: number[] = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(...sub(p[i], p[i - 1]))); k.net(n - 1, 1, (r, c) => { const o = off(r), a = (c ? h : -h) * s, q = thick / 2 * s; return { p: [p[r][0] + across[0] * a + o[0] * q, p[r][1] + across[1] * a + o[1] * q, p[r][2] + across[2] * a + o[2] * q], n: [o[0] * s, o[1] * s, o[2] * s], u: len[r], v: c * w }; }); };
  side(1); side(-1);
  for (const s of [1, -1]) k.net(n - 1, 1, (r, c) => { const o = off(r), a = h * s, q = (c ? -1 : 1) * thick / 2 * s; return { p: [p[r][0] + across[0] * a + o[0] * q, p[r][1] + across[1] * a + o[1] * q, p[r][2] + across[2] * a + o[2] * q], n: [across[0] * s, across[1] * s, across[2] * s], u: len2(p, r), v: c * thick }; });
}
const len2 = (p: readonly V3[], r: number) => { let l = 0; for (let i = 1; i <= r; i++) l += Math.hypot(...sub(p[i], p[i - 1])); return l; };
