// Fewer triangles, the same person. Corners are only ever taken away, never
// moved, so what is left is still a list of the source's own points and every
// shape, weight and binding that belongs to them still fits. The cost of taking
// one away is how far the surface moves, summed over several bodies and faces,
// so an eyelid keeps what it needs to close.

/** Q as ten numbers: the squared distance to a bundle of planes. */
const plane = (q, o, a, b, c, d, w) => { q[o] += w * a * a; q[o + 1] += w * a * b; q[o + 2] += w * a * c; q[o + 3] += w * a * d; q[o + 4] += w * b * b; q[o + 5] += w * b * c; q[o + 6] += w * b * d; q[o + 7] += w * c * c; q[o + 8] += w * c * d; q[o + 9] += w * d * d; };
const cost = (q, o, x, y, z) => q[o] * x * x + 2 * q[o + 1] * x * y + 2 * q[o + 2] * x * z + 2 * q[o + 3] * x + q[o + 4] * y * y + 2 * q[o + 5] * y * z + 2 * q[o + 6] * y + q[o + 7] * z * z + 2 * q[o + 8] * z + q[o + 9];

/**
 * tri: corners [point...] by threes, tex: the texture corner of each, shapes: arrays of positions (all the same length),
 * care[i]: how much a point matters (1 is ordinary, 0 may go for nothing), keep: points that must stay, twin[i]: the mirror point or i,
 * uv: texture places, slip: how much a sliding texture costs. want: triangle counts, falling. careAt: other cares for later stages.
 * Gives the triangles that are left at each count: { tri, tex }.
 */
export function slim({ tri, tex, shapes, care, keep = new Set(), twin = null, uv = null, slip = 0, want, careAt = null, edge = 12, log = null }) {
  const nv = shapes[0].length / 3, nt = tri.length / 3, T = Int32Array.from(tri), X = Int32Array.from(tex), dead = new Uint8Array(nt), at = Array.from({ length: nv }, () => new Set()), S = shapes.length, Q = Array.from({ length: S }, () => new Float64Array(nv * 10)); let left = 0;
  for (let t = 0; t < nt; t++) { if (T[t * 3] === T[t * 3 + 1] || T[t * 3 + 1] === T[t * 3 + 2] || T[t * 3] === T[t * 3 + 2]) { dead[t] = 1; continue; } left++; for (let k = 0; k < 3; k++) at[T[t * 3 + k]].add(t); }
  const N = [0, 0, 0], normal = (p, a, b, c) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2]; N[0] = uy * vz - uz * vy; N[1] = uz * vx - ux * vz; N[2] = ux * vy - uy * vx; return Math.hypot(N[0], N[1], N[2]); };
  // Open edges hold their line: a wall stands on each of them.
  const rim = new Map(); for (let t = 0; t < nt; t++) { if (dead[t]) continue; for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3], key = a < b ? a * nv + b : b * nv + a; rim.set(key, (rim.get(key) ?? 0) + 1); } }
  const onRim = new Uint8Array(nv);
  for (let s = 0; s < S; s++) { const p = shapes[s], q = Q[s]; for (let t = 0; t < nt; t++) {
    if (dead[t]) continue; const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], l = normal(p, a, b, c); if (l < 1e-14) continue; const x = N[0] / l, y = N[1] / l, z = N[2] / l, d = -(x * p[a * 3] + y * p[a * 3 + 1] + z * p[a * 3 + 2]), w = l / 2 / S; for (const i of [a, b, c]) plane(q, i * 10, x, y, z, d, w);
    for (let k = 0; k < 3; k++) { const i = T[t * 3 + k], j = T[t * 3 + (k + 1) % 3], key = i < j ? i * nv + j : j * nv + i; if (rim.get(key) !== 1) continue; onRim[i] = onRim[j] = 1; let ex = p[j * 3] - p[i * 3], ey = p[j * 3 + 1] - p[i * 3 + 1], ez = p[j * 3 + 2] - p[i * 3 + 2]; const m = Math.hypot(ex, ey, ez) || 1; ex /= m; ey /= m; ez /= m; const wx = ey * z - ez * y, wy = ez * x - ex * z, wz = ex * y - ey * x, wd = -(wx * p[i * 3] + wy * p[i * 3 + 1] + wz * p[i * 3 + 2]); for (const v of [i, j]) plane(q, v * 10, wx, wy, wz, wd, m * m * edge / S); }
  } }
  const ring = u => { const o = new Set(); for (const t of at[u]) for (let k = 0; k < 3; k++) if (T[t * 3 + k] !== u) o.add(T[t * 3 + k]); return o; };
  let C = care; const nn = [0, 0, 0];
  /** What it would cost to pull u on to v, or Infinity if it cannot be done. */
  const weigh = (u, v) => {
    if (keep.has(u)) return Infinity; const pair = []; for (const t of at[u]) if (T[t * 3] === v || T[t * 3 + 1] === v || T[t * 3 + 2] === v) pair.push(t); if (!pair.length || pair.length > 2) return Infinity;
    if (onRim[u] && (!onRim[v] || pair.length !== 1)) return Infinity;
    // Every texture corner that u has must have somewhere to go at v.
    const go = new Map(); for (const t of pair) { let a = -1, b = -1; for (let k = 0; k < 3; k++) { if (T[t * 3 + k] === u) a = X[t * 3 + k]; if (T[t * 3 + k] === v) b = X[t * 3 + k]; } if (go.has(a) && go.get(a) !== b) return Infinity; go.set(a, b); }
    for (const t of at[u]) for (let k = 0; k < 3; k++) if (T[t * 3 + k] === u && !go.has(X[t * 3 + k])) return Infinity;
    // Neighbours in common must be exactly the two across the edge, or the skin would fold on to itself.
    const ru = ring(u); let both = 0; for (const w of ring(v)) if (ru.has(w)) both++; if (both !== pair.length) return Infinity;
    let e = 0; for (let s = 0; s < S; s++) { const p = shapes[s]; e += cost(Q[s], u * 10, p[v * 3], p[v * 3 + 1], p[v * 3 + 2]);
      for (const t of at[u]) { if (pair.includes(t)) continue; const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], l0 = normal(p, a, b, c); nn[0] = N[0]; nn[1] = N[1]; nn[2] = N[2]; const l1 = normal(p, a === u ? v : a, b === u ? v : b, c === u ? v : c); if (l1 < 1e-13) { if (l0 > 1e-13) return Infinity; continue; } if (l0 > 1e-13 && nn[0] * N[0] + nn[1] * N[1] + nn[2] * N[2] < 0.25 * l0 * l1) return Infinity; } }
    if (uv && slip) { let d = 0; for (const [a, b] of go) d = Math.max(d, Math.hypot(uv[a * 2] - uv[b * 2], uv[a * 2 + 1] - uv[b * 2 + 1])); const p = shapes[0], l = Math.hypot(p[u * 3] - p[v * 3], p[u * 3 + 1] - p[v * 3 + 1], p[u * 3 + 2] - p[v * 3 + 2]); e += slip * l * l * l * l * (1 + d * 0); }
    const p = shapes[0], len = Math.hypot(p[u * 3] - p[v * 3], p[u * 3 + 1] - p[v * 3 + 1], p[u * 3 + 2] - p[v * 3 + 2]); return (Math.max(0, e) + len * len * len * len * 2e-3) * C[u];
  };
  const best = new Float64Array(nv).fill(Infinity), to = new Int32Array(nv).fill(-1), stamp = new Int32Array(nv), heap = [];
  const push = (e, u) => { let i = heap.length; heap.push([e, u, stamp[u]]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let a = i * 2 + 1; if (a >= heap.length) break; if (a + 1 < heap.length && heap[a + 1][0] < heap[a][0]) a++; if (heap[i][0] <= heap[a][0]) break; [heap[i], heap[a]] = [heap[a], heap[i]]; i = a; } } return r; };
  const look = u => { stamp[u]++; best[u] = Infinity; to[u] = -1; if (!at[u].size) return; for (const v of ring(u)) { if (twin && twin[u] === u && twin[v] !== v) continue; if (twin && twin[u] === v) continue; const e = weigh(u, v); if (e < best[u]) { best[u] = e; to[u] = v; } } if (to[u] >= 0) push(best[u], u); };
  const pull = (u, v) => { const near = ring(u); for (const t of [...at[u]]) { let has = -1, mine = -1; for (let k = 0; k < 3; k++) { if (T[t * 3 + k] === v) has = X[t * 3 + k]; if (T[t * 3 + k] === u) mine = X[t * 3 + k]; } if (has >= 0) { pullMap.set(mine, has); } } for (const t of [...at[u]]) { let has = false; for (let k = 0; k < 3; k++) if (T[t * 3 + k] === v) has = true; if (has) { dead[t] = 1; left--; for (let k = 0; k < 3; k++) at[T[t * 3 + k]].delete(t); continue; } for (let k = 0; k < 3; k++) if (T[t * 3 + k] === u) { T[t * 3 + k] = v; X[t * 3 + k] = pullMap.get(X[t * 3 + k]); } at[v].add(t); at[u].delete(t); } pullMap.clear(); for (let s = 0; s < S; s++) for (let k = 0; k < 10; k++) Q[s][v * 10 + k] += Q[s][u * 10 + k]; near.add(v); near.delete(u); return near; };
  const pullMap = new Map(), out = [];
  for (let u = 0; u < nv; u++) if (at[u].size) look(u);
  want.forEach((goal, stage) => {
    if (careAt?.[stage]) { C = careAt[stage]; for (let u = 0; u < nv; u++) if (at[u].size) look(u); }
    while (left > goal && heap.length) {
      const [, u, st] = pop(); if (st !== stamp[u] || !at[u].size) continue; const v = to[u], again = new Set();
      if (twin && twin[u] !== u) { // both sides or neither
        const a = twin[u], b = twin[v]; if (!at[a].size || a === v || weigh(a, b) === Infinity) { stamp[u]++; continue; } for (const w of pull(u, v)) again.add(w); if (at[a].size && weigh(a, b) !== Infinity) { for (const w of pull(a, b)) again.add(w); } else if (log) log('uneven', u, a);
      } else for (const w of pull(u, v)) again.add(w);
      const more = new Set(again); for (const w of again) for (const x of ring(w)) more.add(x); for (const w of more) if (at[w].size) look(w);
    }
    const a = [], b = []; for (let t = 0; t < nt; t++) if (!dead[t]) { a.push(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]); b.push(X[t * 3], X[t * 3 + 1], X[t * 3 + 2]); } out.push({ tri: a, tex: b }); if (log) log('stage', stage, 'wanted', goal, 'left', left);
  });
  return out;
}
