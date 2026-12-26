// Carpentry for a street and a hill. Walls are drawn in a frame of their own:
// x runs along the wall, y is up, and +z is the side you are looking at.
import { NEAR, Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { P } from '../palette.ts';

export const TAU = Math.PI * 2, HALF = Math.PI / 2;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Repeatable noise that leaves the kit's own dice alone. */
export const hash = (a: number, b = 0, c = 0): number => { let h = Math.imul((Math.round(a * 97) ^ 0x9e3779b9) + Math.imul(Math.round(b * 89) + 71, 668265263) + Math.imul(Math.round(c * 83) + 13, 374761393) | 0, 1274126177); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
export const mix = (a: number, b: number, t: number): number => { const f = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s; return f(16) | f(8) | f(0); };
export const tint = (p: Paint, c: number, extra: Partial<Paint> = {}): Paint => ({ ...p, c, ...extra });
export const lit = (p: Paint, glow: number): Paint => ({ ...p, glow });

// ---- the bench
/** How many sides a round thing needs before somebody standing next to it stops counting. */
const sides = (r: number): number => Math.ceil(5 + 14 * Math.min(0.9, r) - 4 * Math.min(0.9, r) ** 2);
class Bench extends Kit {
  override lathe(profile: V2[], seg = 12, x = 0, y = 0, z = 0, opt: { caps?: boolean; flat?: boolean; arc?: number; glow?: (ring: number) => number } = {}): this { if (this.close) return super.lathe(profile, seg, x, y, z, opt); let r = 0; for (const p of profile) r = Math.max(r, p[0]); return super.lathe(profile, opt.arc ? Math.min(seg, Math.max(3, Math.ceil(sides(r) * opt.arc / TAU))) : Math.min(seg, sides(r)), x, y, z, opt); }
  override ball(rx: number, ry = rx, rz = rx, x = 0, y = 0, z = 0, seg = 10, rows = 7): this { if (this.close) return super.ball(rx, ry, rz, x, y, z, seg, rows); const n = sides(Math.max(rx, ry, rz)); return super.ball(rx, ry, rz, x, y, z, Math.min(seg, n), Math.min(rows, Math.max(3, Math.round(n * 0.56)))); }
  override torus(R: number, r: number, x = 0, y = 0, z = 0, seg = 16, round = 7, arc = TAU): this { return this.close ? super.torus(R, r, x, y, z, seg, round, arc) : super.torus(R, r, x, y, z, Math.min(seg, Math.max(3, Math.ceil((sides(R) + 2) * arc / TAU))), Math.min(round, r < 0.02 ? 3 : r < 0.05 ? 4 : 6), arc); }
  /** Small upholstery is square; nobody sits on a jam jar. The rest is eased on top, where a hand would be. */
  override soft(w: number, h: number, d: number, x = 0, y = 0, z = 0, bevel = 0.02): this {
    if (this.close) return super.soft(w, h, d, x, y, z, bevel);
    if (bevel <= 0.012 || Math.max(w, h, d) < 0.24) return this.box(w, h, d, x, y, z); dip(this); const b = Math.min(bevel, w / 2.2, h / 2.2, d / 2.2), X = w / 2, Z = d / 2;
    const ring = (n: number, yy: number): V3[] => { const a = X - n, c = Z - n; return [[x - a + b, yy, z + c], [x + a - b, yy, z + c], [x + a, yy, z + c - b], [x + a, yy, z - c + b], [x + a - b, yy, z - c], [x - a + b, yy, z - c], [x - a, yy, z - c + b], [x - a, yy, z + c - b]]; }, top = ring(b, y + h);
    return this.skin([ring(0, y), ring(0, y + h - b), top], { flat: true, keep: true }).fan(top);
  }
  /** A plain lid needs no hub. */
  override fan(ring: V3[], flip = false): this { return this.close ? super.fan(ring, flip) : this.cover(ring, flip); }
  protected override cover(ring: V3[], flip: boolean): this {
    const n = ring.length, o = ring[0]; if (n > 16 || this.close) return super.cover(ring, flip); const N: V3 = [0, 0, 0], x = (a: V3, b: V3, c: V3): V3 => { const p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]; return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; }; let far = 0;
    for (let i = 1; i + 1 < n; i++) { const q = x(o, ring[i], ring[i + 1]); N[0] += q[0]; N[1] += q[1]; N[2] += q[2]; far = Math.max(far, Math.hypot(ring[i][0] - o[0], ring[i][1] - o[1], ring[i][2] - o[2])); } if (far < 0.004) return this; const L = Math.hypot(...N) || 1; for (let i = 0; i < n; i++) { const a = ring[i], q = x(a, ring[(i + 1) % n], ring[(i + 2) % n]); if (q[0] * N[0] + q[1] * N[1] + q[2] * N[2] < 0 || Math.abs((a[0] - o[0]) * N[0] + (a[1] - o[1]) * N[1] + (a[2] - o[2]) * N[2]) / L > far * 0.06) return super.cover(ring, flip); }
    const r = flip ? [...ring].reverse() : ring; for (let i = 1; i + 1 < n; i += 2) this.quad(r[0], r[i], r[i + 1], r[Math.min(i + 2, n - 1)], true); return this;
  }
  /** Leave out what has no size: the points of cones, the poles of balls. */
  override build(): Mesh {
    const m = super.build(), p = m.position, q = m.index, n = q.length / 3, thin = new Uint8Array(n), d = (a: number, b: number) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); for (let t = 0; t < n; t++) { const a = d(q[t * 3], q[t * 3 + 1]), b = d(q[t * 3 + 1], q[t * 3 + 2]), c = d(q[t * 3 + 2], q[t * 3]), lo = Math.min(a, b, c), hi = Math.max(a, b, c); thin[t] = lo < 1e-5 ? 2 : m.more?.[q[t * 3] * 4 + 3] !== NEAR && lo < 0.0022 && lo < hi * 0.12 ? 1 : 0; }
    const near = (t: number, u: number) => u >= 0 && u < n && !thin[u] && [0, 1, 2].filter(i => [0, 1, 2].some(j => q[t * 3 + i] === q[u * 3 + j])).length > 1, out: number[] = []; for (let t = 0; t < n; t++) if (!(thin[t] === 2 || thin[t] && (near(t, t - 1) || near(t, t + 1)))) out.push(q[t * 3], q[t * 3 + 1], q[t * 3 + 2]); return { ...m, index: new Uint32Array(out) };
  }
  /** Thin sticks have no ends to speak of. */
  override beam(a: V3, b: V3, w: number, h = w, keep = false): this {
    if (this.close || Math.max(w, h) > 0.036) return super.beam(a, b, w, h, keep); const f: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...f); if (l < 1e-6) return this; const fx = f[0] / l, fy = f[1] / l, fz = f[2] / l; let sx = -fz, sz = fx; const q = Math.hypot(sx, sz); if (q < 1e-3) { sx = 1; sz = 0; } else { sx /= q; sz /= q; }
    const ux = -sz * fy, uy = sz * fx - sx * fz, uz = sx * fy, c = (e: V3, i: number, j: number): V3 => [e[0] + sx * i * w / 2 + ux * j * h / 2, e[1] + uy * j * h / 2, e[2] + sz * i * w / 2 + uz * j * h / 2]; if (!keep) dip(this);
    return this.quad(c(a, -1, 1), c(b, -1, 1), c(b, -1, -1), c(a, -1, -1), true).quad(c(a, 1, -1), c(b, 1, -1), c(b, 1, 1), c(a, 1, 1), true).quad(c(a, 1, 1), c(b, 1, 1), c(b, -1, 1), c(a, -1, 1), true).quad(c(a, -1, -1), c(b, -1, -1), c(b, 1, -1), c(a, 1, -1), true);
  }
  override tube(path: V3[], r: number | ((t: number) => number), seg = 6, caps = true): this { const q = this.close ? 1 : typeof r === 'number' ? r : Math.max(r(0), r(0.5), r(1)); return super.tube(path, r, Math.min(seg, q < 0.02 ? 3 : q < 0.04 ? 4 : q < 0.08 ? 5 : seg), caps); }
}
/** Everything on this side of the river starts here. */
export const bench = (seed: number): Kit => new Bench(seed);

// ---- flat things and square things

/** Settle one shade so that several faces share it. */
export const dip = (k: Kit): Kit => k.letters('', 1);
/** A sheet whose courses run level from its left edge and down from its top. Bottom left, bottom right, top right, top left. */
export const panel = (k: Kit, a: V3, b: V3, c: V3, d: V3): Kit => k.skin([[d, a], [c, b]], { closed: false });
/** A block against a wall. Name the faces that never show: f b l r u d. */
export function bar(k: Kit, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skip = 'b'): Kit {
  dip(k); const no = (n: string) => skip.includes(n);
  if (!no('f')) k.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], true);
  if (!no('b')) k.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], true);
  if (!no('l')) k.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], true);
  if (!no('r')) k.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], true);
  if (!no('u')) k.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], true);
  if (!no('d')) k.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], true);
  return k;
}
/** Flat on the ground, or on a table. */
export const lay = (k: Kit, x0: number, z0: number, x1: number, z1: number, y: number): Kit => k.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
/** Paint on a wall: an upright rectangle facing +z. */
export const card = (k: Kit, x0: number, y0: number, x1: number, y1: number, z = 0): Kit => k.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
export const rod = (k: Kit, a: V3, b: V3, r: number, seg = 4): Kit => k.tube([a, b], r, seg, false);
export const pipe = (k: Kit, path: V3[], r: number, seg = 5): Kit => k.tube(path, r, seg, false);
/** A painted line in local XY. */
export const stroke = (k: Kit, a: V2, b: V2, w: number, z = 0): Kit => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ox = -dy / l * w / 2, oy = dx / l * w / 2; return k.quad([a[0] - ox, a[1] - oy, z], [b[0] - ox, b[1] - oy, z], [b[0] + ox, b[1] + oy, z], [a[0] + ox, a[1] + oy, z]); };
/** A painted line on the ground. */
export const stripe = (k: Kit, a: V2, b: V2, w: number, y: number, y1 = y): Kit => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, ox = -dz / l * w / 2, oz = dx / l * w / 2; return k.quad([a[0] + ox, y, a[1] + oz], [b[0] + ox, y1, b[1] + oz], [b[0] - ox, y1, b[1] - oz], [a[0] - ox, y, a[1] - oz]); };
/** A flat shape facing +z, points counter-clockwise. */
export const plate = (k: Kit, pts: V2[], z = 0): Kit => dip(k).fan(pts.map(([x, y]): V3 => [x, y, z]));
/** A flat shape on the ground, points clockwise on the plan. */
export const patch = (k: Kit, pts: V2[], y: number): Kit => dip(k).fan(pts.map(([x, z]): V3 => [x, y, z]));
/** Something spilt, worn or damp. */
export function blot(k: Kit, x: number, y: number, z: number, rx: number, rz: number, paint: Paint, n = 9, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn); k.paint(paint); patch(k, Array.from({ length: n }, (_, i): V2 => { const a = -i / n * TAU, q = 0.72 + k.rand() * 0.46, u = Math.cos(a) * rx * q, v = Math.sin(a) * rz * q; return [x + u * c - v * s, z + u * s + v * c]; }), y);
}

// ---- walls

/** An opening: left, bottom, width, height. */
export interface Hole { x: number; y: number; w: number; h: number }
/** Stand outside and face a wall. The seen side is on your right as you walk from the first point to the second. */
export function wall(k: Kit, ax: number, az: number, bx: number, bz: number, y: number, build: (k: Kit, length: number) => void) {
  const dx = bx - ax, dz = bz - az;
  k.at(ax, y, az, Math.atan2(-dz, dx), k => build(k, Math.hypot(dx, dz)));
}
/** Brick and course. Openings in brickwork land on these. */
export const BRICK = 0.225, COURSE = 0.156;
export const snap = (o: Hole): Hole => ({ x: Math.round(o.x / BRICK) * BRICK, y: Math.round(o.y / COURSE) * COURSE, w: Math.max(1, Math.round(o.w / BRICK)) * BRICK, h: Math.max(1, Math.round(o.h / COURSE)) * COURSE });

const cuts = (lo: number, hi: number, at: number[]) => [lo, ...at.filter(v => v > lo + 0.005 && v < hi - 0.005).sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 0.004), hi];
function rest(lo: number, hi: number, gone: [number, number][]): [number, number][] {
  const out: [number, number][] = []; let at = lo;
  for (const [a, b] of gone.sort((p, q) => p[0] - q[0])) { if (a > at + 0.004) out.push([at, Math.min(a, hi)]); at = Math.max(at, b); if (at >= hi) break; }
  if (at < hi - 0.004) out.push([at, hi]);
  return out;
}
export interface Gable { at: number; peak: number }
const profile = (L: number, eave: number, g?: Gable) => ({
  left: (y: number) => !g || y <= eave ? 0 : g.at * (y - eave) / (g.peak - eave),
  right: (y: number) => !g || y <= eave ? L : L - (L - g.at) * (y - eave) / (g.peak - eave),
  top: (x: number) => !g ? eave : x < g.at ? eave + (g.peak - eave) * x / Math.max(g.at, 1e-3) : g.peak - (g.peak - eave) * (x - g.at) / Math.max(L - g.at, 1e-3),
});
/** How far a board runs up behind the one above it, so that nobody can look in between them. */
const TUCK = 0.075;
/** The board just laid goes darker toward its top edge, where the next one shelters it. No extra faces, so every wall can have it. */
const under = (k: Kit) => { const q = k as unknown as { nv: number; col: Uint8Array }; for (const i of [q.nv - 2, q.nv - 1]) { for (let j = 0; j < 3; j++) q.col[i * 4 + j] *= 0.7; q.col[i * 4 + 3] *= 0.5; } };
/** Lapped weatherboard, each board its own length and shade. */
export function lapped(k: Kit, paint: Paint, L: number, y0: number, eave: number, holes: readonly Hole[] = [], opt: { row?: number; lap?: number; run?: number; gable?: Gable; odd?: Paint; odds?: number } = {}) {
  const lap = opt.lap ?? 0.024, run = opt.run ?? 4, s = profile(L, eave, opt.gable), top = opt.gable?.peak ?? eave, n = Math.max(1, Math.round((top - y0) / ((opt.row ?? 0.2) * (opt.run ? 1.22 : 1)))), h = (top - y0) / n;
  for (let i = 0; i < n; i++) {
    const lo = y0 + i * h, out = (y: number) => 0.002 + lap * (1 - (y - lo) / h), at = cuts(lo, lo + h, holes.flatMap(o => [o.y, o.y + o.h]));
    for (let c = 0; c + 1 < at.length; c++) {
      const a = at[c], b = at[c + 1], mid = (a + b) / 2, x0 = s.left(a), x1 = s.right(a), sills = b === lo + h ? holes.filter(o => o.y > b - 1e-4 && o.y < b + TUCK) : []; if (x1 - x0 < 0.03) continue;
      for (const [p, q] of rest(x0, x1, holes.filter(o => o.y < mid && o.y + o.h > mid).map((o): [number, number] => [o.x, o.x + o.w]))) {
        let x = p, step = run * (0.35 + k.rand() * 0.75);
        while (x < q - 0.01) {
          const e = Math.min(q - (x + step) < 0.6 ? q : x + step, ...sills.flatMap(o => [o.x, o.x + o.w]).filter(v => v > x + 0.01)), up = b === lo + h && i + 1 < n ? Math.min(b + TUCK, ...sills.filter(o => o.x < e - 0.005 && o.x + o.w > x + 0.005).map(o => o.y)) : b, tl = Math.max(x, x === x0 ? s.left(up) : x), tr = Math.min(e, e === x1 ? s.right(up) : e);
          k.paint(opt.odd && k.rand() < (opt.odds ?? 0) ? opt.odd : paint).quad([x, a, out(a)], [e, a, out(a)], [Math.max(tr, tl), up, out(up)], [tl, up, out(up)]); if (i + 1 < n) under(k);
          x = e; step = run * (0.7 + k.rand() * 0.5);
        }
      }
    }
  }
}
/** Brick, plaster, iron or bare board in upright strips, cut round the openings. */
export function plain(k: Kit, paint: Paint, L: number, y0: number, eave: number, holes: readonly Hole[] = [], opt: { gable?: Gable; z?: number; raw?: boolean; split?: number[]; x0?: number } = {}) {
  // A gable goes on by itself, laid flat and stood up, so that its courses stay level.
  const g = opt.raw ? undefined : opt.gable, s = profile(L, eave, g ? undefined : opt.gable), z = opt.z ?? 0, from = opt.x0 ?? 0, at = cuts(from, L, [...holes.flatMap(o => [o.x, o.x + o.w]), ...(opt.gable && !g ? [opt.gable.at] : []), ...(opt.split ?? [])]); k.paint(paint); if (paint.vary === undefined || paint.vary > 0.05) k.paint({ ...paint, vary: 0.025 });
  for (let c = 0; c + 1 < at.length; c++) {
    const a = at[c], b = at[c + 1], mid = (a + b) / 2, t = Math.min(s.top(a), s.top(b));
    for (const [p, q] of rest(y0, t, holes.filter(o => o.x < mid && o.x + o.w > mid).map((o): [number, number] => [o.y, o.y + o.h]))) {
      const end = q >= t - 0.001, A: V3 = [a, p, z], B: V3 = [b, p, z], C: V3 = [b, end ? s.top(b) : q, z], D: V3 = [a, end ? s.top(a) : q, z];
      if (opt.raw) k.quad(A, B, C, D); else panel(k, A, B, C, D);
    }
  }
  if (g) { k.push().move(0, 0, z).pitch(-HALF); dip(k).fan([[from, 0, eave], [L, 0, eave], [g.at, 0, g.peak]]); k.pop(); }
}
/** The faces you see in the thickness of a wall. */
export function reveal(k: Kit, paint: Paint, o: Hole, deep: number, skip = '') {
  const x1 = o.x + o.w, y1 = o.y + o.h, t = -deep; k.paint(paint); dip(k);
  if (!skip.includes('l')) k.quad([o.x, o.y, 0], [o.x, o.y, t], [o.x, y1, t], [o.x, y1, 0], true); if (!skip.includes('r')) k.quad([x1, o.y, t], [x1, o.y, 0], [x1, y1, 0], [x1, y1, t], true);
  if (!skip.includes('u')) k.quad([o.x, y1, 0], [o.x, y1, t], [x1, y1, t], [x1, y1, 0], true); if (!skip.includes('d')) k.quad([o.x, o.y, t], [o.x, o.y, 0], [x1, o.y, 0], [x1, o.y, t], true);
}
/** Boards round an opening: jambs, a head that sheds rain, a sill that throws it clear. */
export function trim(k: Kit, paint: Paint, o: Hole, opt: { w?: number; d?: number; sill?: number; head?: number } = {}) {
  const w = opt.w ?? 0.1, d = opt.d ?? 0.04, y1 = o.y + o.h, x1 = o.x + o.w, sill = opt.sill ?? 0.09; k.paint(paint);
  bar(k, o.x - w, o.x, o.y, y1, 0, d, 'bud'); bar(k, x1, x1 + w, o.y, y1, 0, d, 'bud'); bar(k, o.x - w - 0.02, x1 + w + 0.02, y1, y1 + w * 1.1, 0, d + 0.01, 'bulr'); bar(k, o.x - w - 0.05, x1 + w + 0.05, y1 + w * 1.1, y1 + w * 1.1 + 0.03, 0, d + (opt.head ?? 0.06), 'bulr');
  if (sill > 0) bar(k, o.x - w - 0.03, x1 + w + 0.03, o.y - 0.055, o.y, 0, d + sill, 'blr');
}
/** Sash bars as you see them from the street: a frame, a meeting rail, what divides the panes. */
export function sash(k: Kit, paint: Paint, o: Hole, opt: { nx?: number; ny?: number; z?: number; f?: number; b?: number; up?: number; deep?: boolean } = {}) {
  const z = opt.z ?? -0.06, f = opt.f ?? 0.055, b = opt.b ?? 0.024, x1 = o.x + o.w, y1 = o.y + o.h, nx = opt.nx ?? 2, ny = opt.ny ?? 2, mid = o.y + o.h / 2, up = opt.up ?? 0; k.paint(paint);
  if (opt.deep) { const d = 0.05; for (const x of [o.x, x1 - f]) bar(k, x, x + f, o.y, y1, z - d, z, 'ud'); bar(k, o.x + f, x1 - f, o.y, o.y + f, z - d, z, 'lrd'); bar(k, o.x + f, x1 - f, y1 - f, y1, z - d, z, 'lru'); for (let i = 1; i < nx; i++) { const x = o.x + o.w * i / nx; bar(k, x - b / 2, x + b / 2, o.y + f, y1 - f, z - d * 0.8, z - 0.006, 'ud'); } for (let i = 1; i < ny; i++) { const y = o.y + o.h * i / ny, h = i * 2 === ny ? f * 0.8 : b; bar(k, o.x + f, x1 - f, y - h / 2, y + h / 2, z - d * 0.8, z - 0.003, 'lr'); } return; }
  card(k, o.x, o.y, o.x + f, y1, z); card(k, x1 - f, o.y, x1, y1, z); card(k, o.x + f, y1 - f, x1 - f, y1, z);
  // The lower half slides. `up` is how far somebody has pushed it.
  const lo = o.y + up; card(k, o.x + f, lo, x1 - f, lo + f, z - 0.012); card(k, o.x + f, mid + up - f * 0.45, x1 - f, mid + up + f * 0.45, z + 0.004); if (up > 0.02) card(k, o.x + f, mid - f * 0.35, x1 - f, mid + f * 0.35, z - 0.004);
  for (let i = 1; i < nx; i++) card(k, o.x + o.w * i / nx - b / 2, lo + f, o.x + o.w * i / nx + b / 2, y1 - f, z - 0.004); for (let i = 1; i < ny; i++) if (i * 2 !== ny) card(k, o.x + f, o.y + o.h * i / ny - b / 2, x1 - f, o.y + o.h * i / ny + b / 2, z - 0.004);
}
/** Old glass, no two panes quite in the same plane. */
export function panes(k: Kit, paint: Paint, o: Hole, nx = 2, ny = 2, z = -0.075, odd?: (i: number, j: number) => Paint | undefined) {
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const e = () => z + (k.rand() - 0.5) * 0.012, x0 = o.x + o.w * i / nx, x1 = o.x + o.w * (i + 1) / nx, y0 = o.y + o.h * j / ny, y1 = o.y + o.h * (j + 1) / ny; const other = odd?.(i, j); if (other) k.paint(other).quad([x0, y0, e()], [x1, y0, e()], [x1, y1, e()], [x0, y1, e()]); else k.paint(paint).pane(x0, y0, x1, y1, e(), o, e() - z); }
}
/** Hanging cloth with folds in it. `gather` narrows it at the bottom, tied back. */
export function curtain(k: Kit, paint: Paint, x0: number, x1: number, y0: number, y1: number, z: number, opt: { folds?: number; deep?: number; both?: boolean; gather?: number; tie?: 'l' | 'r' } = {}) {
  const n = opt.folds ?? Math.max(3, Math.round(Math.abs(x1 - x0) / 0.11)), deep = opt.deep ?? 0.035, w = x1 - x0, g = opt.gather ?? 0, row = (y: number, q: number, o: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n, x = opt.tie === 'r' ? x1 - w * q * (1 - t) : x0 + w * q * t; return [x, y + (i % 2 ? 0 : 0.008), z + (i % 2 ? deep : 0) * o]; });
  const rows = g > 0 ? [row(y1, 1, 0.7), row(lerp(y0, y1, 0.42), 1 - g, 1.1), row(y0, 1 - g * 0.6, 1.3)] : [row(y1, 1, 0.6), row(y0, 0.97, 1.2)];
  k.paint(paint); const flat = rows.length === 2; for (let r = 0; r + 1 < rows.length; r++) { k.skin([rows[r + 1], rows[r]], { closed: false, flat, keep: r > 0 }); if (opt.both) k.skin([rows[r], rows[r + 1]], { closed: false, flat, keep: true }); }
}
/** A room seen through a window and never entered. Lit from its own lamp once the lamps are lit. */
export function nook(k: Kit, o: Hole, opt: { wall: number; lit?: number; d?: number; wide?: number; up?: number; down?: number; z?: number; roof?: number; floor?: number; sky?: number }, fill?: (k: Kit, r: { x0: number; x1: number; y0: number; y1: number; z: number; lit: number }) => void) {
  const d = opt.d ?? 1.4, z = opt.z ?? -0.1, x0 = o.x - (opt.wide ?? 0.5), x1 = o.x + o.w + (opt.wide ?? 0.5), y0 = o.y - (opt.down ?? 0.2), y1 = o.y + o.h + (opt.up ?? 0.3), b = z - d, g = opt.lit ?? 0, W: Paint = { c: opt.wall, m: M.stone, vary: 0.02 };
  k.openSky(opt.sky ?? 0.16); const dim = (c: number, t: number) => mix(c, 0x20150f, t);
  k.paint({ ...W, glow: g }); card(k, x0, y0, x1, y1, b); k.paint({ ...W, c: dim(opt.wall, 0.12), glow: g * 0.8 }).quad([x0, y0, z], [x0, y0, b], [x0, y1, b], [x0, y1, z]).quad([x1, y0, b], [x1, y0, z], [x1, y1, z], [x1, y1, b]);
  k.paint({ c: opt.roof ?? 0xd8ccb0, m: M.wood, glow: g * 0.9, vary: 0.02 }).quad([x0, y1, z], [x0, y1, b], [x1, y1, b], [x1, y1, z]); if ((opt.down ?? 0.2) > 0.05) k.paint({ c: opt.floor ?? 0x5b4434, m: M.wood, glow: g * 0.5 }).quad([x0, y0, b], [x0, y0, z], [x1, y0, z], [x1, y0, b]);
  fill?.(k, { x0, x1, y0, y1, z: b, lit: g }); k.openSky(1);
}

/** A panelled door in its frame. Origin of the frame at the foot of the opening. */
export function door(k: Kit, paint: Paint, o: Hole, opt: { z?: number; ajar?: number; hinge?: 'l' | 'r'; glass?: Paint; knob?: Paint; flap?: boolean; panel?: number; rows?: readonly number[]; kick?: Paint; deep?: number } = {}) {
  const z = opt.z ?? -0.1, w = o.w, h = o.h, right = opt.hinge === 'r', t = opt.deep ?? 0.045, rows = opt.rows ?? [0.12, 0.44, 0.52, 0.92], inset: Paint = { ...paint, c: mix(paint.c, 0x15100c, 0.24) };
  if (k.home?.dark) opt = { ...opt, ajar: 0 }; k.at(right ? o.x + w : o.x, o.y, z, (opt.ajar ?? 0) * (right ? -1 : 1), k => {
    const s = right ? -1 : 1, X = (u: number): [number, number] => s > 0 ? [u, 0] : [-w + u, 0], q = (a: number, b: number, c: number, d: number, zz: number) => card(k, X(a)[0], b, X(c)[0], d, zz);
    k.paint(paint); bar(k, X(0)[0], X(w)[0], 0.012, h - 0.01, -t, 0, 'ud'); if ((opt.ajar ?? 0) > 1) k.solid(w * 0.6, 0.06, s * w * 0.68, -t / 2, 0, h);
    for (let i = 0; i + 1 < rows.length; i += 2) { const a = rows[i] * h, b = rows[i + 1] * h, top = i + 2 >= rows.length, two = !(top && opt.glass) && w > 0.7; for (const [u, v] of two ? [[0.1, w / 2 - 0.045], [w / 2 + 0.045, w - 0.1]] : [[0.11, w - 0.11]]) { k.paint(top && opt.glass ? opt.glass : inset); q(u, a, v, b, 0.003); if (!(top && opt.glass)) { k.paint(paint); q(u + 0.045, a + 0.05, v - 0.045, b - 0.05, 0.006); } } }
    if (opt.kick) { k.paint(opt.kick); q(0.06, 0.03, w - 0.06, 0.17, 0.005); }
    const kx = X(w - 0.075)[0]; k.paint(opt.knob ?? P.brass); k.push().move(kx, h * 0.47, 0.014).pitch(HALF).lathe([[0.014, 0], [0.029, 0.026], [0.002, 0.05]], 7, 0, 0, 0, { caps: false }).pop(); card(k, kx - 0.022, h * 0.47 - 0.09, kx + 0.022, h * 0.47 + 0.06, 0.007);
    if (opt.flap) { bar(k, X(w / 2 - 0.12)[0], X(w / 2 + 0.12)[0], h * 0.47, h * 0.47 + 0.055, 0, 0.012); }
    k.paint(P.iron); const hx = X(0)[0]; for (const y of [0.16, 0.84]) bar(k, hx - 0.012, hx + 0.012, h * y - 0.05, h * y + 0.05, 0, 0.014);
  }); if (k.home?.boarded) nailed(k, o);
}
/** Planks across a doorway, nailed by somebody in a hurry to be somewhere else. */
export const nailed = (k: Kit, o: Hole, z = 0.03) => { for (const [i, v] of [0.62, 1.12, 1.62].entries()) k.at(o.x + o.w / 2, o.y + v, z + i * 0.004, 0, k => { k.roll((k.rand() - 0.5) * 0.16).paint(i === 1 ? P.pale : P.pier); bar(k, -o.w / 2 - 0.16, o.w / 2 + 0.16, -0.075, 0.075, 0, 0.022, 'b'); k.paint(P.rust); for (const x of [-o.w / 2 - 0.08, o.w / 2 + 0.08]) for (const y of [-0.035, 0.035]) card(k, x - 0.006, y - 0.006, x + 0.006, y + 0.006, 0.0235); }); };

// ---- roofs

/** One side of a roof laid in sheets. a, b the eave left to right as you face it; c, d the ridge right to left. */
export function pitch(k: Kit, paint: Paint, a: V3, b: V3, c: V3, d: V3, opt: { sheet?: number; odd?: Paint; odds?: number; thick?: number; under?: Paint; edge?: Paint; lift?: number; bare?: string } = {}) {
  const at = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / (opt.sheet ?? 1.8))), t = opt.thick ?? 0.08, up = opt.lift ?? 0.012;
  for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, h = i % 2 ? up : 0, y = (v: V3): V3 => [v[0], v[1] + h, v[2]]; k.paint(opt.odd && k.rand() < (opt.odds ?? 0.12) ? opt.odd : paint); panel(k, y(at(a, b, p)), y(at(a, b, q)), y(at(d, c, q)), y(at(d, c, p))); }
  const lo = (v: V3): V3 => [v[0], v[1] - t, v[2]], bare = opt.bare ?? '';
  if (!bare.includes('u')) k.paint(opt.under ?? P.timber).quad(lo(b), lo(a), lo(d), lo(c));
  k.paint(opt.edge ?? P.white); if (!bare.includes('e')) k.quad(lo(a), lo(b), b, a); if (!bare.includes('r')) k.quad(lo(b), lo(c), c, b); if (!bare.includes('l')) k.quad(lo(d), lo(a), a, d);
}
/** Two pitches and a ridge. `along` is the way the ridge runs. Overhangs are measured on the plan. */
export function gabled(k: Kit, paint: Paint, x0: number, x1: number, z0: number, z1: number, eave: number, ridge: number, along: 'x' | 'z', opt: { over?: number; rake?: number; barge?: Paint; cap?: Paint; tails?: Paint } & Parameters<typeof pitch>[6] = {}) {
  const o = opt.over ?? 0.42, r = opt.rake ?? 0.3, barge = opt.barge ?? P.white, span = along === 'x' ? z1 - z0 : x1 - x0, fall = (ridge - eave) / (span / 2), low = eave - fall * o + 0.04, top = ridge + 0.04;
  const run = along === 'x' ? [x0 - r, x1 + r] : [z0 - r, z1 + r], mid = along === 'x' ? (z0 + z1) / 2 : (x0 + x1) / 2, lo = along === 'x' ? z0 - o : x0 - o, hi = along === 'x' ? z1 + o : x1 + o, at = (u: number, v: number, y: number): V3 => along === 'x' ? [u, y, v] : [v, y, u], [p, q] = run, sheet = { ...opt };
  if (along === 'x') { pitch(k, paint, at(p, hi, low), at(q, hi, low), at(q, mid, top), at(p, mid, top), sheet); pitch(k, paint, at(q, lo, low), at(p, lo, low), at(p, mid, top), at(q, mid, top), sheet); }
  else { pitch(k, paint, at(q, hi, low), at(p, hi, low), at(p, mid, top), at(q, mid, top), sheet); pitch(k, paint, at(p, lo, low), at(q, lo, low), at(q, mid, top), at(p, mid, top), sheet); }
  // Barge boards at both ends, a cap along the top.
  k.paint(barge); for (const e of [p + 0.012, q - 0.012]) { k.beam(at(e, lo + 0.02, low - 0.05), at(e, mid, top - 0.05), 0.035, 0.17, true); k.beam(at(e, hi - 0.02, low - 0.05), at(e, mid, top - 0.05), 0.035, 0.17, true); }
  k.paint(opt.cap ?? paint); const w = 0.15, dy = fall * w * 0.8; if (along === 'x') { k.quad(at(p, mid + w, top - dy + 0.035), at(q, mid + w, top - dy + 0.035), at(q, mid, top + 0.045), at(p, mid, top + 0.045)); k.quad(at(q, mid - w, top - dy + 0.035), at(p, mid - w, top - dy + 0.035), at(p, mid, top + 0.045), at(q, mid, top + 0.045)); } else { k.quad(at(q, mid + w, top - dy + 0.035), at(p, mid + w, top - dy + 0.035), at(p, mid, top + 0.045), at(q, mid, top + 0.045)); k.quad(at(p, mid - w, top - dy + 0.035), at(q, mid - w, top - dy + 0.035), at(q, mid, top + 0.045), at(p, mid, top + 0.045)); }
  if (opt.tails) { k.paint(opt.tails); const n = Math.round((q - p) / 0.62); for (let i = 0; i <= n; i++) { const u = p + 0.1 + (q - p - 0.2) * i / n; for (const [e, s] of [[lo, 1], [hi, -1]] as const) k.beam(at(u, e + s * 0.03, low - 0.1), at(u, e + s * (o + 0.02), low - 0.1 + fall * o), 0.05, 0.09, true); } }
}
/** Gutter with a sag in it, and the pipe that takes it down. */
export function gutter(k: Kit, paint: Paint, a: V3, b: V3, out: V3, foot?: { at: 'a' | 'b'; to: V3 }) {
  const n = 4, r = 0.055, row = (t: number): V3[] => { const p: V3 = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 0.02 * Math.sin(t * Math.PI), lerp(a[2], b[2], t)]; return Array.from({ length: n + 1 }, (_, i): V3 => { const g = Math.PI + i / n * Math.PI, c = Math.cos(g) * r, s = Math.sin(g) * r; return [p[0] - out[0] * (c - r), p[1] + s, p[2] - out[2] * (c - r)]; }); };
  k.paint(paint).skin([row(1), row(0.5), row(0)], { closed: false }); k.skin([row(0), row(0.5), row(1)], { closed: false, keep: true });
  if (foot) { const s = foot.at === 'a' ? a : b, t = foot.to; k.tube([[s[0] + out[0] * r, s[1] - r, s[2] + out[2] * r], [s[0] + out[0] * r, s[1] - 0.14, s[2] + out[2] * r], [t[0], s[1] - 0.42, t[2]], [t[0], t[1] + 0.12, t[2]], [t[0] + out[0] * 0.12, t[1] + 0.03, t[2] + out[2] * 0.12]], 0.035, 6, false); }
}
export function chimney(k: Kit, x: number, z: number, y0: number, y1: number, w = 0.62, d = 0.5, paint: Paint = P.brick, pots = 1) {
  const s = (a: number, b: number, c: number, e: number) => panel(k, [a, y0, b], [c, y0, e], [c, y1, e], [a, y1, b]); k.paint({ ...paint, vary: 0.02 }); s(x - w / 2, z + d / 2, x + w / 2, z + d / 2); s(x + w / 2, z - d / 2, x - w / 2, z - d / 2); s(x + w / 2, z + d / 2, x + w / 2, z - d / 2); s(x - w / 2, z - d / 2, x - w / 2, z + d / 2);
  k.paint(tint(paint, mix(paint.c, 0x2a2422, 0.3))).box(w + 0.1, 0.1, d + 0.1, x, y1 - 0.02, z); for (let i = 0; i < pots; i++) k.paint(tint(P.brick, 0xa0604a, { m: M.stone })).lathe([[0.11, 0], [0.085, 0.3], [0.11, 0.34], [0.09, 0.34]], 8, x + (i - (pots - 1) / 2) * 0.3, y1 + 0.08, z);
}

// ---- porches, steps, rails

/** A flight from the ground up to +y at z = 0, coming down toward +z. Treads you could sit on. */
export function steps(k: Kit, w: number, rise: number, n: number, tread: number, paint: Paint, opt: { risers?: Paint; cheek?: Paint; floor?: boolean; worn?: number } = {}) {
  const h = rise / n; for (let i = 0; i < n; i++) { const y = rise - i * h, z = i * tread; if (i === 0) continue; k.paint(paint); bar(k, -w / 2, w / 2, y - 0.045, y, z - tread - 0.01, z + 0.025, 'bd'); }
  if (opt.risers) for (let i = 0; i < n; i++) { const y = rise - i * h; k.paint(opt.risers); card(k, -w / 2 + 0.03, y - h, w / 2 - 0.03, y - 0.045, i * tread + 0.0); }
  if (opt.cheek) { k.paint(opt.cheek); for (const s of [-1, 1]) k.beam([s * (w / 2 + 0.02), rise - 0.08, 0], [s * (w / 2 + 0.02), 0.06, (n - 0.4) * tread], 0.045, 0.24); }
  if (opt.floor !== false) k.at(0, 0, 0, -HALF, k => k.floor(n * tread, w, n * tread / 2, rise, 0, 0));
}
/** A handrail with posts and whatever holds children in. */
export function railing(k: Kit, a: V3, b: V3, paint: Paint, opt: { h?: number; every?: number; bal?: number; post?: number; top?: number; mid?: boolean; ends?: boolean; thin?: number; gone?: number } = {}) {
  const h = opt.h ?? 0.92, L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / (opt.every ?? 1.8))), p = opt.post ?? 0.08, at = (t: number, y: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + y, lerp(a[2], b[2], t)], turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); k.paint(paint);
  for (let i = opt.ends === false ? 1 : 0; i <= n - (opt.ends === false ? 1 : 0); i++) { const q = at(i / n, 0); k.at(q[0], q[1], q[2], turn, k => k.box(p, h, p, 0, 0, 0, { bottom: true, top: true })); }
  k.beam(at(0, h), at(1, h), opt.top ?? 0.1, 0.045); k.beam(at(0, 0.12), at(1, 0.12), 0.045, 0.06); if (opt.mid) k.beam(at(0, h * 0.55), at(1, h * 0.55), 0.035, 0.07);
  if (opt.bal) { const m = Math.round(L / opt.bal), w = opt.thin ?? 0.026; for (let i = 1; i < m; i++) { if (opt.gone && k.rand() < opt.gone) continue; const q = at(i / m, 0.12); k.at(q[0], q[1], q[2], turn, k => { dip(k); const y = h - 0.14; const q = w * 0.62, r = q * 0.6; k.quad([-q, 0, r], [q, 0, r], [q, y, r], [-q, y, r], true).quad([q, 0, r], [0, 0, -q], [0, y, -q], [q, y, r], true).quad([0, 0, -q], [-q, 0, r], [-q, y, r], [0, y, -q], true); }); } }
}
/** A turned post, or one that was going to be. */
export function post(k: Kit, x: number, y0: number, y1: number, z: number, paint: Paint, w = 0.13, turned = false) {
  k.paint(paint); if (!turned) { k.box(w, y1 - y0, w, x, y0, z, { bottom: true, top: true }); k.box(w + 0.05, 0.09, w + 0.05, x, y0, z, { bottom: true }); k.box(w + 0.05, 0.06, w + 0.05, x, y1 - 0.06, z, { top: true }); return; }
  const h = y1 - y0; k.box(w, h * 0.3, w, x, y0, z, { bottom: true }); k.lathe([[w * 0.5, h * 0.3], [w * 0.35, h * 0.36], [w * 0.42, h * 0.6], [w * 0.34, h * 0.85], [w * 0.5, h * 0.9]], 6, x, y0, z, { caps: false }); k.box(w, h * 0.1, w, x, y0 + h * 0.9, z, { top: true });
}

// ---- light and paper

export const bulb = (k: Kit, x: number, y: number, z: number, r = 0.05, paint: Paint = P.lamp) => k.paint(paint).ball(r, r, r, x, y - r * 0.05, z, 10, 6).lathe([[r * 0.8, r * 0.45], [r * 0.42, r * 1.2]], 9, x, y, z, { caps: false });
/** A shade on a flex, with its bulb. y is the rim. */
export function pendant(k: Kit, x: number, y: number, z: number, top: number, shade: Paint, r = 0.17, light?: { r?: number; p?: number; c?: number; name?: string }) {
  k.paint(P.black); rod(k, [x, y + 0.1, z], [x, top, z], 0.007, 3); k.paint(shade).lathe([[r, 0], [r * 0.93, 0.03], [r * 0.4, 0.09], [0.03, 0.12]], 11, x, y, z, { caps: false }); k.paint(lit(tint(P.cream, 0xf0e2bf), 0.3)).lathe([[r * 0.3, 0.09], [r * 0.985, 0]], 11, x, y, z, { caps: false }); bulb(k, x, y + 0.02, z, 0.04);
  if (light) k.light(x, y - 0.03, z, light);
}
/** Swan neck off a wall. Local frame faces +z. */
export function gooseneck(k: Kit, x: number, y: number, z: number, reach: number, shade: Paint, r = 0.18, light?: { r?: number; p?: number; c?: number; name?: string }) {
  k.paint(P.iron).cyl(0.045, 0.03, x, y - 0.015, z, 7).tube([[x, y, z], [x, y + 0.16, z + 0.05], [x, y + 0.23, z + reach * 0.45], [x, y + 0.17, z + reach * 0.88], [x, y + 0.06, z + reach]], 0.013, 5, false); k.paint(shade).lathe([[r, -0.03], [r * 0.9, 0.0], [r * 0.34, 0.07], [0.03, 0.1]], 11, x, y - 0.02, z + reach, { caps: false }); k.paint(lit(P.cream, 0.25)).lathe([[r * 0.3, 0.068], [r * 0.97, -0.03]], 11, x, y - 0.02, z + reach, { caps: false }); bulb(k, x, y - 0.03, z + reach, 0.045); if (light) k.light(x, y - 0.1, z + reach + 0.05, light);
}
/** A sheet of paper on a wall with something on it that reads as writing. */
class Rule extends Kit { far = 0; override quad(a: V3, b: V3, c: V3, d: V3): this { this.far = Math.max(this.far, a[0], b[0], c[0], d[0]); return this; } }
const rule = new Rule(1), widths = new Map<string, number>();
/** How wide a line comes out at height 1, so that no notice is wider than its paper. */
export const wide = (t: string) => { let w = widths.get(t); if (w === undefined) { rule.far = 0; rule.letters(t, 1, 0, 0, 0, { align: 'left', weight: 0.1 }); widths.set(t, w = rule.far); } return w; };
export function note(k: Kit, x: number, y: number, z: number, w: number, h: number, lines = 4, tilt = 0, paint: Paint = P.paper, ink: Paint = tint(P.paper, 0x4a4540)) {
  k.at(x, y, z, 0, k => { k.roll(tilt).paint(paint); card(k, -w / 2, -h / 2, w / 2, h / 2); k.paint(ink); for (let i = 0; i < lines; i++) { const ly = h * (0.34 - i * 0.66 / Math.max(1, lines - 1)), lw = w * (0.3 + 0.5 * k.rand()), t = Math.min(0.009, h * 0.04); card(k, -w * 0.4, ly, -w * 0.4 + lw, ly + t, 0.003); } });
}
/** A picture in a frame. `what` paints it, in a space w by h with its middle at the origin. */
export function framed(k: Kit, x: number, y: number, z: number, w: number, h: number, frame: Paint, back: Paint, what?: (k: Kit) => void, tilt = 0) {
  k.at(x, y, z, 0, k => { k.roll(tilt); const f = 0.022; k.paint(frame); bar(k, -w / 2 - f, w / 2 + f, h / 2, h / 2 + f, 0, 0.022); bar(k, -w / 2 - f, w / 2 + f, -h / 2 - f, -h / 2, 0, 0.022); bar(k, -w / 2 - f, -w / 2, -h / 2, h / 2, 0, 0.022, 'bud'); bar(k, w / 2, w / 2 + f, -h / 2, h / 2, 0, 0.022, 'bud'); k.paint(back); card(k, -w / 2, -h / 2, w / 2, h / 2, 0.006); k.move(0, 0, 0.008); what?.(k); });
}
