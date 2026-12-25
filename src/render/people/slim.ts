// For people on the far pavement: the same carving, with everything the eye
// cannot find at thirty metres rubbed away. And for the rare one close by who
// has gone out in everything they own: a little less of it, but never of them. Edges are folded shut, cheapest
// first. Corners only ever move onto other corners, so paint and joints stay
// true and nothing new has to be invented.
import type { Clay } from './clay.ts';

/** How many millimetres of dent a complete change of colour, or of joint, is worth. */
const PAINT = 46, JOINT = 16, HARD = 0.2;

/** Down to so many faces. Corners for which `keep` says yes stay where they are. */
export function slim(k: Clay, most: number, keep?: (i: number) => boolean): void {
  const { p, c, bi, bw, idx } = k, n = k.n; let T = k.ni / 3; if (T <= most) return; const SPAN = T * 3 > 16382 ? 32768 : 8192;
  // ---- corners that share a place are one point
  const at = new Int32Array(n), seen = new Map<number, number>(); let m = 0; const first: number[] = [];
  for (let i = 0; i < n; i++) { const h = (Math.round(p[i * 3] * 20) + 40000) * 6.4e10 + (Math.round(p[i * 3 + 1] * 20) + 40000) * 2.5e5 + Math.round(p[i * 3 + 2] * 20) + 40000; const j = seen.get(h); if (j === undefined) { seen.set(h, m); first.push(i); at[i] = m++; } else at[i] = j; }
  const P = new Float64Array(m * 3), Q = new Float64Array(m * 10), A = new Float64Array(m), used = new Int32Array(m), head = new Int32Array(m + 1), list = new Int32Array(T * 3), mark = new Int32Array(m).fill(-1), from = new Int32Array(T * 3), to = new Int32Array(T * 3), keys = new Float64Array(T * 3), nbs = new Int32Array(64), N = [0, 0, 0, 0]; if (T * 3 > (SPAN - 1) * 2) return;
  const still = new Uint8Array(m); if (keep) {
    for (let i = 0; i < n; i++) if (keep(i)) still[at[i]] = 1;
    // Nor does anything small and separate: half a button is worse than none.
    const up = new Int32Array(m).map((_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let t = 0; t < T; t++) { const a = root(at[idx[t * 3]]); up[root(at[idx[t * 3 + 1]])] = a; up[root(at[idx[t * 3 + 2]])] = a; }
    const lo = new Float64Array(m * 3).fill(1e9), hi = new Float64Array(m * 3).fill(-1e9); for (let i = 0; i < m; i++) { const r = root(i) * 3; for (let e = 0; e < 3; e++) { const v = p[first[i] * 3 + e]; if (v < lo[r + e]) lo[r + e] = v; if (v > hi[r + e]) hi[r + e] = v; } }
    for (let i = 0; i < m; i++) { const r = root(i) * 3; if (Math.hypot(hi[r] - lo[r], hi[r + 1] - lo[r + 1], hi[r + 2] - lo[r + 2]) < 110) still[i] = 1; }
  }
  for (let i = 0; i < m; i++) for (let e = 0; e < 3; e++) P[i * 3 + e] = p[first[i] * 3 + e];
  /** Plane of three points: normal, and twice the area. */
  const plane = (a: number, b: number, d: number) => { const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[d * 3] - ax, vy = P[d * 3 + 1] - ay, vz = P[d * 3 + 2] - az, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z); N[3] = l; const f = l || 1; N[0] = x / f; N[1] = y / f; N[2] = z / f; };
  const add = (i: number, x: number, y: number, z: number, d: number, w: number) => { const q = i * 10; Q[q] += w * x * x; Q[q + 1] += w * x * y; Q[q + 2] += w * x * z; Q[q + 3] += w * x * d; Q[q + 4] += w * y * y; Q[q + 5] += w * y * z; Q[q + 6] += w * y * d; Q[q + 7] += w * z * z; Q[q + 8] += w * z * d; Q[q + 9] += w * d * d; };
  const sum = (i: number, x: number, y: number, z: number) => { const q = i * 10; return Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9]; };
  // Every face leaves its plane at its three corners; every open edge leaves a wall, so that hems hold.
  const open = new Map<number, number>(); let w = 0;
  for (let t = 0; t < T; t++) { const a = at[idx[t * 3]], b = at[idx[t * 3 + 1]], d = at[idx[t * 3 + 2]]; if (a === b || b === d || a === d) continue; idx[w * 3] = idx[t * 3]; idx[w * 3 + 1] = idx[t * 3 + 1]; idx[w * 3 + 2] = idx[t * 3 + 2]; w++; plane(a, b, d); const [x, y, z, l] = N, e = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]); for (const i of [a, b, d]) { add(i, x, y, z, e, l / 6); A[i] += l / 6; } for (const [i, j] of [[a, b], [b, d], [d, a]]) { const key = i < j ? i * m + j : j * m + i; open.set(key, (open.get(key) ?? 0) + 1); } } T = w;
  for (let t = 0; t < T; t++) { const v = [at[idx[t * 3]], at[idx[t * 3 + 1]], at[idx[t * 3 + 2]]]; for (let s = 0; s < 3; s++) { const i = v[s], j = v[(s + 1) % 3]; if (open.get(i < j ? i * m + j : j * m + i) !== 1) continue; plane(v[0], v[1], v[2]); const ex = P[j * 3] - P[i * 3], ey = P[j * 3 + 1] - P[i * 3 + 1], ez = P[j * 3 + 2] - P[i * 3 + 2], l = Math.hypot(ex, ey, ez) || 1; let x = (ey * N[2] - ez * N[1]) / l, y = (ez * N[0] - ex * N[2]) / l, z = (ex * N[1] - ey * N[0]) / l; const f = Math.hypot(x, y, z) || 1; x /= f; y /= f; z /= f; const e = -(x * P[i * 3] + y * P[i * 3 + 1] + z * P[i * 3 + 2]); add(i, x, y, z, e, l * l * 0.3); add(j, x, y, z, e, l * l * 0.3); } }
  const unlike = (a: number, b: number) => { const i = first[a], j = first[b]; let e = 0, s = 0; for (let x = 0; x < 3; x++) { const d = c[i * 3 + x] - c[j * 3 + x]; e += d * d; } for (let x = 0; x < 4; x++) { const u = bw[i * 4 + x]; if (u <= 0) continue; let v = 0; for (let y = 0; y < 4; y++) if (bw[j * 4 + y] > 0 && bi[j * 4 + y] === bi[i * 4 + x]) v = bw[j * 4 + y]; s += Math.max(0, u - v); } return e * PAINT * PAINT + s * s * JOINT * JOINT; };

  for (let pass = 0; pass < 40 && T > most; pass++) {
    head.fill(0); for (let t = 0; t < T * 3; t++) head[at[idx[t]] + 1]++; for (let i = 0; i < m; i++) head[i + 1] += head[i]; const put = head.slice(0, m); for (let t = 0; t < T * 3; t++) list[put[at[idx[t]]]++] = (t / 3) | 0;
    // An edge is met twice, once from each side; look at it once.
    let E = 0; for (let t = 0; t < T; t++) for (let s = 0; s < 3; s++) { const a = at[idx[t * 3 + s]], b = at[idx[t * 3 + (s + 1) % 3]]; if (a > b || still[a] || still[b]) continue; const u = unlike(a, b), ab = sum(a, P[b * 3], P[b * 3 + 1], P[b * 3 + 2]) + u * A[a], ba = sum(b, P[a * 3], P[a * 3 + 1], P[a * 3 + 2]) + u * A[b]; from[E] = ab <= ba ? a : b; to[E] = ab <= ba ? b : a; keys[E] = Math.floor(Math.max(0, Math.min(1e9, Math.min(ab, ba))) * 64) * SPAN + E; E++; }
    const order = keys.subarray(0, E).sort(), quota = Math.max(12, Math.ceil((T - most) * 0.42)); let done = 0, gone = 0; const step = pass + 1;
    for (let i = 0; i < E; i++) {
      if (gone >= T - most || done >= quota) break; const o = order[i] % SPAN, a = from[o], b = to[o]; if (used[a] === step || used[b] === step) continue;
      // Not if it would pinch the surface shut, or fold a face over.
      let shared = 0, ok = true; const tag = a * 41 + step; for (let i = head[b]; i < head[b + 1]; i++) for (let s = 0; s < 3; s++) mark[at[idx[list[i] * 3 + s]]] = tag; let nb = 0;
      for (let i = head[a]; i < head[a + 1] && ok; i++) { const t = list[i] * 3, x = at[idx[t]], y = at[idx[t + 1]], z = at[idx[t + 2]]; for (let s = 0; s < 3; s++) { const v = s === 0 ? x : s === 1 ? y : z; if (v === a || v === b) continue; let had = false; for (let e = 0; e < nb; e++) if (nbs[e] === v) { had = true; break; } if (!had && nb < 64) { nbs[nb++] = v; if (mark[v] === tag) shared++; } } if (x === b || y === b || z === b) continue; plane(x, y, z); const nx = N[0], ny = N[1], nz = N[2]; if (N[3] < 1e-9) continue; plane(x === a ? b : x, y === a ? b : y, z === a ? b : z); if (N[3] < 1e-6 || nx * N[0] + ny * N[1] + nz * N[2] < HARD) ok = false; }
      if (!ok || shared > 2) continue;
      // Each corner of a goes to the corner of b that is painted most like it.
      for (let i = head[a]; i < head[a + 1]; i++) { const t = list[i] * 3; for (let s = 0; s < 3; s++) { const v = idx[t + s]; if (at[v] !== a) continue; let best = first[b], low = 1e9; for (let j = head[b]; j < head[b + 1]; j++) for (let r = 0; r < 3; r++) { const y = idx[list[j] * 3 + r]; if (at[y] !== b) continue; let d = k.mat[y] === k.mat[v] ? 0 : 0.3; for (let e = 0; e < 3; e++) d += Math.abs(c[y * 3 + e] - c[v * 3 + e]); if (d < low) { low = d; best = y; } } idx[t + s] = best; } }
      for (let e = 0; e < 10; e++) Q[b * 10 + e] += Q[a * 10 + e]; A[b] += A[a]; used[a] = used[b] = step; for (let e = 0; e < nb; e++) used[nbs[e]] = step; done++; gone += shared;
    }
    if (!done) break; let live = 0; for (let t = 0; t < T; t++) { const x = at[idx[t * 3]], y = at[idx[t * 3 + 1]], z = at[idx[t * 3 + 2]]; if (x === y || y === z || x === z) continue; idx[live * 3] = idx[t * 3]; idx[live * 3 + 1] = idx[t * 3 + 1]; idx[live * 3 + 2] = idx[t * 3 + 2]; live++; } T = live;
  }
  k.ni = T * 3; k.pack();
}
