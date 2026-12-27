// A bed with somebody in it. Under the covers there are a few limbs; the covers
// are the cloth that can be laid over them: taut from one high place to the
// next, down to the mattress at the sides, over the edge of the bed. All of it
// is in the sleeper's own frame, whichever way the bed stands: the floor under
// their eyes, +z toward their feet.
import { cross, type Kit, M, sub, type Paint, unit, type V2, type V3 } from '../../kit.ts';
import { steps } from '../handwork.ts';

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t: number) => { const q = clamp(t); return q * q * (3 - 2 * q); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const add = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const luck = (n: number) => { const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
export const linen = (c: number, v = 0, vary = 0.03): Paint => ({ c, m: M.cloth, v, vary });
/** Sheets are finer stuff than coats, by this much. */
const FINE = 1.9;

/** Cloth by a rule. `side` says roughly which way its good side looks; the grid turns itself over to suit, whichever way `us` and `vs` run. */
export function spread(k: Kit, us: readonly number[], vs: readonly number[], at: (u: number, v: number) => V3, side: V3, opt: { uv?: (u: number, v: number) => V2; dim?: (u: number, v: number) => number; eps?: number } = {}): Kit {
  const e = opt.eps ?? 0.003, look = (u: number, v: number) => cross(sub(at(u + e, v), at(u - e, v)), sub(at(u, v + e), at(u, v - e))), mu = us[us.length >> 1], mv = vs[vs.length >> 1], s = dot(look(mu, mv), side) < 0 ? -1 : 1, q = s * (us[us.length - 1] - us[0]) * (vs[vs.length - 1] - vs[0]) < 0 ? [...us].reverse() : us;
  return k.net(vs.length - 1, q.length - 1, (r, c) => { const u = q[c], v = vs[r], n = unit(look(u, v)), t = opt.uv?.(u, v) ?? [u, v]; return { p: at(u, v), n: [n[0] * s, n[1] * s, n[2] * s], u: t[0], v: t[1], dim: opt.dim?.(u, v) }; });
}

// ---------------------------------------------------------------- somebody under it
/** From here to there, this thick at either end. For a child of 1.18 m, y over the place their back lies on. */
type Limb = readonly [V3, number, V3, number];
const both = (l: Limb[]): Limb[] => l.flatMap(([a, r, b, q]): Limb[] => [[a, r, b, q], [[-a[0], a[1], a[2]], r, [-b[0], b[1], b[2]], q]]);
/** On the back, one hand on the middle. */
const BACK: Limb[] = [...both([[[0.055, 0.106, 0.15], 0.095, [0.06, 0.112, 0.36], 0.1], [[0.13, 0.088, 0.2], 0.064, [0.165, 0.104, 0.5], 0.068]]), [[-0.17, 0.125, 0.26], 0.075, [-0.08, 0.19, 0.35], 0.078], [[-0.08, 0.19, 0.35], 0.078, [0.05, 0.195, 0.41], 0.078]];
/** Below that a nightshirt, which has a will of its own, or a pair of shorts. */
const SHIRTED: Limb[] = [...both([[[0.112, 0.116, 0.55], 0.14, [0.112, 0.116, 0.67], 0.142], [[0.11, 0.1, 0.66], 0.095, [0.11, 0.088, 0.82], 0.09], [[0.11, 0.088, 0.82], 0.09, [0.12, 0.058, 0.96], 0.066], [[0.12, 0.058, 0.96], 0.066, [0.125, 0.092, 1.09], 0.08]]), [[0, 0.124, 0.54], 0.135, [0, 0.124, 0.67], 0.136]];
const BARE: Limb[] = both([[[0.15, 0.135, 0.18], 0.082, [0.16, 0.13, 0.5], 0.08], [[0.1, 0.105, 0.44], 0.1, [0.12, 0.105, 0.72], 0.098], [[0.12, 0.105, 0.72], 0.098, [0.115, 0.05, 0.9], 0.076], [[0.115, 0.05, 0.9], 0.076, [0.135, 0.095, 1.17], 0.094]]);
/** Over on one side, knees drawn up. */
const SIDE: Limb[] = [[[0.03, 0.15, 0.16], 0.12, [0.085, 0.21, 0.32], 0.13], [[-0.03, 0.12, 0.28], 0.12, [-0.02, 0.13, 0.48], 0.12], [[0.17, 0.12, 0.24], 0.1, [0.22, 0.13, 0.32], 0.11], [[0.06, 0.17, 0.4], 0.13, [0.11, 0.245, 0.48], 0.13], [[0.11, 0.245, 0.48], 0.135, [0.115, 0.24, 0.62], 0.135], [[0.14, 0.2, 0.54], 0.13, [0.3, 0.18, 0.58], 0.12], [[0.3, 0.17, 0.6], 0.115, [0.33, 0.135, 0.8], 0.09], [[0.33, 0.135, 0.8], 0.09, [0.385, 0.135, 0.88], 0.09]];
/** How tall, which side they roll to when they sleep (0 awake, on the back), and whether they went to bed in a nightshirt. */
export interface Sleeper { h: number; roll?: -1 | 0 | 1; shirt?: boolean }

const cap = (d: number, r: number) => d < r * 0.7071 ? Math.sqrt(r * r - d * d) : r * 1.4142 - d, round = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
/** How high cloth lies over somebody, from the place their back is on. */
export function mound(who: Sleeper | null): (x: number, z: number) => number {
  if (!who || who.h <= 0) return () => -1; const s = who.h * 1.02 / 1.176, g = s * (1 + Math.max(0, 1.1 - who.h) * 0.7), roll = who.roll ?? 0, limbs = (roll ? SIDE : [...BACK, ...(who.shirt ? SHIRTED : BARE)]).map(([a, r, b, q]) => { const m = roll < 0 ? -1 : 1; return { ax: a[0] * s * m, ay: a[1] * g, az: a[2] * s, r: r * g, bx: b[0] * s * m, by: b[1] * g, bz: b[2] * s, q: q * g }; });
  return (x, z) => { let y = -1; for (const l of limbs) { const dx = l.bx - l.ax, dz = l.bz - l.az, f = clamp(((x - l.ax) * dx + (z - l.az) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - l.ax - dx * f, z - l.az - dz * f), v = l.ay + (l.by - l.ay) * f + cap(d, l.r + (l.q - l.r) * f); y = y < -0.9 ? v : round(y, v, 0.03); } return y; };
}

/** A mattress on its boards. `wall` and `open` are its two long edges, `top` is over the floor. */
export interface Cot { wall: number; open: number; head: number; foot: number; top: number; deep: number; /** Somebody sits on the edge: where, how wide, how low. */ sat?: { z: number; r: number; y: number } }
const dip = (b: Cot, x: number, z: number) => b.sat ? ease(1 - Math.hypot(x - b.open, z - b.sat.z) / b.sat.r) : 0;

/** Along the covers: `s` across from the wall, `t` down from their edge, both in meters of cloth. */
export interface Covers { at(s: number, t: number, up?: number): V3; out(s: number, t: number): V3; wide: number; long: number; bed: Cot; /** How far down the side a place is, 0 on top. */ hung(s: number, t: number): number; /** Height of the cloth over a place on the bed. */ over(x: number, z: number): number }
export function covers(b: Cot, who: Sleeper | null, opt: { wide: number; long: number; edge: number; skew?: number; seed?: number; /** Tucked in along the open side: what would hang goes back under the mattress. */ tucked?: boolean; /** Level enough here for an open book. Only ever lifts the cloth. */ flat?: readonly [x: number, z: number, r: number] }): Covers {
  const dir = Math.sign(b.open - b.wall), A = Math.abs(b.open - b.wall), R = opt.tucked ? 0.01 : 0.036, swing = opt.tucked ? 0.02 : 0.15, body = mound(who), NS = 84, NT = 110, seed = opt.seed ?? 1, foot = b.foot - 0.012;
  const air = opt.tucked ? 0.022 : 0.01, lies = (x: number, z: number) => round(b.top + air + body(x, z), b.top + 0.012 + 0.004 * Math.sin(x * 17 + seed) * Math.sin(z * 13 + seed * 2), 0.075), f = opt.flat, level = f ? Math.max(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => lies(f[0] + x * f[2] * 0.4, f[1] + z * f[2] * 0.4))) : 0;
  const high = (x: number, z: number) => { let y = lies(x, z); if (f) y = Math.max(y, mix(y, level, ease((f[2] - Math.hypot(x - f[0], z - f[1])) / (f[2] * 0.55)))); const q = dip(b, x, z); return q ? mix(y, Math.min(y, b.sat!.y), q) : y; };
  // Down the middle first, so that a hill takes as much cloth as it takes.
  const zs = [opt.edge], mid = (z: number) => (high(-0.1, z) + high(0, z) + high(0.1, z)) / 3; { const e = 0.004; let z = opt.edge, y = mid(z), l = 0, next = opt.long / NT; while (zs.length <= NT) { z += e; const w = z > foot ? y : mid(z); l += Math.hypot(e, w - y); y = w; if (l >= next) { zs.push(z); next += opt.long / NT; } } }
  const P: V3[][] = [], H: number[][] = [];
  for (let j = 0; j <= NT; j++) {
    const t = j / NT * opt.long, row: V3[] = [], down: number[] = []; let a = 0.008, s = 0; const e = 0.006, want = opt.wide / NS;
    const lie = (a: number): [number, number, number, number] => { const o = Math.max(0, a - (A - 0.004)), z = zs[j] + (opt.skew ?? 0) * ease((a - A * 0.35) / (A * 0.7)) * (1 - ease(t / 0.6)), over = Math.max(0, z - foot), zz = z - over + 0.03 * (1 - Math.exp(-over / 0.03)), turn = Math.min(o / R, Math.PI / 2), x = Math.min(a, A - 0.004) + R * Math.sin(turn), h = Math.max(0, o - R * Math.PI / 2), y = high(b.wall + dir * Math.min(a, A - 0.004), zz) - R * (1 - Math.cos(turn)) - h - over * 0.9, under = opt.tucked ? clamp(b.top - b.deep * 0.75 - y, 0, h) : 0; return [x - under, y + under, zz, h]; };
    // What hangs swings out a little, in folds that get deeper toward the hem.
    const put = (q: [number, number, number, number]) => { const [x, y, z, h] = q, w = 0.5 + 0.32 * Math.sin(z * 21 + seed) + 0.18 * Math.sin(z * 34 + seed * 3.1); row.push([b.wall + dir * (x + h * 0.02 + Math.min(h, 0.2) * swing * w), y, z]); down.push(h); };
    put(lie(a)); while (row.length <= NS) { const q = lie(a), n = lie(a + e); a += e; s += Math.hypot(n[0] - q[0], n[1] - q[1]); if (s >= want * row.length) put(lie(a - (s - want * row.length))); } P.push(row); H.push(down);
  }
  // Cloth has no corners of its own.
  for (let n = 0; n < 2; n++) for (let i = 0; i <= NS; i++) for (let j = 1; j < NT; j++) { const p = P[j][i], a = P[j - 1][i], c = P[j + 1][i]; P[j][i] = [p[0] * 0.5 + (a[0] + c[0]) * 0.25, p[1] * 0.5 + (a[1] + c[1]) * 0.25, p[2] * 0.5 + (a[2] + c[2]) * 0.25]; }
  const N = P.map((r, j) => r.map((_, i): V3 => { const n = cross(sub(P[j][Math.min(NS, i + 1)], P[j][Math.max(0, i - 1)]), sub(P[Math.min(NT, j + 1)][i], P[Math.max(0, j - 1)][i])), m = unit(n); return dir > 0 ? [-m[0], -m[1], -m[2]] : m; }));
  const four = <T extends V3 | number>(g: T[][], s: number, t: number): T => { const x = clamp(s / opt.wide, -0.02, 1.02) * NS, y = clamp(t / opt.long, -0.02, 1.02) * NT, i = clamp(Math.floor(x), 0, NS - 1), j = clamp(Math.floor(y), 0, NT - 1), f = x - i, q = y - j, m = (a: number, b: number, c: number, d: number) => (a * (1 - f) + b * f) * (1 - q) + (c * (1 - f) + d * f) * q, [a, b, c, d] = [g[j][i], g[j][i + 1], g[j + 1][i], g[j + 1][i + 1]]; return (typeof a === 'number' ? m(a, b as number, c as number, d as number) : [0, 1, 2].map(o => m((a as V3)[o], (b as V3)[o], (c as V3)[o], (d as V3)[o]))) as T; };
  return { at: (s, t, up = 0) => { const p = four(P, s, t); return up ? add(p, unit(four(N, s, t)), up) : p; }, out: (s, t) => unit(four(N, s, t)), hung: (s, t) => four(H, s, t), over: high, wide: opt.wide, long: opt.long, bed: b };
}

/** A crease in the cloth, from one place on it to another: how broad, how high. */
export type Crease = readonly [s0: number, t0: number, s1: number, t1: number, w: number, h: number];
const creased = (list: readonly Crease[]) => (s: number, t: number) => { let y = 0; for (const [a, b, c, d, w, h] of list) { const x = c - a, z = d - b, l = x * x + z * z, f = ((s - a) * x + (t - b) * z) / l; if (f <= 0 || f >= 1) continue; const o = ((s - a) * z - (t - b) * x) / Math.sqrt(l) + w * 0.7 * Math.sin(f * 5 + a * 9); if (Math.abs(o) > w * 4) continue; y += h * Math.sqrt(Math.sin(f * Math.PI)) * (Math.exp(-o * o / (w * w)) - 0.5 * Math.exp(-((Math.abs(o) - w * 1.7) ** 2) / (w * w))); } return y; };

// ---------------------------------------------------------------- everybody's old shirts
type Line = readonly [every: number, wide: number, c: number];
interface Shirt { c: number; v?: number; /** Lines down it, lines across it, and where they meet. */ a?: Line; b?: Line; ab?: number }
const SHIRTS: Shirt[] = [
  { c: 0x55707c, v: 1 }, { c: 0xb9862e }, { c: 0x8a4a3a, a: [0.034, 0.013, 0x64352f], b: [0.034, 0.013, 0x64352f], ab: 0x3e2523 }, { c: 0xcbbd9c, a: [0.0165, 0.0036, 0x5d7a92] }, { c: 0x3d6a6a }, { c: 0x6d5a72, b: [0.023, 0.003, 0xb3a5b0] }, { c: 0x9fb0a4, a: [0.027, 0.01, 0xd7d9cd] }, { c: 0xb06a5c, a: [0.024, 0.012, 0xc89484], b: [0.024, 0.012, 0xc89484], ab: 0xe2cdbd }, { c: 0xd9c48c, a: [0.041, 0.003, 0x8a4a3a], b: [0.041, 0.003, 0x4d6b74], ab: 0x5a4a44 }, { c: 0x4a5a44, v: 3 },
];
export const shirtOf = (i: number, j: number) => (i * 3 + j * 7 + (i * j) % 3) % 10;
const cuts = (l: number, n: number, line?: Line) => {
  const lines: number[] = [], on = (x: number) => !!line && x > line[0] * 0.35 && (x - line[0] * 0.35) % line[0] < line[1]; if (line) for (let x = line[0] * 0.35; x < l; x += line[0]) lines.push(x, Math.min(l, x + line[1])); const at = [...steps(n, 0, l).filter((x, i) => !i || i === n || !lines.some(q => Math.abs(q - x) < 0.005)), ...lines].sort((p, q) => p - q).filter((x, i, a) => !i || x - a[i - 1] > 1e-5), runs: { at: number[]; on: boolean }[] = [];
  for (let i = 0; i + 1 < at.length; i++) { const o = on((at[i] + at[i + 1]) / 2), r = runs[runs.length - 1]; if (r && r.on === o) r.at.push(at[i + 1]); else runs.push({ at: [at[i], at[i + 1]], on: o }); } return runs;
};

export const NX = 5, NZ = 8, HEM = 0.07;
/** Five across and eight down, a border of work shirt, a binding, and all of it sewn through by hand. */
export function quilt(k: Kit, c: Covers, creases: readonly Crease[]) {
  const W = c.wide, L = c.long, bw = (W - HEM * 2) / NX, bl = (L - HEM * 2) / NZ, fold = creased(creases), g = (f: number) => 1 - Math.abs(2 * (f - Math.floor(f)) - 1) ** 2.4;
  const puff = (s: number, t: number) => { const a = (s - HEM) / bw, b = (t - HEM) / bl; if (a < 0 || b < 0 || a > NX || b > NZ) { const q = Math.min(Math.min(s, W - s, t, L - t) / HEM, 1); return 0.006 * (1 - Math.abs(2 * clamp(q) - 1) ** 2.4); } return (0.0042 * g(a) * g(b) + 0.0056 * g(a * 2) * g(b * 2)) * (0.75 + 0.5 * luck(Math.floor(a * 2) * 7 + Math.floor(b * 2) * 31)); };
  const under = (t: number) => mix(0.25, 1, ease((t - 0.13) / 0.05)), top = (s: number, t: number, up = 0) => c.at(s, t, 0.006 + up + (0.001 + puff(s, t) + fold(s, t)) * under(t)), low = (s: number, t: number) => c.at(s, t, 0.001), shade = (s: number, t: number) => { const a = (s - HEM) / bw, b = (t - HEM) / bl, m = Math.min(g(a * 2) + 0.12 * +(g(a) > 0.2), g(b * 2) + 0.12 * +(g(b) > 0.2)); return clamp(0.72 + 0.5 * m, 0, 1) * (t < 0.17 ? mix(0.62, 1, ease((t - 0.125) / 0.05)) : 1); };
  const edge = linen(0x47586a, 1), lay = (p: Kit, us: readonly number[], vs: readonly number[], at: (s: number, t: number) => V3, opt: Parameters<typeof spread>[5]) => spread(p, us, vs, at, c.out((us[0] + us[us.length - 1]) / 2, (vs[0] + vs[vs.length - 1]) / 2), opt), many = (p: Kit, fine: boolean) => {
    const at = fine ? top : low, dim = fine ? shade : undefined; for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const q = SHIRTS[shirtOf(i, j)], s0 = HEM + i * bw, t0 = HEM + j * bl, turn = (i + j) % 2 === 1, o = i * 0.37 + j * 0.61, uv = (s: number, t: number): V2 => turn ? [t + o, s] : [s + o, t]; if (!fine) { p.paint(linen(q.c, q.v)); lay(p, steps(3, s0, s0 + bw), steps(3, t0, t0 + bl), at, { uv }); continue; }
      for (const a of cuts(bw, 12, turn ? q.b : q.a)) for (const b of cuts(bl, 11, turn ? q.a : q.b)) { p.paint(linen(a.on && b.on ? q.ab ?? q.c : a.on ? (turn ? q.b : q.a)![2] : b.on ? (turn ? q.a : q.b)![2] : q.c, q.v, 0)); lay(p, a.at.map(x => x + s0), b.at.map(x => x + t0), at, { uv, dim }); }
    }
    p.paint(edge); const n = fine ? 3 : 1, x = fine ? 72 : 14, y = fine ? 92 : 18, uv = (s: number, t: number): V2 => [s, t]; for (const [us, vs] of [[steps(n, 0, HEM), steps(y, 0, L)], [steps(n, W - HEM, W), steps(y, 0, L)], [steps(x, HEM, W - HEM), steps(n, 0, HEM)], [steps(x, HEM, W - HEM), steps(n, L - HEM, L)]]) lay(p, us, vs, at, { uv, dim });
  };
  many(k, false);
  // The back of it, where it hangs clear of the bed.
  k.paint(linen(0x8c8a7c)); { const o = c.out(W - 0.1, L / 2); spread(k, steps(3, W - 0.2, W - 0.004), steps(18, 0.02, L - 0.02), (s, t) => c.at(s, t, -0.006), [-o[0], -o[1], -o[2]]); }
  k.near(k => {
    many(k, true); k.paint(linen(0x2f3d4c, 1)); k.tube(steps(96, 0.01, L).map(t => c.at(W, t, 0.001)), 0.0062, 7).tube(steps(60, 0.02, W).map(s => c.at(s, L, 0.001)), 0.0062, 7);
    // Big stitches in cream thread: one row either side of every seam, one through the middle.
    const sew = (s0: number, t0: number, s1: number, t1: number) => { const l = Math.hypot(s1 - s0, t1 - t0), n = Math.floor(l / 0.0105), ds = (s1 - s0) / l, dt = (t1 - t0) / l; for (let i = 0; i < n; i++) { const f = (i + 0.3 * k.rand()) * 0.0105, g = f + 0.0058, p = top(s0 + ds * f, t0 + dt * f, 0.0006), q = top(s0 + ds * g, t0 + dt * g, 0.0006), n = c.out(s0 + ds * f, t0 + dt * f), w = cross(unit(sub(q, p)), n), a = 0.0008; if (t0 + dt * f < 0.13) continue; k.quad(add(p, w, a), add(q, w, a), add(q, w, -a), add(p, w, -a)); } };
    k.paint(linen(0xddd2b6, 0, 0)); for (let i = 0; i <= NX; i++) { const s = HEM + i * bw; sew(s + (i < NX ? 0.007 : -0.007), HEM, s + (i < NX ? 0.007 : -0.007), L - HEM); if (i < NX) sew(s + bw / 2, HEM, s + bw / 2, L - HEM); } for (let j = 0; j <= NZ; j++) { const t = HEM + j * bl; sew(HEM, t + (j < NZ ? 0.007 : -0.007), W - HEM, t + (j < NZ ? 0.007 : -0.007)); if (j < NZ) sew(HEM, t + bl / 2, W - HEM, t + bl / 2); }
    pocket(k, HEM + bw * 1.5, HEM + bl * 1.5, top, c); placket(k, HEM + bw * 3.5, HEM + bl * 2.5, bl, top, c);
  });
}
/** One of them still has its pocket, and she keeps things in it. */
function pocket(k: Kit, s: number, t: number, top: (s: number, t: number, up?: number) => V3, c: Covers) {
  const side = c.out(s, t), w = 0.045, h = 0.052, rim = (f: number) => h - 0.018 * Math.abs(f) ** 1.6, at = (u: number, v: number) => { const x = u, d = v < 0 ? h * 0.92 : rim(x / w), e = 1 - Math.max(Math.abs(x) / w, Math.abs(v) / d); return top(s + x, t + v, 0.0016 + 0.0062 * ease(e * 1.6) * (v < 0 ? 1 : 1 - v / h * 0.7)); }, us = steps(10, -w, w);
  k.paint(linen(0x4c6470, 1)); spread(k, us, steps(9), (u, f) => at(u, mix(-h * 0.92, rim(u / w), f)), side); k.paint(linen(0x3c505b, 1)); spread(k, us, [0, 1], (u, f) => at(u, -h * 0.92 + 0.012 * f).map((q, i) => q + side[i] * 0.0009) as V3, side); k.paint(linen(0xc9a25c, 0, 0)); const n = c.out(s, t);
  for (const d of [0.004, 0.0085]) for (const m of [-1, 1]) for (let i = 0; i < 15; i++) { const f = i / 15, v = mix(-h * 0.86, rim(1) - d, f), p = at(m * (w - d), v), q = at(m * (w - d), v + 0.0036), x = cross(unit(sub(q, p)), n); k.quad(add(add(p, n, 0.0008), x, 0.0005), add(add(q, n, 0.0008), x, 0.0005), add(add(q, n, 0.0008), x, -0.0005), add(add(p, n, 0.0008), x, -0.0005)); }
  // A stub of crayon and a bus ticket, folded.
  const a = add(top(s + 0.012, t - 0.01, 0.0055), n, 0), b = top(s + 0.017, t - h - 0.016, 0.011); k.paint({ c: 0x6d5a72, m: M.paint, v: 1 }).tube([a, b, add(b, unit(sub(b, a)), 0.007)], q => q > 0.9 ? 0.0014 : 0.0034, 7).paint({ c: 0xd8cfb6, m: M.paper }).tube([mixV(a, b, 0.62), mixV(a, b, 0.84)], 0.0038, 7, false); k.paint({ c: 0xdccba0, m: M.paper }); spread(k, [-0.03, -0.004], [0, 1], (u, f) => top(s + u, t - h + 0.012 - f * 0.028, 0.004 + f * 0.003), side); spread(k, [-0.03, -0.004], [0, 1], (u, f) => top(s + u, t - h + 0.012 - f * 0.028, 0.0034 + f * 0.003), [-side[0], -side[1], -side[2]]);
}
const mixV = (a: V3, b: V3, f: number): V3 => [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)];
/** And one its buttons, though not all from the same shirt. */
function placket(k: Kit, s: number, t: number, l: number, top: (s: number, t: number, up?: number) => V3, c: Covers) {
  const side = c.out(s, t), w = 0.015, col = SHIRTS[shirtOf(3, 2)]; k.paint(linen(col.c, col.v, 0)); spread(k, [-w, -w + 0.002, 0, w - 0.002, w], steps(11, -l / 2 + 0.004, l / 2 - 0.004), (u, v) => top(s + u, t + v, Math.abs(u) > w - 0.001 ? 0.0004 : 0.0022), side, { uv: (u, v) => [v, u] });
  for (const [i, v] of [-0.32, 0.02, 0.34].entries()) { const p = top(s, t + v * l, 0.0024), n = c.out(s, t + v * l), x = unit(cross([0, 0, 1], n)), z = cross(n, x), at = (r: number, a: number, h: number) => add(add(add(p, x, Math.cos(a) * r), z, Math.sin(a) * r), n, h), ring = (r: number, h: number) => Array.from({ length: 12 }, (_, i) => at(r, -i / 12 * Math.PI * 2, h)); k.paint({ c: [0xe4dcc8, 0xe4dcc8, 0x8a4a3a][i], m: M.paint, v: 2, vary: 0 }).skin([ring(0.0056, 0), ring(0.0058, 0.0015), ring(0.0046, 0.0022), ring(0.0038, 0.0014), ring(0.0003, 0.0014)]); k.paint({ c: 0x3a3430, m: M.paint, v: 1, vary: 0 }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.quad(...([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => add(add(add(p, x, a * 0.0012 + u * 0.0005), z, -(b * 0.0012 + v * 0.0005)), n, 0.0017)) as [V3, V3, V3, V3])); }
}

// ---------------------------------------------------------------- linen
/** The sheet, folded soft over the edge of whatever lies on it, and on down to where a neck would be. `band` is how much of it is turned back. */
export function turned(k: Kit, c: Covers, band: number, thick: number, c0: number, creases: readonly Crease[], short = 0.045, fine = 1, lines?: Line) {
  const W = c.wide - short, b = c.bed, dir = Math.sign(b.open - b.wall), fold = creased(creases), R = thick + 0.004, NR = 100 / 180 * Math.PI, sag = (s: number) => 0.006 * Math.sin(s * 9 + 1) + 0.004 * Math.sin(s * 23), deep = 0.2;
  const at = (lift: number, wave: number) => (s: number, w: number): V3 => {
    if (w >= 0) { const e = w / band; return c.at(s, w + sag(s) * e, thick + 0.004 + lift + wave * (0.0035 * Math.sin(s * 47 + w * 12) * e * (1 - e * 0.4) + 0.003 * Math.sin(s * 71 + 2) * e * e + fold(s, w) + 0.0035 * Math.sin(Math.min(1, e * 1.6) * Math.PI))); }
    const n = c.out(s, 0), t = unit(sub(c.at(s, 0.03), c.at(s, 0))), o = c.at(s, 0), a = Math.min(-w / R, NR), p = add(add(o, n, Math.cos(a) * (R + lift)), t, -Math.sin(a) * (R + lift)), q = Math.max(0, -w - R * NR) / deep; if (!q) return p;
    // Down in front of nobody: whoever lies here fills this up.
    const side = ease(c.hung(s, 0) / 0.03), h = mix(clamp(p[1] - b.top - 0.004, 0.012, 0.3), 0.035, side), f = ease(q), v = unit([n[0] * side, mix(1, n[1], side), n[2] * side]), soft = 0.011 * Math.sin(s * 27 + 1.8 * Math.sin(q * 2.2 + s * 5)) + 0.006 * Math.sin(s * 51 + 2 + q * 1.9) + 0.0028 * Math.sin(s * 97 + q * 3.1) * (1 - q * 0.5); return add(add(p, v, -q * h), t, -f * h * 0.16 + (wave ? soft * Math.sin(Math.min(1, q * 1.5) * Math.PI / 2) * (1 - side) : 0.02 * Math.min(1, q * 5)));
  };
  const side = c.out(W * 0.4, 0.05), rows = (a: number, r: number, h: number) => [...steps(a, -R * NR - deep, -R * NR).slice(0, -1), ...steps(r, -R * NR, 0).slice(0, -1), ...steps(h, 0, band)], dim = (_: number, w: number) => w < -R * NR ? mix(0.6, 0.95, ease(1 + (w + R * NR) / deep * 1.4)) : 1;
  k.paint(linen(c0)); const uv = (s: number, w: number): V2 => [s * FINE, w * FINE]; /* Well under the fine one, whose creases dip. */ spread(k, steps(26, 0, W), rows(2, 3, 2), at(-0.009, 0), side, { dim, uv, eps: 0.004 });
  k.near(k => { k.paint(linen(c0, 0, 0.015)); const n = (v: number) => Math.round(v * fine); for (const r of cuts(W, n(104), lines)) { k.paint(linen(r.on ? lines![2] : c0, 0, 0.015)); spread(k, r.at, rows(n(9), n(6), n(15)), at(0.0012, 1), side, { dim, uv, eps: 0.0022 }); } k.paint(linen(c0, 0, 0.015)); const top = at(0.0012, 1); // the hem, turned twice and sewn
    k.tube(steps(n(90), 0, W).map(s => top(s, band)), 0.0021, n(6)); k.paint(linen(0xb9c4c8, 0, 0)); for (let s = 0.004; s < W - 0.006; s += 0.0068) { const p = add(top(s, band - 0.024), side, 0.0004), q = add(top(s + 0.0042, band - 0.024), side, 0.0004); const h = -dir * 0.0005; k.quad([p[0], p[1], p[2] - h], [q[0], q[1], q[2] - h], [q[0], q[1], q[2] + h], [p[0], p[1], p[2] + h]); } });
}

/** Ticking, buttoned through, and over it a sheet that was cut for another bed. */
export function mattress(k: Kit, b: Cot, sheet: number, opt: { upto: number; hollow?: number; seed?: number; fine?: number }) {
  const dir = Math.sign(b.open - b.wall), A = Math.abs(b.open - b.wall), cx = (b.wall + b.open) / 2, cz = (b.head + b.foot) / 2, w = A, l = b.foot - b.head, y0 = b.top - b.deep, seed = opt.seed ?? 1, z1 = opt.upto, tick = linen(0xdcd6c6, 3);
  k.paint(tick).soft(w - 0.006, b.deep - 0.012, l, cx, y0, cz, 0.035);
  const R = 0.03, face = b.open + dir * -0.003, at = (fine: number) => (a: number, z: number): V3 => {
    const o = Math.max(0, a - A), turn = Math.min(o / R, Math.PI / 2), h = Math.max(0, o - R * Math.PI / 2), x = Math.min(a, A) - R + R * Math.sin(turn), q = dip(b, b.wall + dir * Math.min(a, A), z), hem = 0.05 + 0.016 * Math.sin(z * 9 + seed) + 0.008 * Math.sin(z * 26);
    const y = mix(b.top, (b.sat?.y ?? b.top) - 0.012, q) - (opt.hollow ?? 0.008) * Math.exp(-((a - A * 0.55) ** 2) / 0.03) * ease((z + 0.1) / 0.3) - R * (1 - Math.cos(turn)) - h * hem / 0.066; return [b.wall + dir * (Math.min(x, A) + (o ? 0.002 + h * 0.12 * (0.5 + 0.5 * Math.sin(z * 31 + seed)) : 0)), y + fine * (0.0026 * Math.sin(a * 41 + z * 23 + 1.5 * Math.sin(z * 19)) + 0.002 * Math.sin(a * 17 - z * 57) + 0.0045 * Math.exp(-(((z - 0.13 - a * 0.22) / 0.013) ** 2)) + 0.004 * Math.exp(-(((z + 0.02 + a * 0.3) / 0.012) ** 2)) * ease(a / 0.3)) * (o ? 0.4 : 1), z];
  };
  const wide = A + R * Math.PI / 2 + 0.066, up: V3 = [0, 1, 0], uv = (a: number, z: number): V2 => [a * FINE, z * FINE]; k.paint(linen(sheet)); spread(k, [0, A * 0.33, A * 0.66, A - 0.03, A, A + 0.024, A + 0.047, wide], steps(7, b.head + 0.004, z1), (a, z) => { const p = at(0)(a, z); return [p[0], p[1] - 0.003, p[2]]; }, up, { uv });
  k.near(k => {
    k.paint(linen(sheet, 0, 0.015)); const n = (v: number) => Math.round(v * (opt.fine ?? 1)); spread(k, [...steps(n(36), 0, A - 0.02), ...steps(n(12), A - 0.012, wide)], steps(n(52), b.head + 0.004, z1), at(1), up, { uv }); k.tube(steps(40, b.head + 0.01, z1).map(z => at(1)(wide, z)), 0.0018, 5);
    // Blue on cream, two thin and a thick, the way it has always been.
    k.paint(linen(0x3c5c88, 3, 0)); const s = dir, y1 = b.top - 0.04; for (let z = b.head + 0.05, i = 0; z < z1; z += 0.017, i++) { const h = i % 3 ? 0.0014 : 0.0034, a: V3 = [face + s * 0.0014, y0 + 0.035, z - h], d: V3 = [face + s * 0.0014, y0 + 0.035, z + h]; const p: [V3, V3, V3, V3] = [a, d, [a[0], y1, z + h], [a[0], y1, z - h]]; if (s > 0) p.reverse(); k.quad(...p); }
    k.paint(linen(0x6d7f8e, 3)); for (const y of [y0 + 0.031]) k.tube([[face - s * 0.002, y, b.head + 0.04], [face - s * 0.002, y, z1]], 0.0052, 6, false); k.paint(linen(0xe8e2d2, 2)); for (let z = b.head + 0.17; z < z1; z += 0.23) k.ball(0.004, 0.008, 0.008, face + s * 0.001, y0 + 0.1, z, 8, 5);
  });
}

/** A pillow in its case. `head` is where the back of a head has sunk in and how low; the case is open at the `mouth` end. */
export function pillow(k: Kit, o: { x: number; z: number; w: number; d: number; h: number; y: number; ry?: number; mouth: -1 | 1; head?: V3; c?: number; hem?: number; seed?: number; fine?: number }) {
  const { w, d, h, y, mouth } = o, hx = w / 2, hz = d / 2, seed = o.seed ?? 1, c = Math.cos(o.ry ?? 0), s = Math.sin(o.ry ?? 0), col = o.c ?? 0xdfe2df, lip = y + 0.026;
  const put = (x: number, v: number, z: number): V3 => [o.x + x * c + z * s, v, o.z - x * s + z * c], plan = (p: number, q: number): V2 => [hx * p * (1 - 0.05 * (1 - q * q) * p ** 4), hz * q * (1 - 0.075 * (1 - p * p) * q ** 4)], full = (p: number, q: number) => ((1 - Math.min(1, Math.abs(p)) ** 2.7) * (1 - Math.min(1, Math.abs(q)) ** 2.7)) ** 0.52, seam = (p: number, q: number) => lip + 0.012 * (p * q) ** 4 - 0.006 * (1 - p ** 8) * q ** 6;
  // Everything runs to the hollow: that is how you know a head has been there and not a hand.
  const rays = Array.from({ length: 15 }, (_, i) => ({ a: (i + 0.7 * (luck(i + seed * 9) - 0.5)) / 15 * Math.PI * 2, w: 0.07 + 0.09 * luck(i * 3 + seed), h: 0.0024 + 0.0034 * luck(i * 5 + seed), r: 0.15 + 0.1 * luck(i * 7 + seed) }));
  const top = (fine: number) => (p: number, q: number): V3 => {
    const [x, z] = plan(p, q), T = full(p, q); let v = seam(p, q) + T * (h - 0.026); const e = o.head, P = put(x, 0, z); if (e) { const X = P[0] - e[0], Z = P[2] - e[2], r = Math.hypot(X / 0.92, Z / 1.12), bowl = e[1] + 5.2 * r * r - 10 * r ** 4, a = Math.atan2(Z, X), k0 = 0.032, m = Math.max(k0 - Math.abs(v - bowl), 0) / k0, rim = 0.011 * Math.exp(-(((r - 0.155) / 0.045) ** 2)) * T; v = r < 0.2 ? Math.min(v + rim, bowl) - m * m * k0 * 0.25 : v + rim; for (const y of rays) { const t = Math.atan2(Math.sin(a - y.a), Math.cos(a - y.a)); v += fine * T * y.h * Math.exp(-((t * r / 0.013) ** 2)) * ease((r - 0.07) / 0.05) * (1 - ease((r - y.r) / 0.07)); } }
    else for (const y of rays) v += fine * T * y.h * 0.8 * Math.exp(-(((x * Math.cos(y.a) + z * Math.sin(y.a) - y.r * 0.7 + 0.06) / 0.014) ** 2)); // slept on, shaken once
    v += fine * T * (0.0022 * Math.sin(x * 61 + z * 37 + seed) + 0.0016 * Math.sin(x * 23 - z * 88)); const n = Math.max(Math.abs(p), Math.abs(q)); return put(x, v + fine * 0.002 * Math.sin((Math.abs(p) > Math.abs(q) ? z : x) * 95 + seed) * ease((n - 0.72) / 0.2) * (1 - ease((n - 0.95) / 0.05)), z);
  }, under = (p: number, q: number): V3 => { const [x, z] = plan(p, q); return put(x, mix(seam(p, q), y + 0.001, ease((1 - Math.max(Math.abs(p), Math.abs(q))) / 0.28)), z); };
  const bias = (n: number) => steps(n, -1, 1).map(t => Math.sin(t * Math.PI / 2) * 0.55 + t * 0.45), up: V3 = [0, 1, 0], uv = (p: number, q: number): V2 => [p * hx * FINE * 1.6, q * hz * FINE * 1.6], e = 0.006;
  k.paint(linen(col)); const plain = top(0); spread(k, bias(12), bias(10), (p, q) => { const v = plain(p, q); return [v[0], v[1] - 0.003 * full(p, q), v[2]]; }, up, { uv, eps: e }); spread(k, bias(6), bias(4), under, [0, -1, 0], { uv, eps: e });
  // The end you put the pillow in at.
  const end = (r: number, side: number, wave: number) => (q: number, f: number): V3 => { const [x, z] = plan(mouth, q); return put(x + mouth * f * r, lip + side * (0.0035 + wave * 0.007 * f * (1 - q * q) * (1.3 + Math.sin(q * 7 + seed))) - f * f * 0.012 + 0.012 * q ** 4, z * (1 - 0.02 * f)); }, long = o.hem ?? 0.055;
  for (const [n, f] of [[8, false], [34, true]] as const) { const lay = (k: Kit) => { k.paint(linen(col, 0, f ? 0.015 : 0.03)); for (const m of [1, -1]) for (const g of f ? [1, -1] : [m]) spread(k, steps(n, -0.97, 0.97), steps(f ? 5 : 1), (q, t) => { const p = end(long, m, 1)(q, t); return [p[0], p[1] + (f ? m * 0.0006 + (g === m ? m * 0.0006 : 0) : 0), p[2]]; }, [0, g, 0], { dim: g === m ? undefined : () => 0.6 }); }; if (f) k.near(lay); else lay(k); }
  k.near(k => {
    k.paint(linen(col, 0, 0.015)); const n = (v: number) => Math.round(v * (o.fine ?? 1)); spread(k, bias(n(46)), bias(n(36)), top(1), up, { uv, eps: e }); const ring: V3[] = []; for (const [a, b] of [[[-mouth, -1], [mouth, -1]], [[mouth, 1], [-mouth, 1]], [[-mouth, 1], [-mouth, -1]]]) for (const t of steps(a[0] === b[0] ? 14 : 22)) ring.push((([p, q]) => { const [x, z] = plan(p, q); return put(x * 1.004, seam(p, q), z * 1.004); })([mix(a[0], b[0], t), mix(a[1], b[1], t)] as V2)); for (const r of [ring.slice(0, 23), ring.slice(23, 46), ring.slice(46)]) k.tube(r, 0.0021, 5);
    k.paint(linen(0x5f7a94, 0, 0)); const out = end(long, 1, 1); for (let q = -0.95; q < 0.94; q += 0.034) { const a = add(out(q, 0.42), up, 0.002), b = add(out(q + 0.022, 0.42), up, 0.002), x = c * mouth * 0.0006, z = -s * mouth * 0.0006; k.quad([a[0] - x, a[1], a[2] - z], [b[0] - x, b[1], b[2] - z], [b[0] + x, b[1], b[2] + z], [a[0] + x, a[1], a[2] + z]).quad([a[0] + x, a[1], a[2] + z], [b[0] + x, b[1], b[2] + z], [b[0] - x, b[1], b[2] - z], [a[0] - x, a[1], a[2] - z]); }
    k.paint(linen(0xc9c3b2, 3)); spread(k, steps(8, -0.8, 0.8), [0, 1], (q, f) => { const p = end(long, 0, 0)(q, 0.12); return [p[0], p[1] - 0.006 + f * 0.012, p[2]]; }, [mouth * c, 0, -mouth * s]);
  });
}

/** A blanket with bands across it, sewn round the edge with wool. For the two who haven't got a quilt yet. */
export function blanket(k: Kit, c: Covers, a: number, bands: readonly (readonly [t: number, w: number, c: number])[], creases: readonly Crease[]) {
  const W = c.wide, L = c.long, fold = creased(creases), side = c.out(W * 0.45, L * 0.5), top = (s: number, t: number) => c.at(s, t, 0.006 + 0.002 * Math.sin(s * 19 + t * 27) + fold(s, t)), low = (s: number, t: number) => c.at(s, t, 0), marks = [0, ...bands.flatMap(([t, w]) => [t, t + w]), L];
  const lay = (k: Kit, at: typeof top, fine: boolean) => { for (let i = 0; i + 1 < marks.length; i++) { const l = marks[i + 1] - marks[i]; k.paint(linen(i % 2 ? bands[(i - 1) / 2][2] : a, 2, fine ? 0.015 : 0.03)); spread(k, steps(fine ? 38 : 9, 0, W), steps(Math.max(1, Math.round(l / (fine ? 0.032 : 0.13))), marks[i], marks[i + 1]), at, side, { uv: (s, t) => [s * 1.4, t * 1.4] }); } };
  lay(k, low, false); k.paint(linen(a, 2)); spread(k, steps(2, W - 0.12, W - 0.004), steps(10, 0.02, L - 0.02), (s, t) => c.at(s, t, -0.004), [-side[0], -side[1], -side[2]]);
  k.near(k => { lay(k, top, true); k.paint(linen(0xd9cfb8, 2, 0)); const sew = (p: V3, q: V3, n: V3) => { const w = cross(unit(sub(q, p)), n), a = 0.0011; k.quad(add(p, w, a), add(q, w, a), add(q, w, -a), add(p, w, -a)); }; for (let t = 0.03; t < L; t += 0.016) { const n = c.out(W, t); sew(add(top(W, t), n, 0.0008), add(top(W - 0.011, t), n, 0.0008), n); } k.tube(steps(60, 0.01, L).map(t => top(W, t)), 0.0026, 5); });
}
