// Light that has already touched something. A lattice of places in a room, and
// for each of them which lumps of the room it can see. That part is worked out
// once. After it, a change of sun or lamps is only a matter of adding up.
import { FACE, Grid } from './grid.ts';

/** How much of its color a wall hands on. A camera sets its white by the room it is in, so some of it is lost. */
const KEEN = .60;
/** Numbers kept for every place: for red, green, blue and open sky, how much there is on average and which way it leans. */
export const KEPT = 16;
export interface Bulb { x: number; y: number; z: number; /** How far it reaches. */ r: number; c: readonly [number, number, number]; /** Hung in this room, so the shader will see to it. */ own: boolean }
export interface Weather {
  /** Toward the sun, in the room's own space, and how bright a white page facing it is. */ sun: readonly [number, number, number]; light: readonly [number, number, number];
  /** What gets in along each ray that meets nothing. Three numbers to a ray, in the order of rays(). */ sky: Float32Array;
  /** What a clean white page would have to send back to be as bright as the ground outside. */ ground: readonly [number, number, number];
}
/** Evenly round the whole compass, up and down. */
export function rays(n: number): Float32Array { const out = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, s = Math.sqrt(1 - y * y), a = i * 2.399963229728653; out[i * 3] = Math.cos(a) * s; out[i * 3 + 1] = y; out[i * 3 + 2] = Math.sin(a) * s; } return out; }
/** The way a lamp falls off. The same as reachOf in the shader. */
export const reach = (d2: number, r: number): number => { const k = d2 / (r * r); if (k >= 1) return 0; const w = 1 - k * k; return 1.43 / (d2 + .6) * w * w; };

/** The six rays nearest to each. */
function beside(d: Float32Array, n: number): Uint16Array { const out = new Uint16Array(n * 6); for (let i = 0; i < n; i++) { const near = Array.from({ length: n }, (_, j) => j).filter(j => j !== i).map(j => ({ j, c: d[i * 3] * d[j * 3] + d[i * 3 + 1] * d[j * 3 + 1] + d[i * 3 + 2] * d[j * 3 + 2] })).sort((a, b) => b.c - a.c); for (let k = 0; k < 6; k++) out[i * 6 + k] = near[k].j; } return out; }

export interface Lattice { nx: number; ny: number; nz: number; /** Where one of them is. */ at(i: number, j: number, k: number, out: Float32Array): void; /** Whether it counts as being in here at all. */ inside?(x: number, y: number, z: number): boolean; /** A room: places that see mostly sky are out on the roof. */ closed: boolean }

export class Field {
  readonly n: number; readonly out: Float32Array; private hits: Int32Array; /** How much of each ray gets away, in fifths. */ private away: Uint8Array; private dirs: Float32Array; private R: number; private pos: Float32Array; private good: Uint8Array;
  private far: Int32Array = new Int32Array(0); private S = 0; private sp = new Float32Array(0); private near = new Int32Array(0); private alb = new Float32Array(0); private face = new Uint8Array(0); private page = new Float32Array(0); private lampOn = new Float32Array(0); private spill: Float32Array; private raw: Float32Array; ready = false; private lamps: readonly Bulb[] = [];
  readonly grid: Grid; readonly l: Lattice; private beyond: Grid | null;
  constructor(grid: Grid, l: Lattice, count: number, beyond: Grid | null = null) {
    this.grid = grid; this.l = l; this.beyond = beyond; this.n = l.nx * l.ny * l.nz; this.R = count; this.dirs = rays(count); this.hits = new Int32Array(this.n * count); this.away = new Uint8Array(this.n * count); this.pos = new Float32Array(this.n * 3); this.good = new Uint8Array(this.n); this.out = new Float32Array(this.n * KEPT); this.raw = new Float32Array(this.n * KEPT); this.spill = new Float32Array(this.n * 12);
  }
  /** Look round from everywhere. Gives way now and then so something else can be done. */
  *trace(): Generator<number, void, void> {
    const { grid, l, dirs, R, hits, pos, good } = this, p = new Float32Array(3), seen = new Int32Array(grid.count * 6), list: number[] = [];
    for (let j = 0, i = 0; j < l.ny; j++) { for (let k = 0; k < l.nz; k++) for (let h = 0; h < l.nx; h++, i++) {
      l.at(h, j, k, p); pos.set(p, i * 3); const id = grid.index(p[0], p[1], p[2]); if (id < 0 || grid.solid[id] > 200 || l.inside && !l.inside(p[0], p[1], p[2])) { good[i] = 0; continue; }
      let away = 0, behind = 0; const luck = Math.imul(i + 1, 2654435761);
      for (let r = 0; r < R; r++) { const c = grid.cast(p[0], p[1], p[2], dirs[r * 3], dirs[r * 3 + 1], dirs[r * 3 + 2], luck ^ r * 7919); hits[i * R + r] = c; if (c < 0) { if (dirs[r * 3 + 1] > 0) away++; } else if (grid.back[c]) behind++; }
      good[i] = behind > R * .27 || l.closed && away > R * .36 ? 0 : 1; if (good[i]) for (let r = 0; r < R; r++) { const c = hits[i * R + r]; if (c >= 0 && !seen[c]) { list.push(c); seen[c] = list.length; } }
    } yield (j + 1) / l.ny * .8; }
    // Round the edge of a window, or of a roof against the sky, look again and look harder.
    const edge = beside(dirs, R), wide = 1.75 / Math.sqrt(R), off = [[.62, .18], [-.2, .62], [-.62, -.2], [.2, -.62]], away = this.away;
    for (let i = 0; i < this.n; i++) {
      if (!good[i]) continue; const o = i * R; for (let r = 0; r < R; r++) away[o + r] = hits[o + r] < 0 ? 5 : 0;
      for (let r = 0; r < R; r++) {
        const mine = hits[o + r] < 0; let mixed = false; for (let e = 0; e < 6 && !mixed; e++) mixed = hits[o + edge[r * 6 + e]] < 0 !== mine; if (!mixed) continue;
        const x = dirs[r * 3], y = dirs[r * 3 + 1], z = dirs[r * 3 + 2], h = Math.hypot(x, z) || 1, tx = -z / h, tz = x / h, bx = -y * tz, by = z * tx - x * tz, bz = y * tx; let gone = mine ? 1 : 0, met = hits[o + r];
        for (let e = 0; e < 4; e++) { const u = off[e][0] * wide, v = off[e][1] * wide, X = x + tx * u + bx * v, Y = y + by * v, Z = z + tz * u + bz * v, l = 1 / Math.hypot(X, Y, Z), c = grid.cast(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], X * l, Y * l, Z * l, Math.imul(i + 1, 2654435761) ^ (r * 4 + e) * 7919); if (c < 0) gone++; else if (met < 0) { met = c; if (!seen[c]) { list.push(c); seen[c] = list.length; } } }
        away[o + r] = gone; hits[o + r] = met;
      } if (i % 1500 === 1499) yield .8 + i / this.n * .1;
    }
    // The lumps that anybody can see, and nobody else.
    const S = this.S = list.length, at = grid.at, s = grid.size; this.far = new Int32Array(S); this.sp = new Float32Array(S * 3); this.alb = new Float32Array(S * 3); this.face = new Uint8Array(S); this.page = new Float32Array(S * 3); this.lampOn = new Float32Array(S * 3); const back = new Int32Array(grid.count + 1); for (let v = 0; v < grid.slot.length; v++) if (grid.slot[v]) back[grid.slot[v]] = v;
    for (let q = 0; q < S; q++) { const c = list[q], f = c % 6, w = (c - f) / 6, v = back[w + 1], x = v % grid.nx, z = Math.floor(v / grid.nx) % grid.nz, y = Math.floor(v / (grid.nx * grid.nz)); this.face[q] = f; this.sp[q * 3] = at.x0 + (x + .5 + FACE[f][0] * .56) * s; this.sp[q * 3 + 1] = at.y0 + (y + .5 + FACE[f][1] * .56) * s; this.sp[q * 3 + 2] = at.z0 + (z + .5 + FACE[f][2] * .56) * s; const side = (f & 1 ? 3 : 0) + w * 6, g0 = grid.color, m = g0[side] * .3 + g0[side + 1] * .6 + g0[side + 2] * .1; for (let k = 0; k < 3; k++) this.alb[q * 3 + k] = .03 + .94 * (m + (g0[side + k] - m) * KEEN); }
    for (let i = 0; i < hits.length; i++) hits[i] = hits[i] < 0 || !good[(i / R) | 0] ? -1 : seen[hits[i]] - 1;
    yield .94; this.neighbors(); this.beside(seen, back, list); this.ready = true;
  }
  /** The lumps next to each one that face the same way. What a ray brings back is a patch, not a point. */
  private side: Int32Array = new Int32Array(0);
  private beside(seen: Int32Array, back: Int32Array, list: number[]) { const g = this.grid, up = [1, g.nx * g.nz, g.nx], S = this.S; this.side = new Int32Array(S * 4).fill(-1); for (let q = 0; q < S; q++) { const c = list[q], f = c % 6, v = back[(c - f) / 6 + 1], a = up[f < 2 ? 1 : 0], b = up[f > 3 ? 1 : 2]; [v - a, v + a, v - b, v + b].forEach((w, e) => { const s = w >= 0 && w < g.slot.length ? g.slot[w] : 0; if (s) this.side[q * 4 + e] = seen[(s - 1) * 6 + f] - 1; }); } }
  /** For every lump, a good place just in front of it. */
  private neighbors() {
    const { S, sp, face, pos, good, n } = this, cell = Math.max(.4, this.grid.size * 3), key = (x: number, y: number, z: number) => Math.floor(x / cell) * 73856093 ^ Math.floor(y / cell) * 19349663 ^ Math.floor(z / cell) * 83492791, bins = new Map<number, number[]>(); for (let i = 0; i < n; i++) if (good[i]) { const k = key(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), b = bins.get(k); if (b) b.push(i); else bins.set(k, [i]); }
    this.near = new Int32Array(S).fill(-1); for (let q = 0; q < S; q++) { const f = FACE[face[q]], x = sp[q * 3] + f[0] * .35, y = sp[q * 3 + 1] + f[1] * .35, z = sp[q * 3 + 2] + f[2] * .35; let best = -1, least = 1e9; for (let w = 1; w < 7 && best < 0; w += w) for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) for (let c = -w; c <= w; c++) { if (w > 1 && Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) <= w / 2) continue; const list = bins.get(key(x + a * cell, y + b * cell, z + c * cell)); if (!list) continue; for (const i of list) { const dx = pos[i * 3] - x, dy = pos[i * 3 + 1] - y, dz = pos[i * 3 + 2] - z, behind = dx * f[0] + dy * f[1] + dz * f[2] < -.36 ? 9 : 0, d = dx * dx + dy * dy + dz * dz + behind; if (d < least) { least = d; best = i; } } } this.near[q] = best; }
  }
  /** Hang the lamps. */
  hang(lamps: readonly Bulb[]) {
    this.lamps = lamps; const { S, sp, face, lampOn, grid, spill, pos, good, n } = this; lampOn.fill(0); spill.fill(0);
    for (const b of lamps) {
      for (let q = 0; q < S; q++) { const dx = b.x - sp[q * 3], dy = b.y - sp[q * 3 + 1], dz = b.z - sp[q * 3 + 2], d2 = dx * dx + dy * dy + dz * dz, a = reach(d2, b.r); if (a <= 0) continue; const f = FACE[face[q]], d = Math.sqrt(d2) + 1e-6, cos = (dx * f[0] + dy * f[1] + dz * f[2]) / d; if (cos <= 0 || this.blocked(sp[q * 3], sp[q * 3 + 1], sp[q * 3 + 2], b, d)) continue; for (let k = 0; k < 3; k++) lampOn[q * 3 + k] += b.c[k] * a * cos; }
      // Somebody else's lamp, through a door. Nobody will see to it unless it is kept here.
      if (!b.own) for (let i = 0; i < n; i++) { if (!good[i]) continue; const dx = b.x - pos[i * 3], dy = b.y - pos[i * 3 + 1], dz = b.z - pos[i * 3 + 2], d2 = dx * dx + dy * dy + dz * dz, a = reach(d2, b.r) * .25; if (a <= 0) continue; const d = Math.sqrt(d2) + 1e-6; if (this.blocked(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], b, d)) continue; for (let k = 0; k < 3; k++) { const o = i * 12 + k * 4, v = b.c[k] * a; spill[o] += v; spill[o + 1] += v * dx / d; spill[o + 2] += v * dy / d; spill[o + 3] += v * dz / d; } }
    }
    void grid;
  }
  private blocked(x: number, y: number, z: number, b: Bulb, d: number): boolean { const g = this.grid, hit = g.cast(x, y, z, (b.x - x) / d, (b.y - y) / d, (b.z - z) / d); if (hit < 0) return false; const s = (hit - hit % 6) / 6; void s; return this.before(hit, x, y, z, d - .45); }
  /** Whether what was hit is nearer than that. */
  private back: Int32Array | null = null;
  private before(hit: number, x: number, y: number, z: number, d: number): boolean { const g = this.grid; if (!this.back) { this.back = new Int32Array(g.count + 1); for (let v = 0; v < g.slot.length; v++) if (g.slot[v]) this.back[g.slot[v]] = v; } const v = this.back[(hit - hit % 6) / 6 + 1], X = g.at.x0 + (v % g.nx + .5) * g.size, Z = g.at.z0 + (Math.floor(v / g.nx) % g.nz + .5) * g.size, Y = g.at.y0 + (Math.floor(v / (g.nx * g.nz)) + .5) * g.size; return Math.hypot(X - x, Y - y, Z - z) < d; }
  /** Add it all up for this sun and this much lamp. `times` is how often light is let go round again. */
  light(w: Weather, lamp: number, times: number) {
    const { S, sp, face, alb, page, near, raw, hits, away, side, R, n, dirs, good, grid, lampOn, spill, out } = this, [sx, sy, sz] = w.sun, bright = w.light[0] + w.light[1] + w.light[2] > 1e-4, sunny = new Float32Array(S);
    if (bright) for (let q = 0; q < S; q++) { const f = FACE[face[q]], cos = f[0] * sx + f[1] * sy + f[2] * sz; if (cos <= .01) continue; const x = sp[q * 3], y = sp[q * 3 + 1], z = sp[q * 3 + 2]; if (grid.cast(x, y, z, sx, sy, sz, q) < 0 && !(this.beyond && this.beyond.cast(x, y, z, sx, sy, sz, q) >= 0)) sunny[q] = cos; }
    const L = new Float32Array(S * 3); for (let turn = 0; turn <= times; turn++) {
      for (let q = 0; q < S; q++) {
        const i = near[q], f = FACE[face[q]], s = sunny[q]; for (let k = 0; k < 3; k++) { let v = s * w.light[k] + lampOn[q * 3 + k] * lamp; if (i >= 0 && (turn || this.warm)) { const o = i * KEPT + k * 4; v += Math.max(raw[o] * .1, raw[o] + 2 * (raw[o + 1] * f[0] + raw[o + 2] * f[1] + raw[o + 3] * f[2])); } page[q * 3 + k] = v * alb[q * 3 + k]; }
      }
      for (let q = 0; q < S; q++) { let a = page[q * 3] * 2, b = page[q * 3 + 1] * 2, c = page[q * 3 + 2] * 2, w = 2; for (let e = 0; e < 4; e++) { const p = side[q * 4 + e]; if (p < 0) continue; a += page[p * 3]; b += page[p * 3 + 1]; c += page[p * 3 + 2]; w++; } L[q * 3] = a / w; L[q * 3 + 1] = b / w; L[q * 3 + 2] = c / w; }
      const one = 1 / R; for (let i = 0; i < n; i++) {
        if (!good[i]) continue; let r0 = 0, rx = 0, ry = 0, rz = 0, g0 = 0, gx = 0, gy = 0, gz = 0, b0 = 0, bx = 0, by = 0, bz = 0, o0 = 0, ox = 0, oy = 0, oz = 0;
        for (let r = 0, h = i * R; r < R; r++, h++) {
          const q = hits[h], x = dirs[r * 3], y = dirs[r * 3 + 1], z = dirs[r * 3 + 2], f = away[h] * .2; let a = 0, b = 0, c = 0; if (f < 1 && q >= 0) { const m = 1 - f; a = L[q * 3] * m; b = L[q * 3 + 1] * m; c = L[q * 3 + 2] * m; } if (f > 0) { if (y > 0) { a += w.sky[r * 3] * f; b += w.sky[r * 3 + 1] * f; c += w.sky[r * 3 + 2] * f; o0 += f; ox += x * f; oy += y * f; oz += z * f; } else { a += w.ground[0] * f; b += w.ground[1] * f; c += w.ground[2] * f; } }
          r0 += a; rx += a * x; ry += a * y; rz += a * z; g0 += b; gx += b * x; gy += b * y; gz += b * z; b0 += c; bx += c * x; by += c * y; bz += c * z;
        }
        const o = i * KEPT, s = i * 12; raw[o] = r0 * one + spill[s] * lamp; raw[o + 1] = rx * one + spill[s + 1] * lamp; raw[o + 2] = ry * one + spill[s + 2] * lamp; raw[o + 3] = rz * one + spill[s + 3] * lamp; raw[o + 4] = g0 * one + spill[s + 4] * lamp; raw[o + 5] = gx * one + spill[s + 5] * lamp; raw[o + 6] = gy * one + spill[s + 6] * lamp; raw[o + 7] = gz * one + spill[s + 7] * lamp; raw[o + 8] = b0 * one + spill[s + 8] * lamp; raw[o + 9] = bx * one + spill[s + 9] * lamp; raw[o + 10] = by * one + spill[s + 10] * lamp; raw[o + 11] = bz * one + spill[s + 11] * lamp; raw[o + 12] = o0 * one; raw[o + 13] = ox * one; raw[o + 14] = oy * one; raw[o + 15] = oz * one;
      }
      this.warm = true;
    }
    this.soften(raw, out);
  }
  private warm = false;
  /** Places inside a wall take after the nearest ones that aren't, and everybody a little after their neighbors. */
  private soften(from: Float32Array, to: Float32Array) {
    const { nx, ny, nz } = this.l, good = this.good, n = this.n; let has = Uint8Array.from(good), src = from.slice(); const id = (i: number, j: number, k: number) => (j * nz + k) * nx + i;
    for (let pass = 0; pass < 6; pass++) { let left = 0; const next = has.slice(); for (let j = 0, q = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++, q++) { if (has[q]) continue; let w = 0; const o = q * KEPT; for (let c = 0; c < KEPT; c++) src[o + c] = 0; for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (let a = -1; a < 2; a++) { const I = i + a, J = j + b, K = k + c; if (I < 0 || J < 0 || K < 0 || I >= nx || J >= ny || K >= nz) continue; const p = id(I, J, K); if (!has[p]) continue; const m = 1 / (a * a + b * b * 1.6 + c * c); w += m; for (let e = 0; e < KEPT; e++) src[o + e] += src[p * KEPT + e] * m; } if (w) { for (let e = 0; e < KEPT; e++) src[o + e] /= w; next[q] = 1; } else left++; } has = next; if (!left) break; }
    for (let j = 0, q = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++, q++) {
      const o = q * KEPT; let w = 2; for (let e = 0; e < KEPT; e++) to[o + e] = src[o + e] * 2; if (good[q]) { const side = (p: number, m: number) => { if (!good[p]) return; w += m; for (let e = 0; e < KEPT; e++) to[o + e] += src[p * KEPT + e] * m; }; if (i) side(q - 1, .5); if (i < nx - 1) side(q + 1, .5); if (k) side(q - nx, .5); if (k < nz - 1) side(q + nx, .5); if (j) side(q - nx * nz, .3); if (j < ny - 1) side(q + nx * nz, .3); } for (let e = 0; e < KEPT; e++) to[o + e] /= w;
    } void n;
  }
  /** For tests: what a white page would show here, facing that way. */
  look(i: number, d: readonly [number, number, number]): [number, number, number] { const o = i * KEPT, v = (k: number) => { const a = this.out[o + k], x = this.out[o + k + 1], y = this.out[o + k + 2], z = this.out[o + k + 3]; return Math.max(0, a + 2 * (x * d[0] + y * d[1] + z * d[2])); }; return [v(0), v(4), v(8)]; }
  get stats() { return { places: this.n, good: this.good.reduce((a, b) => a + b, 0), lumps: this.grid.count, seen: this.S }; }
}
