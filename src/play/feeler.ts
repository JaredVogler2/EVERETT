// Whether there is anything in the way. A camera has no body, and could go
// through a wall, or a coat, or a bus. This is so that it knows not to.
import { Matrix4, Vector3 } from 'three';
import { combed, type Mesh as Cut } from '../render/kit.ts';
import { sliced } from '../render/slices.ts';
import { CAR, freightAt, type CarKind } from './ride.ts';
import { idOf } from './layout.ts';
import type { Body, Part, TownSet } from './set.ts';

/** A piece the way it is felt: its triangles in order, the boxes they come in, the box they are all in, and where what is no wall to a camera begins. That is what is only drawn at arm's length over something coarser, then leaves, then clear glass. */
interface Shape { index: ArrayLike<number>; rows: Float32Array; box: Float32Array; near: number; leaf: number; clear: number; /** Eight rows at a time: which is the first, how many numbers later the last one ends, and the box they are in. */ groups: Float32Array; /** The triangles of each row again, in little heaps, once anybody has come near it. */ heaps: (Heap | undefined)[] }
/** So many triangles to a heap, a box to each heap, and nine numbers to a triangle: a corner, and the two sides that start there. */
interface Heap { box: Float32Array; tri: Float32Array }
const HEAP = 8, GROUP = 8;
interface Felt { name: string; body: Body; P: Float32Array; shape: Shape; own: Matrix4; /** From the world to the piece, now and a moment ago. */ in: Matrix4; was: Matrix4; /** The box it is in, in the world, wherever it was in either of them. */ out: Float32Array; now?: Float32Array; /** Only there some of the time. */ when?: (t: number) => boolean; off?: boolean }
const ROW = 8, made = new WeakMap<Cut, Shape>(), widest = () => Float32Array.of(1e9, 1e9, 1e9, -1e9, -1e9, -1e9), NOWHERE = widest();
/** Most pieces come from the shop in slices already. A small one is one box, or one to each kind. */
function shape(cut: Cut): Shape {
  let s = made.get(cut); if (s) return s; const c = cut.slices ? cut : sliced(combed({ ...cut })), n = c.index.length, clear = c.clear ?? n, leaf = c.leaf ?? clear, near = c.near ?? leaf; let rows = c.slices;
  if (!rows) { const P = c.position, out: number[] = []; for (const [a, b] of [[0, near], [near, leaf], [leaf, clear], [clear, n]]) { if (a === b) continue; const x = widest(); for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) { const q = P[c.index[i] * 3 + k]; if (q < x[k]) x[k] = q; if (q > x[k + 3]) x[k + 3] = q; } out.push(a, b - a, ...x); } rows = Float32Array.from(out); }
  const box = widest(), many = rows.length / ROW, groups = new Float32Array(Math.ceil(many / GROUP) * ROW); for (let g = 0; g < groups.length; g += ROW) { const a = g * GROUP, b = Math.min(rows.length, a + GROUP * ROW), x = widest(); for (let r = a; r < b; r += ROW) for (let k = 0; k < 3; k++) { x[k] = Math.min(x[k], rows[r + 2 + k]); x[k + 3] = Math.max(x[k + 3], rows[r + 5 + k]); } groups.set([a, b, ...x], g); for (let k = 0; k < 3; k++) { box[k] = Math.min(box[k], x[k]); box[k + 3] = Math.max(box[k + 3], x[k + 3]); } }
  s = { index: c.index, rows, box, near, leaf, clear, groups, heaps: [] }; made.set(cut, s); return s;
}
/** Five bits of each of three numbers, taking turns: whatever is close together in space comes out close together in order. */
const spread = (v: number) => { let x = v & 63; x = (x | x << 8) & 0x300f; x = (x | x << 4) & 0x30c3; return (x | x << 2) & 0x9249; };
/** Sort a row of triangles by where they are, so that a line only has to look at the few that it passes. */
function heap(P: ArrayLike<number>, I: ArrayLike<number>, R: Float32Array, r: number): Heap {
  const start = R[r], n = R[r + 1] / 3, sx = 21 / Math.max(1e-6, R[r + 5] - R[r + 2]), sy = 21 / Math.max(1e-6, R[r + 6] - R[r + 3]), sz = 21 / Math.max(1e-6, R[r + 7] - R[r + 4]), x0 = R[r + 2] * 3, y0 = R[r + 3] * 3, z0 = R[r + 4] * 3, order = new Float64Array(n);
  for (let i = 0; i < n; i++) { const j = start + i * 3, a = I[j] * 3, b = I[j + 1] * 3, c = I[j + 2] * 3; order[i] = (spread((P[a] + P[b] + P[c] - x0) * sx) | spread((P[a + 1] + P[b + 1] + P[c + 1] - y0) * sy) << 1 | spread((P[a + 2] + P[b + 2] + P[c + 2] - z0) * sz) << 2) * 65536 + i; } order.sort();
  const box = new Float32Array(Math.ceil(n / HEAP) * 6), tri = new Float32Array(n * 9); for (let h = 0; h < box.length; h += 6) { box[h] = box[h + 1] = box[h + 2] = Infinity; box[h + 3] = box[h + 4] = box[h + 5] = -Infinity; }
  for (let i = 0; i < n; i++) { const j = start + (order[i] % 65536) * 3, h = Math.floor(i / HEAP) * 6; for (let c = 0; c < 3; c++) { const o = I[j + c] * 3; for (let k = 0; k < 3; k++) { const v = P[o + k]; tri[i * 9 + c * 3 + k] = c ? v - tri[i * 9 + k] : v; if (v < box[h + k]) box[h + k] = v; if (v > box[h + 3 + k]) box[h + 3 + k] = v; } } } return { box, tri };
}
/** Does the line from a, `d` long, come into this box before `most` of the way? */
function meets(R: Float32Array, o: number, ax: number, ay: number, az: number, dx: number, dy: number, dz: number, most: number): boolean {
  let lo = 0, hi = most; const E = 1e-4;
  if (dx === 0) { if (ax < R[o] - E || ax > R[o + 3] + E) return false; } else { const p = (R[o] - E - ax) / dx, q = (R[o + 3] + E - ax) / dx; if (p < q) { if (p > lo) lo = p; if (q < hi) hi = q; } else { if (q > lo) lo = q; if (p < hi) hi = p; } if (lo > hi) return false; }
  if (dy === 0) { if (ay < R[o + 1] - E || ay > R[o + 4] + E) return false; } else { const p = (R[o + 1] - E - ay) / dy, q = (R[o + 4] + E - ay) / dy; if (p < q) { if (p > lo) lo = p; if (q < hi) hi = q; } else { if (q > lo) lo = q; if (p < hi) hi = p; } if (lo > hi) return false; }
  if (dz === 0) { if (az < R[o + 2] - E || az > R[o + 5] + E) return false; } else { const p = (R[o + 2] - E - az) / dz, q = (R[o + 5] + E - az) / dz; if (p < q) { if (p > lo) lo = p; if (q < hi) hi = q; } else { if (q > lo) lo = q; if (p < hi) hi = p; } if (lo > hi) return false; }
  return true;
}
/** What a line may run into: only what is solid, leaves as well, or nothing but clear glass. */
export type Touch = 'solid' | 'soft' | 'glass';

/** Eight corners of a box, somewhere else. */
function abroad(box: Float32Array, m: Matrix4, out: Float32Array): void {
  const e = m.elements; for (let k = 0; k < 3; k++) { let lo = e[12 + k], hi = lo; for (let c = 0; c < 3; c++) { const a = e[c * 4 + k] * box[c], b = e[c * 4 + k] * box[c + 3]; lo += Math.min(a, b); hi += Math.max(a, b); } if (lo < out[k]) out[k] = lo; if (hi > out[k + 3]) out[k + 3] = hi; }
}

export class Feeler {
  private all: Felt[] = []; private a = new Vector3(); private b = new Vector3(); private moving: Body[] = []; private m = new Matrix4(); private cars: { z: number; kind: CarKind; n: number }[] = []; private set: TownSet; private t = NaN; rays = 0;
  /** Everything that stands where the story is now, whether or not it is near enough to be drawn. */
  constructor(set: TownSet, bodies: Iterable<Body> = Object.values(set.bodies)) {
    this.set = set; const inside = set.land.parts.has('hallInside');
    for (const body of bodies) {
      if (body.deck.off) continue; if (body !== set.land) this.moving.push(body);
      for (const [id, part] of body.parts) { const e = part.entry; if (!part.cut.index.length || (e.when && !e.when(set.now)) || e.unless || (id === 'hallPanes' && inside)) continue; const m = part.mesh, s = shape(part.cut), out = widest(); m.updateMatrix(); abroad(s.box, m.matrix, out); const inv = m.matrix.clone().invert(); this.all.push({ name: idOf(e), body, P: part.cut.position, shape: s, own: m.matrix.clone(), in: inv, was: inv.clone(), out }); }
    }
    // Her door is no part of the bus. It is open for as long as she is waiting.
    const door = set.moving.shut, bus = set.bodies.bus; if (door && this.moving.includes(bus)) this.all.push({ name: 'busDoor', body: bus, P: door.position, shape: shape(door), own: new Matrix4(), in: new Matrix4(), was: new Matrix4(), out: widest(), when: t => !set.moving.ajar(t) });
    this.when(set.t);
  }
  /** The same town at another minute: only what moves has to be looked up again. The sea itself is left out of it. */
  when(t: number, going = false): this {
    if (t === this.t && !going) return this; const at = new Map<Body, Matrix4>(); if (t !== this.t) for (const b of this.moving) { const f = this.set.berth(b, t); at.set(b, new Matrix4().makeRotationY(f.ry).setPosition(f.x, f.y, f.z)); } this.t = t;
    for (const f of this.all) { if (f.body === this.set.land) continue; if (going) f.was.copy(f.in); const w = at.get(f.body); if (w) { this.m.multiplyMatrices(w, f.own); f.in.copy(this.m).invert(); if (!going) f.out.set(NOWHERE); else { const o = f.out, x = f.now ?? NOWHERE; o.set(x); } f.now ??= widest(); f.now.set(NOWHERE); abroad(f.shape.box, this.m, f.now); for (let k = 0; k < 3; k++) { f.out[k] = Math.min(f.out[k], f.now[k]); f.out[k + 3] = Math.max(f.out[k + 3], f.now[k + 3]); } } if (!going) f.was.copy(f.in); if (f.when) f.off = !f.when(t); } freightAt(this.set.trips.freight, t, this.cars); return this;
  }
  /** The next moment. Until the one after, `hit` goes from where something was in the last one to where it is in this, and whatever moved meanwhile has moved. */
  next(t: number): this { return this.when(t, true); }
  /** What is hit first on the way from one place to another, and how much of the way it is. */
  hit(from: Vector3, to: Vector3, what: Touch = 'solid'): { k: number; name: string } | null {
    let best = 1, name = ''; const { a, b } = this; this.rays++;
    // A freight train is a wall fifteen meters to a car, wherever the gaps are.
    if (what !== 'glass' && this.cars.length && Math.min(from.x, to.x) < -247.6 && Math.max(from.x, to.x) > -251.4) for (const c of this.cars) { const R = Float32Array.of(-251.4, 2, c.z - CAR / 2 - 1.5, -247.6, 7, c.z + CAR / 2 + 1.5); if (meets(R, 0, from.x, from.y, from.z, to.x - from.x, to.y - from.y, to.z - from.z, 1)) return { k: 0, name: 'freight' }; }
    const x0 = Math.min(from.x, to.x), x1 = Math.max(from.x, to.x), y0 = Math.min(from.y, to.y), y1 = Math.max(from.y, to.y), z0 = Math.min(from.z, to.z), z1 = Math.max(from.z, to.z);
    for (const f of this.all) {
      const o = f.out; if (f.off || x0 > o[3] || x1 < o[0] || y0 > o[4] || y1 < o[1] || z0 > o[5] || z1 < o[2]) continue; a.copy(from).applyMatrix4(f.was); b.copy(to).applyMatrix4(f.in); const ax = a.x, ay = a.y, az = a.z, dx = b.x - ax, dy = b.y - ay, dz = b.z - az, P = f.P, k = f.shape, R = k.rows, I = k.index; if (!meets(k.box, 0, ax, ay, az, dx, dy, dz, best)) continue;
      const G = k.groups; for (let g = 0; g < G.length; g += ROW) { if (!meets(G, g + 2, ax, ay, az, dx, dy, dz, best)) continue; for (let r = G[g], last = G[g + 1]; r < last; r += ROW) {
        const start = R[r]; if (what === 'glass' ? start < k.clear : start >= k.near && (start < k.leaf || start >= k.clear || what !== 'soft')) continue; if (!meets(R, r + 2, ax, ay, az, dx, dy, dz, best)) continue;
        const H = k.heaps[r] ??= heap(P, I, R, r), V = H.tri; for (let h = 0, first = 0; h < H.box.length; h += 6, first += HEAP * 9) { if (!meets(H.box, h, ax, ay, az, dx, dy, dz, best)) continue; for (let i = first, n = Math.min(V.length, first + HEAP * 9); i < n; i += 9) {
          const ex = V[i + 3], ey = V[i + 4], ez = V[i + 5], fx = V[i + 6], fy = V[i + 7], fz = V[i + 8], px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz;
          if (det > -1e-12 && det < 1e-12) continue; const o = 1 / det, tx = ax - V[i], ty = ay - V[i + 1], tz = az - V[i + 2], u = (tx * px + ty * py + tz * pz) * o; if (u < 0 || u > 1) continue; const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, v = (dx * qx + dy * qy + dz * qz) * o; if (v < 0 || u + v > 1) continue;
          const t = (fx * qx + fy * qy + fz * qz) * o; if (t >= 0 && t < best) { best = t; name = f.name; }
        } }
      } }
    }
    return best < 1 ? { k: best, name } : null;
  }
  /** How far the nearest solid thing is from here, if it is nearer than `most`. */
  gap(at: Vector3, most: number): { d: number; name: string } {
    let best = most * most, name = ''; const { a } = this;
    for (const f of this.all) {
      const o = f.out; if (f.off || at.x > o[3] + most || at.x < o[0] - most || at.y > o[4] + most || at.y < o[1] - most || at.z > o[5] + most || at.z < o[2] - most) continue; a.copy(at).applyMatrix4(f.in); const P = f.P, k = f.shape, R = k.rows, I = k.index, B = k.box; { const x = Math.max(B[0] - a.x, 0, a.x - B[3]), y = Math.max(B[1] - a.y, 0, a.y - B[4]), z = Math.max(B[2] - a.z, 0, a.z - B[5]); if (x * x + y * y + z * z >= best) continue; }
      const G = k.groups; for (let g = 0; g < G.length; g += ROW) { { const x = Math.max(G[g + 2] - a.x, 0, a.x - G[g + 5]), y = Math.max(G[g + 3] - a.y, 0, a.y - G[g + 6]), z = Math.max(G[g + 4] - a.z, 0, a.z - G[g + 7]); if (x * x + y * y + z * z >= best) continue; } for (let r = G[g], last = G[g + 1]; r < last; r += ROW) {
        if (R[r] >= k.near) continue; const x = Math.max(R[r + 2] - a.x, 0, a.x - R[r + 5]), y = Math.max(R[r + 3] - a.y, 0, a.y - R[r + 6]), z = Math.max(R[r + 4] - a.z, 0, a.z - R[r + 7]); if (x * x + y * y + z * z >= best) continue;
        const H = k.heaps[r] ??= heap(P, I, R, r), V = H.tri, b = H.box; for (let h = 0, first = 0; h < b.length; h += 6, first += HEAP * 9) { const x = Math.max(b[h] - a.x, 0, a.x - b[h + 3]), y = Math.max(b[h + 1] - a.y, 0, a.y - b[h + 4]), z = Math.max(b[h + 2] - a.z, 0, a.z - b[h + 5]); if (x * x + y * y + z * z >= best) continue; for (let i = first, n = Math.min(V.length, first + HEAP * 9); i < n; i += 9) { const d = near(a, V, i); if (d < best) { best = d; name = f.name; } } }
      } }
    }
    return { d: Math.sqrt(best), name };
  }
}

/** The square of how far a point is from a triangle. */
function near(p: Vector3, V: Float32Array, i: number): number {
  const ax = V[i], ay = V[i + 1], az = V[i + 2], abx = V[i + 3], aby = V[i + 4], abz = V[i + 5], acx = V[i + 6], acy = V[i + 7], acz = V[i + 8], apx = p.x - ax, apy = p.y - ay, apz = p.z - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz, to = (x: number, y: number, z: number) => x * x + y * y + z * z; if (d1 <= 0 && d2 <= 0) return to(apx, apy, apz);
  const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) return to(bpx, bpy, bpz);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return to(apx - v * abx, apy - v * aby, apz - v * abz); }
  const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) return to(cpx, cpy, cpz);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return to(apx - w * acx, apy - w * acy, apz - w * acz); }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return to(bpx - w * (acx - abx), bpy - w * (acy - aby), bpz - w * (acz - abz)); }
  const o = 1 / (va + vb + vc), v = vb * o, w = vc * o; return to(apx - v * abx - w * acx, apy - v * aby - w * acy, apz - v * abz - w * acz);
}
