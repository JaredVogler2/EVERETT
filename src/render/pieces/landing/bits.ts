// Carpentry and small belongings shared by everything on the town landing.
//
// Walls are drawn in a frame of their own: x runs along the wall, y is up and
// +z is the side you are looking at. `frame` sets that up between two points on
// the plan, with the seen side on your right as you walk from the first to the
// second.
import type { Kit, Mesh, Paint, V2, V3 } from '../../kit.ts';
import { M } from '../../kit.ts';
import { P } from '../palette.ts';

export const TAU = Math.PI * 2, HALF = Math.PI / 2;
/** An opening in a wall: left, bottom, width, height. */
export interface Hole { x: number; y: number; w: number; h: number }
export interface Gable { at: number; peak: number }

/** A small fixed wobble, -.5 to .5, for things that must not move when something else on the piece changes. */
export const wobble = (n: number) => { const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v) - 0.5; };
/**
 * Cast it, then sweep up. Corners closer together than a fingernail is thick are
 * drawn to one point, and the slivers between them go: paid for and never seen.
 */
export function finish(k: Kit, on?: readonly number[], seen: readonly View[] = []): Mesh {
  const m = k.build(), p = m.position; if (on) m.index = settle(m, on); if (seen.length) m.index = faced(m, seen); const idx = m.index, count = p.length / 3, up = Int32Array.from({ length: count }, (_, i) => i), spot = new Map<string, number>();
  const root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a: number, b: number) => { up[root(a)] = root(b); }, key = (i: number) => `${p[i * 3].toFixed(4)},${p[i * 3 + 1].toFixed(4)},${p[i * 3 + 2].toFixed(4)}`;
  const close = (a: number, b: number) => (p[a * 3] - p[b * 3]) ** 2 + (p[a * 3 + 1] - p[b * 3 + 1]) ** 2 + (p[a * 3 + 2] - p[b * 3 + 2]) ** 2 < 2.4e-6;
  for (let i = 0; i < idx.length; i += 3) for (let e = 0; e < 3; e++) { const a = idx[i + e], b = idx[i + (e + 1) % 3]; if (close(a, b)) { join(a, b); for (const q of [a, b]) { const s = key(q), o = spot.get(s); if (o === undefined) spot.set(s, q); else join(q, o); } } }
  if (spot.size) for (let i = 0; i < count; i++) { const o = spot.get(key(i)); if (o !== undefined) join(i, o); }
  // Only knots small enough to be nothing. A thread is long, however thin.
  const box = new Map<number, number[]>(); for (let i = 0; i < count; i++) { const r = root(i); if (r === i && !box.has(r)) box.set(r, [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]); const b = box.get(r) ?? box.set(r, [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]).get(r)!; for (let j = 0; j < 3; j++) { b[j] = Math.min(b[j], p[i * 3 + j]); b[j + 3] = Math.max(b[j + 3], p[i * 3 + j]); } }
  const knot = (r: number) => { const b = box.get(r)!; return Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) < 0.004; }, at = new Int32Array(count).fill(-1); let n = 0, v = 0;
  for (let i = 0; i < count; i++) { const r = root(i), b = box.get(r)!; if (knot(r)) for (let j = 0; j < 3; j++) if (b[j] !== b[j + 3]) p[i * 3 + j] = (b[j] + b[j + 3]) / 2; }
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2], A = root(a), B = root(b), C = root(c); if ((A === B && knot(A)) || (B === C && knot(B)) || (C === A && knot(C))) continue; for (const q of [a, b, c]) { if (at[q] < 0) at[q] = v++; idx[n++] = q; } }
  const pack = <T extends Float32Array | Int8Array | Uint8Array | Int16Array>(from: T, w: number): T => { const to = new (from.constructor as new (n: number) => T)(v * w); for (let q = 0; q < count; q++) if (at[q] >= 0) for (let j = 0; j < w; j++) to[at[q] * w + j] = from[q * w + j]; return to; };
  return { ...m, position: pack(p, 3), normal: pack(m.normal, 4), color: pack(m.color, 4), aux: pack(m.aux, 4), uv: pack(m.uv, 2), edge: m.edge && pack(m.edge, 4), more: m.more && pack(m.more, 4), index: idx.slice(0, n).map(q => at[q]) };
}
type Box = readonly [V3, V3];
/** Where eyes can be when they look at a part of a piece, as boxes, and the opening they have to look through if there is one. `sun`: the sun gets in, so whatever is higher than this keeps its underside to throw a shadow with. The first view whose room holds a triangle is the one that counts. */
export interface View { room: Box; eyes: readonly Box[]; through?: Box; sun?: number }
/** A triangle shows only to somebody in front of it. Leaves out those that look away from every place an eye can be: the backs of pictures, the tops of cupboards. A box of eyes is in front of a plane if one of its corners is, so this is exact. */
function faced(m: Mesh, views: readonly View[]): Mesh['index'] {
  const p = m.position, idx = m.index, out: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    const v = [0, 1, 2].map(j => [0, 1, 2].map(a => p[idx[i + j] * 3 + a])), [a, b, c] = v, view = views.find(w => v.every(q => q.every((x, j) => x >= w.room[0][j] && x <= w.room[1][j]))); if (!view) { out.push(idx[i], idx[i + 1], idx[i + 2]); continue; }
    const u = b.map((x, j) => x - a[j]), w = c.map((x, j) => x - a[j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
    const faces = ([lo, hi]: Box) => n.reduce((s, x, j) => s + x * ((x > 0 ? hi[j] : lo[j]) - a[j]), 0) > 1e-5 * l;
    if ((view.sun !== undefined && n[1] < -0.2 * l && Math.min(a[1], b[1], c[1]) > view.sun) || (view.eyes.some(faces) && (!view.through || faces(view.through)))) out.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  return Uint32Array.from(out);
}
/** What stands on a table or lies on the ground has an underside nobody will ever see. Leaves those out. `on` are the levels of the land a piece stands on. */
function settle(m: Mesh, on: readonly number[]): Mesh['index'] {
  const p = m.position, idx = m.index, n = idx.length / 3, keep = new Uint8Array(n).fill(1), CELL = 0.3, near = new Map<number, number[]>(), wide: number[] = [], down: number[] = [], cell = (x: number, z: number) => Math.floor(x / CELL) * 100003 + Math.floor(z / CELL);
  for (let t = 0; t < n; t++) {
    const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], y = uz * vx - ux * vz, l = Math.hypot(uy * vz - uz * vy, y, ux * vy - uy * vx);
    if (l < 1e-9 || Math.abs(y) < 0.9995 * l) continue; if (y < 0) { down.push(t); continue; }
    const [x0, x1, z0, z1] = [Math.min(p[a], p[b], p[c]), Math.max(p[a], p[b], p[c]), Math.min(p[a + 2], p[b + 2], p[c + 2]), Math.max(p[a + 2], p[b + 2], p[c + 2])].map(v => Math.floor(v / CELL));
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 200) wide.push(t); else for (let u = x0; u <= x1; u++) for (let v = z0; v <= z1; v++) { const k = u * 100003 + v, g = near.get(k); if (g) g.push(t); else near.set(k, [t]); }
  }
  for (const t of down) {
    const i = [idx[t * 3] * 3, idx[t * 3 + 1] * 3, idx[t * 3 + 2] * 3], h = p[i[0] + 1]; if (on.some(y => h < y + 0.012 && h > y - 0.4)) { keep[t] = 0; continue; }
    // Held up over every bit of it, a hair off at most. The two sides of a sheet of paper do not hold each other up.
    const held = (x: number, z: number): boolean => {
      for (const list of [near.get(cell(x, z)) ?? [], wide]) for (const o of list) {
        const A = idx[o * 3] * 3, B = idx[o * 3 + 1] * 3, C = idx[o * 3 + 2] * 3, gap = h - p[A + 1]; if (gap < -0.0008 || gap > 0.0015) continue;
        const d = (p[B + 2] - p[C + 2]) * (p[A] - p[C]) + (p[C] - p[B]) * (p[A + 2] - p[C + 2]), u = ((p[B + 2] - p[C + 2]) * (x - p[C]) + (p[C] - p[B]) * (z - p[C + 2])) / d, v = ((p[C + 2] - p[A + 2]) * (x - p[C]) + (p[A] - p[C]) * (z - p[C + 2])) / d; if (!(u > -1e-4 && v > -1e-4 && u + v < 1.0001)) continue;
        if (gap < 0.0008) { let same = 0; for (const e of [A, B, C]) for (const f of i) if (Math.abs(p[e] - p[f]) + Math.abs(p[e + 1] - p[f + 1]) + Math.abs(p[e + 2] - p[f + 2]) < 0.001) same++; if (same > 1) return false; }
        return true;
      }
      return false;
    };
    const far = (e: number, f: number) => Math.hypot(p[e] - p[f], p[e + 2] - p[f + 2]), S = Math.max(3, Math.min(14, Math.ceil(Math.max(far(i[0], i[1]), far(i[1], i[2]), far(i[2], i[0])) / 0.08))); let all = true;
    for (let a = 0; a <= S && all; a++) for (let b = 0; b <= S - a && all; b++) { const u = 0.015 + a / S * 0.955, v = 0.015 + b / S * 0.955, w = 1 - u - v; all = held(p[i[0]] * u + p[i[1]] * v + p[i[2]] * w, p[i[0] + 2] * u + p[i[1] + 2] * v + p[i[2] + 2] * w); }
    if (all) keep[t] = 0;
  }
  return idx.filter((_, i) => keep[(i / 3) | 0]);
}
/** Daylight falls off from a window like anything else. A pane is its middle, the way into the room from it, and its size. `about` is what pale walls hand round to everybody. Only what was left fairly dark by `openSky` is touched. */
export function daylight(m: Mesh, panes: readonly { at: V3; to: V3; area: number }[], gain: number, about: number, within: (x: number, y: number, z: number) => boolean = () => true): Mesh {
  const p = m.position, n = m.normal, a = m.aux;
  for (let i = 0; i < p.length / 3; i++) {
    const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], s = a[i * 4 + 3] / 255; if (s > 0.6 || !within(x, y, z)) continue; let e = 0;
    for (const w of panes) { const d = [w.at[0] - x, w.at[1] - y, w.at[2] - z], l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + w.area * 0.12, l = Math.sqrt(l2), leave = -(d[0] * w.to[0] + d[1] * w.to[1] + d[2] * w.to[2]) / l, land = (n[i * 4] * d[0] + n[i * 4 + 1] * d[1] + n[i * 4 + 2] * d[2]) / l / 127 * 0.8 + 0.2; if (leave > 0 && land > 0) e += w.area * leave * land / (Math.PI * l2); }
    a[i * 4 + 3] = Math.round(Math.min(0.97, s + about + gain * e) * 255);
  }
  return m;
}
/** A square-section frame lying flat: four mitred sides. `low` false when nobody can see underneath. */
export function rim(k: Kit, w: number, d: number, y: number, s: number, low = true) {
  const at = (q: number, h: number): V3[] => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]): V3 => [a * (w / 2 + q), h, b * (d / 2 + q)]), A = at(s / 2, y), B = at(s / 2, y + s), C = at(-s / 2, y), D = at(-s / 2, y + s);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad(A[i], A[j], B[j], B[i], i > 0).quad(C[j], C[i], D[i], D[j], true).quad(B[i], B[j], D[j], D[i], true); if (low) k.quad(C[i], C[j], A[j], A[i], true); }
}
/** Turf, dirt and shell run into one another, and a bank has no corners. Ground painted with this much wind gives it up here and takes some of its neighbours' colour and slope instead. */
export const SOFT = 1 / 255;
export function bleed(m: Mesh, reach = 1.25): Mesh {
  const p = m.position, c = m.color, g = m.normal, a = m.aux, cells = new Map<string, number[]>(), all: number[] = [], at = (v: number) => Math.floor(v / reach);
  for (let i = 0; i < p.length / 3; i++) if (a[i * 4 + 2] === 1) { a[i * 4 + 2] = 0; all.push(i); const key = `${at(p[i * 3])},${at(p[i * 3 + 2])}`, l = cells.get(key); if (l) l.push(i); else cells.set(key, [i]); }
  const mixed = all.map(i => {
    const x = p[i * 3], z = p[i * 3 + 2], s = [0, 0, 0, 0, 0, 0, 0];
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const j of cells.get(`${at(x) + u},${at(z) + v}`) ?? []) { const w = 1 - Math.hypot(p[j * 3] - x, p[j * 3 + 2] - z) / reach; if (w > 0) { for (let q = 0; q < 3; q++) { s[q] += c[j * 4 + q] * w; s[q + 3] += g[j * 4 + q] * w; } s[6] += w; } }
    return s;
  });
  all.forEach((i, n) => { const s = mixed[n], l = Math.hypot(s[3], s[4], s[5]) || 1; for (let q = 0; q < 3; q++) { c[i * 4 + q] = Math.round(s[q] / s[6]); g[i * 4 + q] = Math.round(s[q + 3] / l * 127); } });
  return m;
}

export function frame(k: Kit, ax: number, az: number, bx: number, bz: number, y: number, build: (k: Kit, length: number) => void) {
  const dx = bx - ax, dz = bz - az;
  k.at(ax, y, az, Math.atan2(-dz, dx), k => build(k, Math.hypot(dx, dz)));
}
/** Never seen, inside a wall's thickness: keeps low light from creeping in under the boards. Local XY, facing the room at +z. */
export const stop = (k: Kit, y0: number, y1: number, spans: readonly (readonly [number, number])[], z = -0.1) => { k.paint({ c: 0x1c1916, m: M.paint, vary: 0 }); for (const [a, b] of spans) k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]); };
export const tint = (p: Paint, c: number, extra: Partial<Paint> = {}): Paint => ({ ...p, c, ...extra });
const breaks = (lo: number, hi: number, cuts: number[]) => [lo, ...cuts.filter(v => v > lo + 0.006 && v < hi - 0.006).sort((a, b) => a - b), hi];
/** What is left of lo..hi once the openings have been taken out. */
function rest(lo: number, hi: number, gone: [number, number][]): [number, number][] {
  const out: [number, number][] = []; let at = lo;
  for (const [a, b] of gone.sort((p, q) => p[0] - q[0])) { if (a > at + 0.004) out.push([at, Math.min(a, hi)]); at = Math.max(at, b); if (at >= hi) break; }
  if (at < hi - 0.004) out.push([at, hi]);
  return out;
}
const sides = (L: number, eave: number, g?: Gable) => ({
  left: (y: number) => !g || y <= eave ? 0 : g.at * (y - eave) / (g.peak - eave),
  right: (y: number) => !g || y <= eave ? L : L - (L - g.at) * (y - eave) / (g.peak - eave),
  top: (x: number) => !g ? eave : x < g.at ? eave + (g.peak - eave) * x / g.at : g.peak - (g.peak - eave) * (x - g.at) / (L - g.at),
});

/** Lapped weatherboard, each board its own length and shade, cut round the openings. */
export function clad(k: Kit, paint: Paint, L: number, y0: number, eave: number, holes: Hole[] = [], opt: { row?: number; lap?: number; run?: number; gable?: Gable; odd?: Paint; odds?: number } = {}) {
  const lap = opt.lap ?? 0.022, run = opt.run ?? 3.4, s = sides(L, eave, opt.gable), top = opt.gable?.peak ?? eave;
  const n = Math.max(1, Math.round((top - y0) / (opt.row ?? 0.19))), h = (top - y0) / n;
  for (let i = 0; i < n; i++) {
    const lo = y0 + i * h, out = (y: number) => 0.002 + lap * (1 - (y - lo) / h), cut = breaks(lo, lo + h, holes.flatMap(o => [o.y, o.y + o.h]));
    for (let c = 0; c + 1 < cut.length; c++) {
      const a = cut[c], b = cut[c + 1], mid = (a + b) / 2, x0 = s.left(a), x1 = s.right(a);
      if (x1 - x0 < 0.03) continue;
      for (const [p, q] of rest(x0, x1, holes.filter(o => o.y < mid && o.y + o.h > mid).map((o): [number, number] => [o.x, o.x + o.w]))) {
        let x = p; const first = 0.4 + k.rand() * run;
        for (let step = first; x < q - 0.01; step = run * (0.7 + k.rand() * 0.5)) {
          const e = q - (x + step) < 0.5 ? q : x + step, tl = Math.max(x, x === x0 ? s.left(b) : x), tr = Math.min(e, e === x1 ? s.right(b) : e);
          k.paint(opt.odd && k.rand() < (opt.odds ?? 0) ? opt.odd : paint);
          k.quad([x, a, out(a)], [e, a, out(a)], [Math.max(tr, tl), b, out(b)], [tl, b, out(b)]);
          if (a === lo && i > 0) k.quad([x, a, 0], [e, a, 0], [e, a, out(a)], [x, a, out(a)], true);
          x = e;
        }
      }
    }
  }
}
/** Upright boards, or whole sheets when `board` is wide. Flat, for insides. */
export function upright(k: Kit, paint: Paint, L: number, y0: number, eave: number, holes: Hole[] = [], opt: { board?: number; gable?: Gable; odd?: Paint; odds?: number; z?: number } = {}) {
  const s = sides(L, eave, opt.gable), n = Math.max(1, Math.round(L / (opt.board ?? 0.15))), w = L / n, z = opt.z ?? 0;
  for (let i = 0; i < n; i++) {
    const cut = breaks(i * w, (i + 1) * w, [...holes.flatMap(o => [o.x, o.x + o.w]), ...(opt.gable ? [opt.gable.at] : [])]);
    k.paint(opt.odd && k.rand() < (opt.odds ?? 0) ? opt.odd : paint);
    for (let c = 0; c + 1 < cut.length; c++) {
      const a = cut[c], b = cut[c + 1], mid = (a + b) / 2, t = Math.min(s.top(a), s.top(b));
      for (const [p, q] of rest(y0, t, holes.filter(o => o.x < mid && o.x + o.w > mid).map((o): [number, number] => [o.y, o.y + o.h]))) {
        const end = q >= t - 0.001;
        k.quad([a, p, z], [b, p, z], [b, end ? s.top(b) : q, z], [a, end ? s.top(a) : q, z]);
      }
    }
  }
}
/** The four faces you see in the thickness of a wall. */
export function reveal(k: Kit, paint: Paint, o: Hole, thick: number, sill = true) {
  const x1 = o.x + o.w, y1 = o.y + o.h, t = -thick;
  k.paint(paint).quad([o.x, o.y, 0], [o.x, o.y, t], [o.x, y1, t], [o.x, y1, 0]).quad([x1, o.y, t], [x1, o.y, 0], [x1, y1, 0], [x1, y1, t]).quad([o.x, y1, 0], [o.x, y1, t], [x1, y1, t], [x1, y1, 0]);
  if (sill) k.quad([o.x, o.y, t], [o.x, o.y, 0], [x1, o.y, 0], [x1, o.y, t]);
}
/** Outside trim round an opening: jambs, a head with a drip, a sill that throws water clear. */
export function trim(k: Kit, paint: Paint, o: Hole, opt: { w?: number; d?: number; sill?: number; head?: number } = {}) {
  const w = opt.w ?? 0.1, d = opt.d ?? 0.04, y1 = o.y + o.h;
  k.paint(paint);
  for (const x of [o.x - w / 2, o.x + o.w + w / 2]) k.box(w, o.h, d, x, o.y, d / 2, { bottom: true, top: true });
  k.box(o.w + w * 2 + 0.04, w * 1.15, d + 0.012, o.x + o.w / 2, y1, d / 2); k.box(o.w + w * 2 + 0.1, 0.03, (opt.head ?? 0.07) + d, o.x + o.w / 2, y1 + w * 1.15, d / 2);
  if (opt.sill !== 0) k.box(o.w + w * 2 + 0.06, 0.055, (opt.sill ?? 0.1) + d, o.x + o.w / 2, o.y - 0.055, d / 2 + 0.01);
}
/** Glazing bars standing in an opening. No glass: the kit has none you can see through. */
export function bars(k: Kit, paint: Paint, o: Hole, nx: number, ny: number, z = -0.05, w = 0.05, bar = 0.026) {
  k.paint(paint);
  const x1 = o.x + o.w, y1 = o.y + o.h, d = 0.045;
  k.box(w, o.h, d, o.x + w / 2, o.y, z, { top: true, bottom: true }).box(w, o.h, d, x1 - w / 2, o.y, z, { top: true, bottom: true }).box(o.w - w * 2, w, d, o.x + o.w / 2, y1 - w, z).box(o.w - w * 2, w * 1.4, d, o.x + o.w / 2, o.y, z);
  for (let i = 1; i < nx; i++) k.box(bar, o.h - w * 2, d * 0.7, o.x + o.w * i / nx, o.y + w, z, { top: true, bottom: true });
  for (let i = 1; i < ny; i++) k.box(o.w - w * 2, bar, d * 0.7, o.x + o.w / 2, o.y + o.h * i / ny - bar / 2, z);
}
/** A pane for a window nobody will ever look through from close by. */
export const pane = (k: Kit, paint: Paint, o: Hole, z = -0.07) => k.paint(paint).quad([o.x, o.y, z], [o.x + o.w, o.y, z], [o.x + o.w, o.y + o.h, z], [o.x, o.y + o.h, z]);

/**
 * One face of a roof, laid in sheets so it ages unevenly. a and b are the eave,
 * left to right as you look at it; c and d the ridge, right to left.
 */
export function slope(k: Kit, paint: Paint, a: V3, b: V3, c: V3, d: V3, opt: { sheet?: number; odd?: Paint; odds?: number; thick?: number; under?: Paint; edge?: Paint; lift?: number } = {}) {
  const mix = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / (opt.sheet ?? 0.9))), t = opt.thick ?? 0.07, up = opt.lift ?? 0.012;
  for (let i = 0; i < n; i++) {
    const p = i / n, q = (i + 1) / n, h = i % 2 ? up : 0, y = (v: V3): V3 => [v[0], v[1] + h, v[2]];
    k.paint(opt.odd && k.rand() < (opt.odds ?? 0.12) ? opt.odd : paint);
    k.skin([[y(mix(a, b, q)), y(mix(d, c, q))], [y(mix(a, b, p)), y(mix(d, c, p))]], { closed: false });
  }
  // Sheets overlap, so there is a step at every seam: the boards they are nailed to show there, and the edge stands as high as the proudest sheet.
  const at = (v: V3, h: number): V3 => [v[0], v[1] + h, v[2]], lo = (v: V3): V3 => at(v, -t), hi = (v: V3): V3 => at(v, up);
  k.paint(opt.under ?? P.timber).quad(lo(b), lo(a), lo(d), lo(c)).fan([a, b, c, d].map(v => at(v, -t * 0.45)));
  k.paint(opt.edge ?? P.white).quad(lo(a), lo(b), hi(b), hi(a)).quad(lo(b), lo(c), hi(c), hi(b)).quad(lo(d), lo(a), hi(a), hi(d));
}
export const bulb = (k: Kit, x: number, y: number, z: number, r = 0.05, paint: Paint = P.lamp) => k.paint(paint).lathe([[r * 0.35, -r], [r * 0.95, -r * 0.35], [r * 0.9, r * 0.35], [r * 0.4, r * 1.2]], 6, x, y, z);
/** An enamel shade hanging at x, y, z with its bulb. `drop` is the flex above it. */
export function pendant(k: Kit, x: number, y: number, z: number, drop: number, shade: Paint, r = 0.17) {
  k.paint(P.black).beam([x, y + 0.1, z], [x, y + drop, z], 0.012); k.paint(P.brass).cyl(0.022, 0.06, x, y + 0.07, z, 7);
  k.paint(shade).lathe([[r, -0.02], [r * 0.93, 0.015], [r * 0.4, 0.075], [0.03, 0.1]], 12, x, y, z, { caps: false }); k.paint(P.cream).lathe([[0.03, 0.09], [r * 0.9, 0.006], [r * 0.985, -0.02]], 12, x, y, z, { caps: false });
  bulb(k, x, y - 0.005, z, 0.042);
}
/** Swan neck off a wall or post. Local frame faces +z. */
export function gooseneck(k: Kit, x: number, y: number, z: number, reach: number, shade: Paint, r = 0.19) {
  k.paint(P.iron).cyl(0.05, 0.03, x, y - 0.015, z, 8).tube([[x, y, z], [x, y + 0.16, z + 0.05], [x, y + 0.23, z + reach * 0.45], [x, y + 0.17, z + reach * 0.88], [x, y + 0.06, z + reach]], 0.014, 5, false);
  k.paint(shade).lathe([[r, -0.03], [r * 0.9, 0.0], [r * 0.34, 0.07], [0.03, 0.1]], 12, x, y - 0.02, z + reach, { caps: false }); k.paint(P.cream).lathe([[0.03, 0.09], [r * 0.34, 0.06], [r * 0.97, -0.03]], 12, x, y - 0.02, z + reach, { caps: false }); bulb(k, x, y - 0.03, z + reach, 0.05);
}
/** Blank clock face in local XY. The game brings the hands. */
export function face(k: Kit, r: number, paper: Paint = { ...P.paper, vary: 0 }, ink: Paint = P.black, seg = 24) {
  k.paint(paper).push().pitch(HALF).lathe([[r, 0], [0.001, 0.0003]], seg, 0, 0, 0, { caps: false }).pop(); k.paint(ink);
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12, big = i % 3 === 0, w = r * (big ? 0.075 : 0.04), l = r * (big ? 0.22 : 0.13), q = r * 0.92; k.at(Math.sin(a) * q, Math.cos(a) * q, 0.0025, 0, k => k.roll(-a).quad([-w / 2, -l, 0], [w / 2, -l, 0], [w / 2, 0, 0], [-w / 2, 0, 0])); }
}
/** A sheet of paper on a wall, with something on it that reads as writing. */
export function note(k: Kit, x: number, y: number, z: number, w: number, h: number, lines = 4, tilt = 0, paint: Paint = P.paper, ink: Paint = tint(P.paper, 0x4a4540)) {
  k.at(x, y, z, 0, k => {
    k.roll(tilt).paint(paint).quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0.004], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]).paint(ink);
    for (let i = 0; i < lines; i++) { const ly = h * (0.32 - i * 0.62 / Math.max(1, lines - 1 || 1)), lw = w * (0.3 + 0.45 * k.rand()), t = Math.min(0.008, h * 0.035); k.quad([-w * 0.4, ly, 0.005], [-w * 0.4 + lw, ly, 0.005], [-w * 0.4 + lw, ly + t, 0.005], [-w * 0.4, ly + t, 0.005]); }
  });
}
/** Steel-framed folding chair, open, its sitter looking along +z. Seat at .45. */
export function foldChair(k: Kit, seat: Paint, leg: Paint = P.iron) {
  k.paint(leg);
  for (const x of [-0.2, 0.2]) k.beam([x, 0, 0.21], [x * 0.96, 0.86, -0.22], 0.024, 0.024).beam([x * 0.86, 0, -0.25], [x * 0.86, 0.44, 0.17], 0.022, 0.022);
  k.beam([-0.17, 0.12, -0.14], [0.17, 0.12, -0.14], 0.016).beam([-0.2, 0.1, 0.16], [0.2, 0.1, 0.16], 0.016);
  k.paint(seat).push().move(0, 0.43, 0).pitch(0.05).box(0.38, 0.022, 0.37).pop();
  k.push().move(0, 0.63, -0.115).pitch(-0.45).box(0.4, 0.2, 0.018, 0, 0, 0).pop();
}
/** A stick-back kitchen chair. `slats` and `h` make each one a different chair. */
export function stickChair(k: Kit, paint: Paint, opt: { slats?: number; h?: number; seat?: Paint; round?: boolean } = {}) {
  const h = opt.h ?? 0.86, n = opt.slats ?? 3;
  k.paint(paint); for (const [x, z] of [[-0.18, 0.17], [0.18, 0.17]] as const) k.beam([x * 1.12, 0, z * 1.12], [x, 0.44, z], 0.034);
  for (const x of [-0.17, 0.17]) k.beam([x * 1.12, 0, -0.21], [x, 0.44, -0.17], 0.034).beam([x, 0.44, -0.17], [x * 1.04, h, -0.24], 0.032);
  k.beam([-0.18, 0.2, 0.18], [0.18, 0.2, 0.18], 0.02).beam([-0.19, 0.16, -0.18], [-0.19, 0.16, 0.17], 0.02).beam([0.19, 0.16, -0.18], [0.19, 0.16, 0.17], 0.02);
  if (n > 3) for (let i = 0; i < n; i++) { const x = -0.13 + 0.26 * i / (n - 1); k.beam([x, 0.45, -0.17], [x * 1.05, h - 0.03, -0.232], 0.014); } else for (let i = 0; i < n; i++) k.beam([-0.17, 0.56 + i * (h - 0.6) / n, -0.19 - i * 0.022], [0.17, 0.56 + i * (h - 0.6) / n, -0.19 - i * 0.022], 0.014, 0.05);
  k.beam([-0.19, h - 0.01, -0.24], [0.19, h - 0.01, -0.24], 0.024, 0.07);
  k.paint(opt.seat ?? paint); if (opt.round) k.cyl(0.215, 0.028, 0, 0.44, 0, 12); else k.box(0.41, 0.028, 0.39, 0, 0.44, 0);
}
export function mug(k: Kit, x: number, y: number, z: number, paint: Paint, r = 0.036, h = 0.085) {
  k.paint(paint).lathe([[r * 0.94, 0], [r, h], [r * 0.86, h], [r * 0.82, h * 0.7]], 9, x, y, z, { caps: false }); k.paint(tint(P.black, 0x33231a)).lathe([[r * 0.84, h * 0.72], [0.001, h * 0.72]], 9, x, y, z, { caps: false });
  k.paint(paint); const a = k.rand() * TAU; k.push().move(x + Math.cos(a) * r, y + h * 0.52, z - Math.sin(a) * r).turn(a).torus(r * 0.62, 0.0055, 0, 0, 0, 5, 3, Math.PI).pop();
}
const SPINES = [0x5f3b3a, 0x3d6a6a, 0xb9862e, 0x4a5a44, 0x37598c, 0xb06a5c, 0xcbbd9c, 0x2b3a4a, 0x8a5a2e, 0x6d5a72, 0xd8cfb6, 0x5b4434];
/** Books standing along local x from x0, spines to +z. Returns where they stop. */
export function books(k: Kit, x0: number, y: number, z: number, n: number, opt: { h?: number; d?: number; lean?: boolean } = {}): number {
  let x = x0; const H = opt.h ?? 0.18, d = opt.d ?? 0.12;
  for (let i = 0; i < n; i++) {
    const w = 0.012 + k.rand() * 0.024, h = H * (0.82 + k.rand() * 0.24), last = opt.lean && i === n - 1, c = SPINES[Math.floor(k.rand() * SPINES.length)];
    k.push().move(x + w / 2 + (last ? 0.03 : 0), y, z + (k.rand() - 0.5) * 0.012); if (last) k.roll(0.28);
    k.paint({ c, m: M.cloth, vary: 0.1 }).box(w, h, d, 0, 0, 0, { bottom: true });
    if (k.rand() > 0.35) { k.paint(P.cream); const q = h * (0.55 + k.rand() * 0.25), s = 0.004 + k.rand() * 0.012; k.quad([-w * 0.36, q, d / 2 + 0.001], [w * 0.36, q, d / 2 + 0.001], [w * 0.36, q + s, d / 2 + 0.001], [-w * 0.36, q + s, d / 2 + 0.001]); }
    k.pop(); x += w + 0.0015;
  }
  return x;
}
/** Slatted crate, open on top. */
export function crate(k: Kit, w: number, h: number, d: number, paint: Paint = P.pale) {
  k.paint(paint); const n = Math.max(2, Math.round(h / 0.11));
  for (let i = 0; i < n; i++) { const y = h * (i + 0.12) / n, b = h / n * 0.76; k.box(w, b, 0.014, 0, y, d / 2 - 0.007).box(w, b, 0.014, 0, y, -d / 2 + 0.007).box(0.014, b, d - 0.03, w / 2 - 0.007, y, 0).box(0.014, b, d - 0.03, -w / 2 + 0.007, y, 0); }
  k.paint(P.timber).quad([-w / 2, 0.02, d / 2], [w / 2, 0.02, d / 2], [w / 2, 0.02, -d / 2], [-w / 2, 0.02, -d / 2]);
  k.paint(paint); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(0.028, h * 0.98, 0.028, a * (w / 2 - 0.028), 0, b * (d / 2 - 0.028), { bottom: true });
}
export function bucket(k: Kit, x: number, y: number, z: number, paint: Paint, r = 0.14, h = 0.25) {
  k.paint(paint).lathe([[r * 0.74, 0], [r, h], [r * 1.05, h], [r * 0.95, h - 0.004], [r * 0.72, 0.02]], 12, x, y, z, { caps: false });
  k.paint(P.iron); const a = k.rand() * 3; k.push().move(x, y + h, z).turn(a).pitch(0.9).torus(r, 0.005, 0, 0, 0, 9, 4, Math.PI).pop();
}
export function coil(k: Kit, x: number, y: number, z: number, r: number, turns: number, paint: Paint = P.rope, thick = 0.024) {
  k.paint(paint); for (let i = 0; i < turns; i++) k.push().move(x + (k.rand() - 0.5) * 0.02, y + thick + i * thick * 1.7, z + (k.rand() - 0.5) * 0.02).pitch(HALF).torus(r - i * r * 0.05, thick, 0, 0, 0, 14, 4).pop();
}
/** A pointed leaf, seen from both sides. */
export function blade(k: Kit, a: V3, tip: V3, w: number, side: V3 = [1, 0, 0]) {
  const m: V3 = [a[0] + (tip[0] - a[0]) * 0.45, a[1] + (tip[1] - a[1]) * 0.55, a[2] + (tip[2] - a[2]) * 0.45], s: V3 = [side[0] * w / 2, side[1] * w / 2, side[2] * w / 2];
  k.sheet(a, [m[0] + s[0], m[1] + s[1], m[2] + s[2]], tip, [m[0] - s[0], m[1] - s[1], m[2] - s[2]]);
}
/** A few blades coming up where nobody treads. */
export function weed(k: Kit, x: number, y: number, z: number, h: number, n = 3, paint: Paint = P.leaf) {
  k.paint(paint);
  for (let i = 0; i < n; i++) { const a = k.rand() * TAU, l = h * (0.6 + k.rand() * 0.6), o = h * (0.15 + k.rand() * 0.5), c = Math.cos(a), s = Math.sin(a); blade(k, [x + c * 0.02, y, z + s * 0.02], [x + c * o, y + l, z + s * o], h * 0.13 + 0.008, [-s, 0, c]); }
}
/** One lump of foliage, the way a model maker would tease it out. Darker beneath. */
export function clump(k: Kit, x: number, y: number, z: number, rx: number, ry: number, rz: number, paint: Paint, seg = 7) {
  const rows: [number, number][] = [[0.42, -0.82], [0.96, -0.3], [0.93, 0.32], [0.42, 0.86]];
  k.ground(y - ry * 0.9, ry * 1.5, 0.3).paint(paint).skin(rows.map(([q, h]) => Array.from({ length: seg }, (_, i): V3 => { const a = -(i + h * 0.4) / seg * TAU, r = q * (0.8 + k.rand() * 0.42); return [x + rx * r * Math.cos(a), y + ry * h * (0.88 + k.rand() * 0.24), z + rz * r * Math.sin(a)]; })), { caps: true }).noGround();
}
/** Leaves lying over a lump like slates, so its outline is not a potato. */
export function fringe(k: Kit, x: number, y: number, z: number, rx: number, ry: number, rz: number, n: number, size: number, paint: Paint) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.399 + k.rand() * 0.5, u = 0.92 - 1.5 * (i + 0.5) / n, q = Math.sqrt(Math.max(0.06, 1 - u * u)), c = Math.cos(a), s = Math.sin(a), l = size * (0.75 + k.rand() * 0.6), o = 0.82 + k.rand() * 0.14;
    const p: V3 = [x + rx * q * c * o, y + ry * u * o, z + rz * q * s * o], swing = (k.rand() - 0.5) * 1.5, d: V3 = [c * 0.75 - s * swing, 0.5 * u + 0.12 - k.rand() * 0.5, s * 0.75 + c * swing];
    k.ground(y - ry, ry * 1.8, 0.45).paint(paint); blade(k, p, [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l], l * 0.72, [-s * 0.9, 0.3 * (k.rand() - 0.5), c * 0.9]);
  }
  k.noGround();
}
/** Grey moss let down from a branch: a tuft of hairs, no two finishing together. */
export function hangMoss(k: Kit, x: number, y: number, z: number, l: number, w = 0.1, threads = 3) {
  for (let i = 0; i < threads; i++) {
    const a = k.rand() * TAU, c = Math.cos(a), s = Math.sin(a), q = 0.014 + k.rand() * 0.016, px = x + (k.rand() - 0.5) * w * 1.6, pz = z + (k.rand() - 0.5) * w * 1.6, h = Math.min(1.15, l) * (0.35 + 0.65 * k.rand()), dx = (k.rand() - 0.5) * 0.08, dz = (k.rand() - 0.5) * 0.08;
    k.paint(tint(P.moss, i % 2 ? 0x7f8575 : 0x91937f)); k.sheet([px + dx - c * q * 1.3, y - h * 0.5, pz + dz - s * q * 1.3], [px + dx + c * q * 1.3, y - h * 0.5, pz + dz + s * q * 1.3], [px + c * q, y + 0.04, pz + s * q], [px - c * q, y + 0.04, pz - s * q]).sheet([px + dx * 0.2 - c * 0.003, y - h, pz + dz * 0.2 - s * 0.003], [px + dx * 0.2 + c * 0.003, y - h, pz + dz * 0.2 + s * 0.003], [px + dx + c * q * 1.3, y - h * 0.5, pz + dz + s * q * 1.3], [px + dx - c * q * 1.3, y - h * 0.5, pz + dz - s * q * 1.3]);
  }
}
/** A roller blind in a wall frame, `drop` down from the head of a hole. Lamplight shows through it from the street and not from the room. */
export function blind(k: Kit, o: Hole, drop: number, z: number, c: number, glow = 0.3, skew = 0, inside = 0xcdb688) {
  const t = o.y + o.h, a = t - drop - skew / 2, b = t - drop + skew / 2, x0 = o.x + 0.02, x1 = o.x + o.w - 0.02; k.paint({ c, m: M.cloth, glow, vary: 0.02 }).quad([x0, a, z + 0.004], [x1, b, z + 0.004], [x1, t, z + 0.004], [x0, t, z + 0.004]).paint({ c: inside, m: M.cloth, vary: 0.02 }).quad([x1, b, z - 0.004], [x0, a, z - 0.004], [x0, t, z - 0.004], [x1, t, z - 0.004]);
  k.paint(P.timber).beam([x0, a, z], [x1, b, z], 0.022, 0.03); const m = (x0 + x1) / 2 + 0.06, y = (a + b) / 2; k.paint(P.rope).beam([m, y, z - 0.02], [m, y - 0.13, z - 0.02], 0.005);
}
/** A mass of leaves: a dark heart, and many small leaves lying over it like slates, loosening toward the hem. */
export function foliage(k: Kit, x: number, y: number, z: number, rx: number, ry: number, rz: number, n: number, size: number, c: number, wind = 0.18) {
  const dim = (h: number, f: number) => (Math.min(255, (h >> 16 & 255) * f) << 16) | (Math.min(255, (h >> 8 & 255) * f) << 8) | Math.min(255, (h & 255) * f) | 0;
  k.ground(y - ry * 1.1, ry * 1.8, 0.5);
  // A small dark heart, well inside, so the outline is all leaf and the sky gets in at the edges.
  // A big tree is looked up into, so its hearts are broad leaves too: a solid one shows its facets.
  const big = n > 40, seg = big ? 0 : 6, ring = [[-0.34, 0.5], [0.3, 0.56]].map(([h, r], j) => Array.from({ length: seg }, (_, i): V3 => { const a = (i + j * 0.5) / seg * TAU, q = r * (0.8 + k.rand() * 0.42); return [x + Math.cos(a) * rx * q, y + ry * (h + (k.rand() - 0.5) * 0.3), z - Math.sin(a) * rz * q]; })), facet = (a: V3, b: V3, d: V3) => { k.paint({ c: dim(c, 0.58 + 0.34 * k.rand()), m: M.cloth, wind: wind * 0.5, vary: 0.03 }).tri(a, b, d); };
  for (let i = 0; i < seg; i++) { const m = (i + 1) % seg; facet([x, y - ry * 0.55, z], ring[0][m], ring[0][i]); facet(ring[0][i], ring[0][m], ring[1][i]); facet(ring[0][m], ring[1][m], ring[1][i]); facet(ring[1][i], ring[1][m], [x, y + ry * 0.68, z]); }
  for (let i = 0; big && i < 17; i++) {
    const u = 0.94 - 1.88 * (i + 0.5) / 17, q = Math.sqrt(1 - u * u), a = i * 2.39996 + k.rand() * 0.8, o = 0.3 + k.rand() * 0.22, s = size * (1.35 + k.rand() * 0.7), t = k.rand() * TAU, p: V3 = [x + rx * q * Math.cos(a) * o, y + ry * u * o, z + rz * q * Math.sin(a) * o], E: V3 = [-Math.sin(a), 0, Math.cos(a)], F: V3 = [-u * Math.cos(a), q, -u * Math.sin(a)], at = (r: number, b: number): V3 => [0, 1, 2].map(j => p[j] + r * s * (E[j] * Math.cos(b) + F[j] * Math.sin(b))) as V3;
    k.paint({ c: dim(c, 0.56 + 0.3 * k.rand()), m: M.leaf, wind: wind * 0.6, vary: 0.03 }).tri(at(0.95, t), at(0.62, t - 2.2), at(0.62, t + 2.2));
  }
  for (let i = 0; i < n; i++) {
    // Two shells of leaf. The inner one lies flatter and darker, the outer one droops and catches the light.
    const inner = i % 3 === 0, u = 0.98 - 1.84 * (i + 0.5) / n, q = Math.sqrt(Math.max(0.02, 1 - u * u)), a = i * 2.39996 + (k.rand() - 0.5) * 0.7, N: V3 = [q * Math.cos(a), u, q * Math.sin(a)], o = inner ? 0.58 + k.rand() * 0.16 : 0.76 + k.rand() * 0.36, p: V3 = [x + rx * N[0] * o, y + ry * u * o, z + rz * N[2] * o];
    const b = a + (k.rand() - 0.5) * 2.2, D: V3 = [Math.cos(b) * (0.35 + 0.65 * Math.abs(u)), -q * 0.6 + 0.2, Math.sin(b) * (0.35 + 0.65 * Math.abs(u))], dl = Math.hypot(...D) || 1, s = size * (inner ? 1.25 : 0.75 + k.rand() * 0.55), S: V3 = [N[1] * D[2] - N[2] * D[1], N[2] * D[0] - N[0] * D[2], N[0] * D[1] - N[1] * D[0]], sl = Math.hypot(...S) || 1, w = s * (inner ? 0.42 : 0.27 + k.rand() * 0.1), at = (t: number, e: number, lift: number): V3 => [p[0] + D[0] / dl * t * s + S[0] / sl * e * w + N[0] * lift * s, p[1] + D[1] / dl * t * s + S[1] / sl * e * w + N[1] * lift * s, p[2] + D[2] / dl * t * s + S[2] / sl * e * w + N[2] * lift * s];
    k.paint({ c: dim(c, (inner ? 0.62 : 0.84) + 0.4 * k.rand() + 0.14 * u), m: M.leaf, wind, vary: 0.03 }); const A = at(-0.48, 0, -0.1), C = at(0.56, 0, 0.18), L = at(0.0, 1, 0.0), R = at(0.0, -1, 0.0); if (inner && n > 40) k.tri(at(-0.4, -1, 0), at(-0.4, 1, 0), at(0.75, 0, 0.1)); else k.tri(A, L, C).tri(A, C, R);
  }
  k.noGround();
}
/** A line of paint through points in local XY, facing +z. */
export function stroke(k: Kit, pts: V2[], w: number, z = 0) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / l, uy = (by - ay) / l, ox = -uy * w / 2, oy = ux * w / 2, e = w * 0.3;
    k.quad([ax - ux * e - ox, ay - uy * e - oy, z], [bx + ux * e - ox, by + uy * e - oy, z], [bx + ux * e + ox, by + uy * e + oy, z], [ax - ux * e + ox, ay - uy * e + oy, z]);
  }
}
/** Brass ring over a square hole of side 2r, so the hole looks round. Local XY, facing +z. */
export function porthole(k: Kit, x: number, y: number, z: number, r: number, paint: Paint = P.brass) {
  k.push().move(x, y, z).pitch(HALF).paint(paint).lathe([[r * 1.48, 0], [r * 1.42, 0.022], [r * 1.08, 0.03], [r, 0.012], [r, -0.05]], 20, 0, 0, 0, { caps: false }); k.paint(P.iron); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; k.cyl(0.009, 0.034, Math.cos(a) * r * 1.26, 0, Math.sin(a) * r * 1.26, 5); } k.pop();
}
/** A bicycle standing on y = 0, pointing along +x. Lean it with roll before you call. */
export function bicycle(k: Kit, paint: Paint, opt: { basket?: boolean; turn?: number } = {}) {
  const tyre = (k: Kit) => { k.paint(P.rubber).torus(0.325, 0.017, 0, 0, 0, 18, 5); k.paint(tint(P.steel, 0x9a9d99)).torus(0.302, 0.009, 0, 0, 0, 18, 4); const a0 = k.rand() * 3; for (let i = 0; i < 7; i++) { const a = a0 + i / 7 * TAU, c = Math.cos(a), s = Math.sin(a); k.sheet([-s * 0.0025, c * 0.0025, 0.02], [s * 0.0025, -c * 0.0025, 0.02], [c * 0.3 + s * 0.0025, s * 0.3 - c * 0.0025, 0], [c * 0.3 - s * 0.0025, s * 0.3 + c * 0.0025, 0]); } k.push().pitch(HALF).cyl(0.022, 0.08, 0, -0.04, 0, 7).pop(); };
  const R = 0.342, bb: V3 = [-0.06, 0.29, 0], seat: V3 = [-0.2, 0.78, 0], head: V3 = [0.36, 0.76, 0], neck: V3 = [0.39, 0.63, 0];
  k.push().move(-0.5, R, 0); tyre(k); k.pop();
  k.paint(paint).tube([bb, seat], 0.016, 6).tube([bb, neck], 0.018, 6).tube([[-0.18, 0.7, 0], head], 0.015, 6).tube([head, neck], 0.02, 6, true);
  for (const s of [-1, 1]) k.tube([[bb[0], bb[1], s * 0.03], [-0.5, R, s * 0.05]], 0.009, 5).tube([[-0.18, 0.7, s * 0.015], [-0.5, R, s * 0.05]], 0.008, 5);
  k.paint(P.iron).push().move(-0.06, 0.29, 0.04).pitch(HALF).cyl(0.09, 0.008, 0, 0, 0, 12).pop().beam([-0.06, 0.29, 0.06], [0.06, 0.17, 0.06], 0.014, 0.02).beam([-0.06, 0.29, -0.06], [-0.18, 0.41, -0.06], 0.014, 0.02).box(0.08, 0.018, 0.09, 0.07, 0.155, 0.11).box(0.08, 0.018, 0.09, -0.19, 0.405, -0.11);
  k.paint(tint(P.timber, 0x4a3020, { m: M.cloth })).skin([[-0.33, 0.075], [-0.24, 0.08], [-0.14, 0.035], [-0.07, 0.02]].map(([x, w]): V3[] => [[x, 0.83, w], [x, 0.875, w * 0.6], [x, 0.875, -w * 0.6], [x, 0.83, -w], [x, 0.815, 0]].map(([a, b, c]): V3 => [a, b, c]).reverse()), { caps: true }); k.paint(P.steel).cyl(0.012, 0.07, seat[0] - 0.02, 0.76, 0, 6);
  // Fork, bars and front wheel turn together.
  k.push().move(0.375, 0, 0).turn(opt.turn ?? 0.35).move(-0.375, 0, 0); k.push().move(0.52, R, 0); tyre(k); k.pop(); k.paint(paint); for (const s of [-1, 1]) k.tube([[0.395, 0.62, s * 0.03], [0.43, 0.5, s * 0.045], [0.52, R, s * 0.05]], 0.009, 5);
  k.paint(P.steel).tube([[0.355, 0.78, 0], [0.34, 0.92, 0]], 0.012, 6).tube([[0.18, 0.95, -0.27], [0.3, 0.965, -0.24], [0.35, 0.92, -0.08], [0.35, 0.92, 0.08], [0.3, 0.965, 0.24], [0.18, 0.95, 0.27]], 0.011, 5); k.paint(P.rubber).tube([[0.15, 0.945, -0.275], [0.26, 0.96, -0.25]], 0.016, 6).tube([[0.15, 0.945, 0.275], [0.26, 0.96, 0.25]], 0.016, 6);
  k.paint(P.steel).push().move(0.45, 0.84, 0).turn(HALF).pitch(HALF).lathe([[0.02, -0.05], [0.045, 0]], 9, 0, 0, 0, { caps: false }).paint({ ...P.glass }).lathe([[0.042, 0], [0.001, 0.008]], 9, 0, 0, 0, { caps: false }).pop();
  if (opt.basket) { k.paint(tint(P.rope, 0xa98a55)); const b = (y: number, w: number, d: number): V3[] => [[0.6 - w, y, d], [0.6 + w, y, d], [0.6 + w, y, -d], [0.6 - w, y, -d]]; k.skin([b(0.72, 0.09, 0.12), b(0.93, 0.12, 0.16)], { flat: true }).skin([b(0.93, 0.114, 0.154), b(0.725, 0.086, 0.115)], { flat: true }); k.quad([0.51, 0.73, 0.12], [0.69, 0.73, 0.12], [0.69, 0.73, -0.12], [0.51, 0.73, -0.12]); k.beam([0.48, 0.93, 0.16], [0.72, 0.93, 0.16], 0.016).beam([0.48, 0.93, -0.16], [0.72, 0.93, -0.16], 0.016).beam([0.72, 0.93, 0.16], [0.72, 0.93, -0.16], 0.016).beam([0.48, 0.93, 0.16], [0.48, 0.93, -0.16], 0.016); }
  k.pop();
}
