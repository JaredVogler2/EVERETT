// Light that has already touched something. A lattice of places in a room, and
// for each of them which lumps of the room it can see. That part is worked out
// once. After it, a change of sun or lamps is only a matter of adding up.
import { FACE, Grid } from './grid.ts';

/** How much of its color a wall hands on. A camera sets its white by the room it is in, so some of it is lost. */
const KEEN = .60;
/** Numbers kept for every place: for red, green, blue and open sky, how much there is on average and which way it leans. */
export const KEPT = 16;
/** Nobody gets there from here. */
const AWAY = 1e6;
/** How many bright things somebody in a room goes and looks at on purpose. */
const LOOKS = 16;
/** And how many places in the walls where others have seen daylight. */
const PANES = 14;
/** One, in the numbers that say how much of the sky is behind a ray. */
const ONE = 8192;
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
  readonly n: number; readonly out: Float32Array; private hits: Int32Array; /** How much of each ray gets away, in fifths. */ private away: Uint8Array; /** And how much of the sky it stands for, once everybody has looked at the windows. */ private open = new Uint16Array(0); private dirs: Float32Array; private R: number; private pos: Float32Array; private good: Uint8Array;
  private far: Int32Array = new Int32Array(0); private S = 0; private sp = new Float32Array(0); private near = new Int32Array(0); /** Which lump and face each of them is, and how much of it is there. */ private lump = new Int32Array(0); private thick = new Float32Array(0); /** How often it was seen. */ private met = new Float32Array(0); private alb = new Float32Array(0); private face = new Uint8Array(0); private page = new Float32Array(0); private lampOn = new Float32Array(0); private spill: Float32Array; private raw: Float32Array; ready = false; private lamps: readonly Bulb[] = [];
  readonly grid: Grid; readonly l: Lattice; private beyond: Grid | null;
  constructor(grid: Grid, l: Lattice, count: number, beyond: Grid | null = null) {
    this.grid = grid; this.l = l; this.beyond = beyond; this.n = l.nx * l.ny * l.nz; this.R = count; this.dirs = rays(count); this.hits = new Int32Array(this.n * count); this.away = new Uint8Array(this.n * count); this.pos = new Float32Array(this.n * 3); this.good = new Uint8Array(this.n); this.out = new Float32Array(this.n * KEPT); this.raw = new Float32Array(this.n * KEPT); this.spill = new Float32Array(this.n * 12);
  }
  /** Look round from everywhere. Gives way now and then so something else can be done. */
  *trace(): Generator<number, void, void> {
    const { grid, l, dirs, R, hits, pos, good } = this, p = new Float32Array(3), seen = new Int32Array(grid.count * 6), list: number[] = [];
    for (let j = 0, i = 0; j < l.ny; j++) { for (let k = 0; k < l.nz; k++) for (let h = 0; h < l.nx; h++, i++) {
      l.at(h, j, k, p); const lost = !!l.inside && !l.inside(p[0], p[1], p[2]) || (l.closed ? !grid.clear(p) : grid.index(p[0], p[1], p[2]) < 0 || grid.solid[grid.index(p[0], p[1], p[2])] > 200); pos.set(p, i * 3); if (lost) { good[i] = 0; continue; }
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
    const S = this.S = list.length, at = grid.at, s = grid.size; this.far = new Int32Array(S); this.lump = Int32Array.from(list); this.thick = new Float32Array(S); this.sp = new Float32Array(S * 3); this.alb = new Float32Array(S * 3); this.face = new Uint8Array(S); this.page = new Float32Array(S * 3); this.lampOn = new Float32Array(S * 3); const back = new Int32Array(grid.count + 1); for (let v = 0; v < grid.slot.length; v++) if (grid.slot[v]) back[grid.slot[v]] = v;
    for (let q = 0; q < S; q++) { const c = list[q], f = c % 6, w = (c - f) / 6, v = back[w + 1], x = v % grid.nx, z = Math.floor(v / grid.nx) % grid.nz, y = Math.floor(v / (grid.nx * grid.nz)); this.face[q] = f; this.thick[q] = grid.solid[v] / 255; this.sp[q * 3] = at.x0 + (x + .5 + FACE[f][0] * .56) * s; this.sp[q * 3 + 1] = at.y0 + (y + .5 + FACE[f][1] * .56) * s; this.sp[q * 3 + 2] = at.z0 + (z + .5 + FACE[f][2] * .56) * s; const side = (f & 1 ? 3 : 0) + w * 6, g0 = grid.color, m = g0[side] * .3 + g0[side + 1] * .6 + g0[side + 2] * .1; for (let k = 0; k < 3; k++) this.alb[q * 3 + k] = .03 + .94 * (m + (g0[side + k] - m) * KEEN); }
    for (let i = 0; i < hits.length; i++) hits[i] = hits[i] < 0 || !good[(i / R) | 0] ? -1 : seen[hits[i]] - 1;
    this.met = new Float32Array(S).fill(.02); for (const q of hits) if (q >= 0) this.met[q]++;
    yield .94; if (l.closed) this.panes(); this.neighbors(); this.beside(seen, back, list); if (l.closed) this.partitions(); this.ready = true;
  }
  /**
   * Where the day gets in. A small window lies between the rays from one place and is met by two from the next, so a third
   * of the light was lost and the rest was patchy. Now whoever has seen the sky through some part of the walls tells the
   * others, and everybody looks there too. What was found is put down to the nearest of the usual rays.
   */
  private panes() {
    const { n, R, pos, good, away, dirs, grid } = this, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], open = this.open = new Uint16Array(n * R), rim = Math.max(.22, grid.size * 1.4); for (let i = 0; i < n; i++) if (good[i]) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], pos[i * 3 + c]); hi[c] = Math.max(hi[c], pos[i * 3 + c]); }
    const many = [0, 0, 0], step = [0, 0, 0]; for (let c = 0; c < 3; c++) { lo[c] -= rim; hi[c] += rim; many[c] = Math.max(1, Math.round((hi[c] - lo[c]) / rim)); step[c] = (hi[c] - lo[c]) / many[c]; } if (!(hi[0] > lo[0])) return;
    // The way out: which side of a box round the room it goes through, whereabouts, how far off that is and how squarely.
    let far = 0, cos = 0; const out = (x: number, y: number, z: number, dx: number, dy: number, dz: number): number => {
      const tx = dx ? ((dx > 0 ? hi[0] : lo[0]) - x) / dx : 1e9, ty = dy ? ((dy > 0 ? hi[1] : lo[1]) - y) / dy : 1e9, tz = dz ? ((dz > 0 ? hi[2] : lo[2]) - z) / dz : 1e9, a = tx < ty && tx < tz ? 0 : ty < tz ? 1 : 2; far = a === 0 ? tx : a === 1 ? ty : tz; const X = x + dx * far, Y = y + dy * far, Z = z + dz * far, d = a === 0 ? dx : a === 1 ? dy : dz; cos = Math.abs(d);
      const u = a === 0 ? (Y - lo[1]) / step[1] : (X - lo[0]) / step[0], v = a === 2 ? (Y - lo[1]) / step[1] : (Z - lo[2]) / step[2], U = many[a === 0 ? 1 : 0], V = many[a === 2 ? 1 : 2]; return ((a * 2 + (d > 0 ? 1 : 0)) << 24) + (Math.max(0, Math.min(U - 1, Math.floor(u))) << 12) + Math.max(0, Math.min(V - 1, Math.floor(v)));
    };
    const seen = new Set<number>(); for (let i = 0; i < n; i++) if (good[i]) for (let r = 0, h = i * R; r < R; r++, h++) if (away[h]) seen.add(out(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], dirs[r * 3], dirs[r * 3 + 1], dirs[r * 3 + 2]));
    const list = [...seen].sort((a, b) => a - b), size = [step[1] * step[2], step[0] * step[2], step[0] * step[1]], N = list.length; if (!N) return;
    // Which of the usual rays is nearest to any way one could look.
    const G = 24, table = new Uint8Array(G * G * 6), slot = (x: number, y: number, z: number): number => { const X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z), a = X > Y && X > Z ? 0 : Y > Z ? 1 : 2, m = a === 0 ? X : a === 1 ? Y : Z, u = (a === 0 ? y : x) / m, v = (a === 2 ? y : z) / m, s = (a === 0 ? x : a === 1 ? y : z) > 0 ? 1 : 0; return ((a * 2 + s) * G + Math.min(G - 1, Math.floor((u + 1) * G / 2))) * G + Math.min(G - 1, Math.floor((v + 1) * G / 2)); };
    for (let a = 0; a < 3; a++) for (let s = 0; s < 2; s++) for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const u = (i + .5) / G * 2 - 1, v = (j + .5) / G * 2 - 1, w = s ? 1 : -1, x = a === 0 ? w : u, y = a === 1 ? w : a === 0 ? u : v, z = a === 2 ? w : v; let best = 0, top = -9; for (let r = 0; r < R; r++) { const c = dirs[r * 3] * x + dirs[r * 3 + 1] * y + dirs[r * 3 + 2] * z; if (c > top) { top = c; best = r; } } table[slot(x, y, z)] = best; }
    const sum = new Float32Array(R), share = (a: number): number => R / (4 * Math.PI * PANES / (N * size[a]) * far * far / Math.max(cos, .02) + R);
    for (let i = 0; i < n; i++) {
      if (!good[i]) continue; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], h = i * R; sum.fill(0); for (let r = 0; r < R; r++) if (away[h + r]) { const k = out(x, y, z, dirs[r * 3], dirs[r * 3 + 1], dirs[r * 3 + 2]); sum[r] += away[h + r] * .2 * share(k >> 25); }
      for (let m = 0; m < PANES; m++) {
        const lot = Math.imul(i + 1, 2654435761) ^ Math.imul(m + 1, 1597334677), k = list[Math.floor((m + (lot >>> 0) / 4294967296) / PANES * N)], a = k >> 25, s = k >> 24 & 1, u = (k >> 12 & 4095) + (Math.imul(lot, 0x9E3779B1) >>> 0) / 4294967296, v = (k & 4095) + (Math.imul(lot ^ lot >>> 15, 0x85EBCA6B) >>> 0) / 4294967296, side = s ? hi[a] : lo[a];
        const X = a === 0 ? side : lo[0] + u * step[0], Y = a === 1 ? side : lo[1] + (a === 0 ? u : v) * step[1], Z = a === 2 ? side : lo[2] + v * step[2], d = Math.hypot(X - x, Y - y, Z - z) || 1, dx = (X - x) / d, dy = (Y - y) / d, dz = (Z - z) / d; if (grid.cast(x, y, z, dx, dy, dz, lot) >= 0) continue; far = d; cos = Math.abs(a === 0 ? dx : a === 1 ? dy : dz); sum[table[slot(dx, dy, dz)]] += share(a);
      }
      for (let r = 0; r < R; r++) open[h + r] = Math.min(65535, Math.round(sum[r] * ONE));
    }
  }
  /** How many places it is from the middle of the room to each of them, going round whatever is in the way; and behind which of its neighbors' backs it is: 1 and 2 for a wall to the east and west, 4 and 8 above and below, 16 and 32 to the south and north. */
  private steps = new Int32Array(0); private walls = new Uint8Array(0); private lent = new Int32Array(0);
  /** A thin wall is nothing to a lattice: whatever is near one gets some of the light from the other side. So nobody is smoothed with somebody behind a wall. And in a hall, where the places are far apart, those just behind a wall take after the side that you come to first from the middle of the room. A cupboard has a room of its own, if it matters. */
  private partitions() {
    const { nx, ny, nz } = this.l, { n, pos, good } = this, walls = this.walls = new Uint8Array(n), a = new Float32Array(3), b = new Float32Array(3), apart = (i: number, j: number, k: number): number => { this.l.at(0, 0, 0, a); this.l.at(i, j, k, b); return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); };
    const shut = (p: number, q: number): boolean => { const x = pos[p * 3], y = pos[p * 3 + 1], z = pos[p * 3 + 2], dx = pos[q * 3] - x, dy = pos[q * 3 + 1] - y, dz = pos[q * 3 + 2] - z, d = Math.hypot(dx, dy, dz), hit = this.grid.cast(x, y, z, dx / d, dy / d, dz / d); return hit >= 0 && this.before(hit, x, y, z, d); };
    for (let j = 0, p = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++, p++) { if (!good[p]) continue; for (const [ok, q, here, there] of [[i < nx - 1, p + 1, 1, 2], [j < ny - 1, p + nx * nz, 4, 8], [k < nz - 1, p + nx, 16, 32]] as const) if (ok && good[q] && shut(p, q)) { walls[p] |= here; walls[q] |= there; } }
    const round = (p: number): [number, number][] => { const i = p % nx, k = Math.floor(p / nx) % nz, j = Math.floor(p / (nx * nz)), out: [number, number][] = []; if (i < nx - 1) out.push([p + 1, 1]); if (i) out.push([p - 1, 2]); if (j < ny - 1) out.push([p + nx * nz, 4]); if (j) out.push([p - nx * nz, 8]); if (k < nz - 1) out.push([p + nx, 16]); if (k) out.push([p - nx, 32]); return out; };
    const flood = (from: number, steps: Int32Array): number[] => { const all = [from]; steps[from] = 0; for (let h = 0; h < all.length; h++) for (const [q, bit] of round(all[h])) if (good[q] && steps[q] >= AWAY && !(walls[all[h]] & bit)) { steps[q] = steps[all[h]] + 1; all.push(q); } return all; };
    // The room is the largest piece of it that hangs together. An aircraft in the middle of a hangar is not.
    let room: number[] = []; const been = new Int32Array(n).fill(AWAY); for (let p = 0; p < n; p++) if (good[p] && been[p] >= AWAY) { const all = flood(p, been); if (all.length > room.length) room = all; }
    const steps = this.steps = new Int32Array(n).fill(AWAY), off = (p: number) => (p % nx - nx / 2 + .5) ** 2 + (Math.floor(p / nx) % nz - nz / 2 + .5) ** 2 + (Math.floor(p / (nx * nz)) - ny / 3) ** 2; if (room.length) flood(room.reduce((m, p) => off(p) < off(m) ? p : m), steps);
    // The shader looks a third of a meter in front of a wall. Only where the places stand farther apart than that does it ever see one behind it.
    const far = (apart(1, 0, 0) > .42 ? 3 : 0) | (apart(0, 1, 0) > .42 ? 12 : 0) | (apart(0, 0, 1) > .42 ? 48 : 0), lent: number[] = []; if (far) for (let q = 0; q < n; q++) { if (!good[q] || !(walls[q] & far)) continue; let best = -1, least = steps[q] - 4; for (const [p, bit] of round(q)) if (walls[q] & far & bit && steps[p] < least) { least = steps[p]; best = p; } if (best >= 0) lent.push(q, best); }
    this.lent = Int32Array.from(lent);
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
  /**
   * What the sun or a lamp falls on shines for everybody who can see it. A patch of sun the size of a newspaper is met by
   * one ray from here and by none from right next to it, and that made blotches on the walls. So from every place somebody
   * also goes and looks at a few of the brightest things in the room. Whatever could have been found both ways counts for
   * less each time, by how likely the other way was, so that all of it together comes out right.
   */
  private beams(E: Float32Array): Float32Array {
    const { S, n, R, sp, pos, good, hits, away, dirs, face, grid, lump, thick, met } = this, out = new Float32Array(n * 12), sum = new Float64Array(S + 1), A = grid.size ** 2; for (let q = 0; q < S; q++) sum[q + 1] = sum[q] + (E[q * 3] * .3 + E[q * 3 + 1] * .6 + E[q * 3 + 2] * .1) * met[q]; // the sun on the road outside is bright too, and nobody in here sees it
    const all = sum[S]; if (!(all > 0)) return out; const looks = this.l.closed ? LOOKS : 0, per = 4 * Math.PI * looks / all;
    const add = (i: number, q: number, x: number, y: number, z: number, w: number) => { for (let k = 0, o = i * 12; k < 3; k++, o += 4) { const e = E[q * 3 + k] * w; out[o] += e; out[o + 1] += e * x; out[o + 2] += e * y; out[o + 3] += e * z; } };
    for (let i = 0; i < n; i++) {
      if (!good[i]) continue; const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2];
      for (let r = 0, h = i * R; r < R; r++, h++) {
        const q = hits[h]; if (q < 0 || away[h] === 5) continue; const p = sum[q + 1] - sum[q]; if (p <= 0) continue; const x = dirs[r * 3], y = dirs[r * 3 + 1], z = dirs[r * 3 + 2]; let w = 1 / R;
        if (looks) { const f = FACE[face[q]], wide = this.wide(sp[q * 3] - px, sp[q * 3 + 1] - py, sp[q * 3 + 2] - pz, Math.abs(x * f[0] + y * f[1] + z * f[2]), A * thick[q]); w = wide / (R * wide + per * p); } add(i, q, x, y, z, w * (1 - away[h] * .2));
      }
      for (let m = 0; m < looks; m++) {
        const lot = Math.imul(i + 1, 2654435761) ^ Math.imul(m + 1, 1597334677), u = (m + (lot >>> 0) / 4294967296) / looks * all; let a = 0, b = S; while (b - a > 1) { const c = a + b >> 1; if (sum[c] <= u) a = c; else b = c; } const p = sum[a + 1] - sum[a]; if (p <= 0) continue;
        const f = FACE[face[a]], dx = sp[a * 3] - px, dy = sp[a * 3 + 1] - py, dz = sp[a * 3 + 2] - pz, d = Math.hypot(dx, dy, dz) + 1e-6, cos = -(dx * f[0] + dy * f[1] + dz * f[2]) / d; if (cos <= .02) continue;
        const hit = grid.cast(px, py, pz, dx / d, dy / d, dz / d, lot); if (hit >= 0 && hit !== lump[a] && this.before(hit, px, py, pz, d - grid.size * .25)) continue; const wide = this.wide(dx, dy, dz, cos, A * thick[a]); add(i, a, dx / d, dy / d, dz / d, wide / (R * wide + per * p));
      }
    }
    return out;
  }
  /** How large something looks from here. */
  private wide(dx: number, dy: number, dz: number, cos: number, area: number): number { return Math.min(5, area * cos / Math.max(area * .2, dx * dx + dy * dy + dz * dz)); }
  /** Add it all up for this sun and this much lamp. `times` is how often light is let go round again. */
  light(w: Weather, lamp: number, times: number) {
    const { S, sp, face, alb, page, near, raw, hits, away, side, R, n, dirs, good, grid, lampOn, spill, out, open } = this, known = open.length > 0, [sx, sy, sz] = w.sun, bright = w.light[0] + w.light[1] + w.light[2] > 1e-4, sunny = new Float32Array(S);
    if (bright) for (let q = 0; q < S; q++) { const f = FACE[face[q]], cos = f[0] * sx + f[1] * sy + f[2] * sz; if (cos <= .01) continue; const x = sp[q * 3], y = sp[q * 3 + 1], z = sp[q * 3 + 2]; if (grid.cast(x, y, z, sx, sy, sz, q) < 0 && !(this.beyond && this.beyond.cast(x, y, z, sx, sy, sz, q) >= 0)) sunny[q] = cos; }
    const E = new Float32Array(S * 3); for (let q = 0; q < S; q++) for (let k = 0; k < 3; k++) E[q * 3 + k] = (sunny[q] * w.light[k] + lampOn[q * 3 + k] * lamp) * alb[q * 3 + k];
    const beam = this.beams(E), L = new Float32Array(S * 3); for (let turn = 0; turn <= times; turn++) {
      for (let q = 0; q < S; q++) {
        const i = near[q], f = FACE[face[q]]; for (let k = 0; k < 3; k++) { let v = 0; if (i >= 0 && (turn || this.warm)) { const o = i * KEPT + k * 4; v += Math.max(raw[o] * .1, raw[o] + 2 * (raw[o + 1] * f[0] + raw[o + 2] * f[1] + raw[o + 3] * f[2])); } page[q * 3 + k] = v * alb[q * 3 + k]; }
      }
      for (let q = 0; q < S; q++) { let a = page[q * 3] * 2, b = page[q * 3 + 1] * 2, c = page[q * 3 + 2] * 2, w = 2; for (let e = 0; e < 4; e++) { const p = side[q * 4 + e]; if (p < 0) continue; a += page[p * 3]; b += page[p * 3 + 1]; c += page[p * 3 + 2]; w++; } L[q * 3] = a / w; L[q * 3 + 1] = b / w; L[q * 3 + 2] = c / w; }
      const one = 1 / R; for (let i = 0; i < n; i++) {
        if (!good[i]) continue; let r0 = 0, rx = 0, ry = 0, rz = 0, g0 = 0, gx = 0, gy = 0, gz = 0, b0 = 0, bx = 0, by = 0, bz = 0, o0 = 0, ox = 0, oy = 0, oz = 0;
        for (let r = 0, h = i * R; r < R; r++, h++) {
          const q = hits[h], x = dirs[r * 3], y = dirs[r * 3 + 1], z = dirs[r * 3 + 2], gone = away[h] * .2, f = known ? open[h] / ONE : gone; let a = 0, b = 0, c = 0; if (gone < 1 && q >= 0) { const m = 1 - gone; a = L[q * 3] * m; b = L[q * 3 + 1] * m; c = L[q * 3 + 2] * m; } if (f > 0) { if (y > 0) { a += w.sky[r * 3] * f; b += w.sky[r * 3 + 1] * f; c += w.sky[r * 3 + 2] * f; o0 += f; ox += x * f; oy += y * f; oz += z * f; } else { a += w.ground[0] * f; b += w.ground[1] * f; c += w.ground[2] * f; } }
          r0 += a; rx += a * x; ry += a * y; rz += a * z; g0 += b; gx += b * x; gy += b * y; gz += b * z; b0 += c; bx += c * x; by += c * y; bz += c * z;
        }
        const o = i * KEPT, s = i * 12; raw[o] = r0 * one + spill[s] * lamp + beam[s]; raw[o + 1] = rx * one + spill[s + 1] * lamp + beam[s + 1]; raw[o + 2] = ry * one + spill[s + 2] * lamp + beam[s + 2]; raw[o + 3] = rz * one + spill[s + 3] * lamp + beam[s + 3]; raw[o + 4] = g0 * one + spill[s + 4] * lamp + beam[s + 4]; raw[o + 5] = gx * one + spill[s + 5] * lamp + beam[s + 5]; raw[o + 6] = gy * one + spill[s + 6] * lamp + beam[s + 6]; raw[o + 7] = gz * one + spill[s + 7] * lamp + beam[s + 7]; raw[o + 8] = b0 * one + spill[s + 8] * lamp + beam[s + 8]; raw[o + 9] = bx * one + spill[s + 9] * lamp + beam[s + 9]; raw[o + 10] = by * one + spill[s + 10] * lamp + beam[s + 10]; raw[o + 11] = bz * one + spill[s + 11] * lamp + beam[s + 11]; raw[o + 12] = o0 * one; raw[o + 13] = ox * one; raw[o + 14] = oy * one; raw[o + 15] = oz * one;
      }
      this.warm = true;
    }
    this.soften(raw, out);
  }
  private warm = false;
  /** How much of a plain white sky there is in here, taking one place with another: 1 out in a field, .06 behind the wheel of a bus, .004 in a kitchen with small windows. */
  day(): number { const { n, good, raw } = this; this.light({ sun: [0, 1, 0], light: [0, 0, 0], sky: new Float32Array(this.R * 3).fill(1), ground: [.35, .35, .35] }, 0, 2); this.warm = false; let sum = 0, w = 0; for (let i = 0, o = 0; i < n; i++, o += KEPT) if (good[i]) { sum += raw[o] * .2126 + raw[o + 4] * .7152 + raw[o + 8] * .0722; w++; } return w ? sum / w : 1; }
  /** Places inside a wall take after the nearest ones that aren't, and everybody a little after their neighbors. */
  private soften(from: Float32Array, to: Float32Array) {
    const { nx, ny, nz } = this.l, { good, n, walls, lent } = this, known = walls.length === n, steps = known ? this.steps.slice() : null; let has = Uint8Array.from(good), src = from.slice(); const id = (i: number, j: number, k: number) => (j * nz + k) * nx + i;
    for (let pass = 0; pass < 6; pass++) { let left = 0; const next = has.slice(); for (let j = 0, q = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++, q++) { if (has[q]) continue; let w = 0, least = AWAY; const o = q * KEPT; for (let c = 0; c < KEPT; c++) src[o + c] = 0; for (let turn = steps ? 0 : 1; turn < 2; turn++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (let a = -1; a < 2; a++) { const I = i + a, J = j + b, K = k + c; if (I < 0 || J < 0 || K < 0 || I >= nx || J >= ny || K >= nz) continue; const p = id(I, J, K); if (!has[p]) continue; if (!turn) { least = Math.min(least, steps![p]); continue; } if (steps && steps[p] > least + 4) continue; const m = 1 / (a * a + b * b * 1.6 + c * c); w += m; for (let e = 0; e < KEPT; e++) src[o + e] += src[p * KEPT + e] * m; } if (w) { for (let e = 0; e < KEPT; e++) src[o + e] /= w; next[q] = 1; if (steps) steps[q] = least; } else left++; } has = next; if (!left) break; }
    // In a small room the places are a hand's breadth or two apart, and light does not change that fast between one and the next. In a hall it does.
    const a = new Float32Array(3), b = new Float32Array(3); this.l.at(0, 0, 0, a); this.l.at(1, 0, 0, b); const apart = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), rounds = this.l.closed ? apart < .3 ? 3 : apart < .45 ? 2 : 1 : 1;
    for (let round = 0; round < rounds; round++) { if (round) src = to.slice(); for (let j = 0, q = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++, q++) {
      const o = q * KEPT; let w = 2; for (let e = 0; e < KEPT; e++) to[o + e] = src[o + e] * 2; if (good[q]) { const shut = known ? walls[q] : 0, side = (p: number, m: number, bit: number) => { if (!good[p] || shut & bit) return; w += m; for (let e = 0; e < KEPT; e++) to[o + e] += src[p * KEPT + e] * m; }; if (i) side(q - 1, .5, 2); if (i < nx - 1) side(q + 1, .5, 1); if (k) side(q - nx, .5, 32); if (k < nz - 1) side(q + nx, .5, 16); if (j) side(q - nx * nz, .3, 8); if (j < ny - 1) side(q + nx * nz, .3, 4); } for (let e = 0; e < KEPT; e++) to[o + e] /= w;
    } }
    for (let i = 0; i < lent.length; i += 2) to.copyWithin(lent[i] * KEPT, lent[i + 1] * KEPT, (lent[i + 1] + 1) * KEPT);
  }
  /** For tests: what a white page would show here, facing that way. */
  look(i: number, d: readonly [number, number, number]): [number, number, number] { const o = i * KEPT, v = (k: number) => { const a = this.out[o + k], x = this.out[o + k + 1], y = this.out[o + k + 2], z = this.out[o + k + 3]; return Math.max(0, a + 2 * (x * d[0] + y * d[1] + z * d[2])); }; return [v(0), v(4), v(8)]; }
  get stats() { return { places: this.n, good: this.good.reduce((a, b) => a + b, 0), lumps: this.grid.count, seen: this.S }; }
}
