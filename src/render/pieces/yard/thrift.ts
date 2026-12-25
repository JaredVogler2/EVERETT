// Triangles nobody will ever see: the undersides of things on benches, the
// backs of things on walls, the tops of girders. They cost as much to draw as
// the ones people look at, so they go before the light is worked out.
import type { Mesh } from '../../kit.ts';

/** Everywhere an eye can be, or every opening it could be looking in through. */
export interface Eyes { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; /** How far outside the box a thing may lie and still be judged by it. */ pad?: number }

const CELL = 0.5, NEAR = 0.004, SLIVER = 0.0007 ** 2, key = (a: number, b: number, c: number) => (a + 1024) * 4194304 + (b + 1024) * 2048 + c + 1024, cell = (v: number) => Math.floor(v / CELL);

/**
 * `eyes`: drop faces that turn their back on all of that box. `floor`: drop
 * faces that look down from at or below this height. `inside`: only what lies
 * wholly in the box may be dropped because of `eyes`. `away`: where people have
 * business. Small trim that turns its back on that goes; whole walls stay, for
 * anybody who wanders round behind.
 */
export function thrift(m: Mesh, opt: { eyes?: Eyes; floor?: number; inside?: boolean; away?: Eyes } = {}): Mesh {
  const P = m.position, I = m.index, n = I.length / 3, N = new Float32Array(n * 3), D = new Float32Array(n), size = new Float32Array(n), gone = new Uint8Array(n), grid = new Map<number, number[]>(), e = opt.eyes, w = opt.away, pad = e?.pad ?? 0.2;
  for (let t = 0; t < n; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-9 || Math.min(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2) < SLIVER) { gone[t] = 1; continue; } x /= l; y /= l; z /= l;
    N[t * 3] = x; N[t * 3 + 1] = y; N[t * 3 + 2] = z; D[t] = x * P[a] + y * P[a + 1] + z * P[a + 2]; size[t] = Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2));
    if (e && x * (x > 0 ? e.x1 : e.x0) + y * (y > 0 ? e.y1 : e.y0) + z * (z > 0 ? e.z1 : e.z0) <= D[t] && (!opt.inside || [a, b, c].every(i => P[i] > e.x0 - pad && P[i] < e.x1 + pad && P[i + 2] > e.z0 - pad && P[i + 2] < e.z1 + pad))) gone[t] = 1;
    else if (w && l < 0.24 && y < 0.02 && x * (x > 0 ? w.x1 : w.x0) + y * (y > 0 ? w.y1 : w.y0) + z * (z > 0 ? w.z1 : w.z0) <= D[t]) gone[t] = 1;
    else if (opt.floor !== undefined && y < -0.98 && Math.max(P[a + 1], P[b + 1], P[c + 1]) < opt.floor + 0.004) gone[t] = 1;
    const lo = [0, 1, 2].map(k => cell(Math.min(P[a + k], P[b + k], P[c + k]) - NEAR)), hi = [0, 1, 2].map(k => cell(Math.max(P[a + k], P[b + k], P[c + k]) + NEAR));
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const q = key(i, j, k), g = grid.get(q); if (g) g.push(t); else grid.set(q, [t]); }
  }
  const same = (i: number, j: number) => Math.abs(P[i] - P[j]) < 1e-4 && Math.abs(P[i + 1] - P[j + 1]) < 1e-4 && Math.abs(P[i + 2] - P[j + 2]) < 1e-4;
  /** Is there another surface pressed against this point of triangle t, looking back at it? */
  const met = (t: number, x: number, y: number, z: number): boolean => {
    for (const s of grid.get(key(cell(x), cell(y), cell(z))) ?? []) {
      const mx = N[s * 3], my = N[s * 3 + 1], mz = N[s * 3 + 2]; if (s === t || N[t * 3] * mx + N[t * 3 + 1] * my + N[t * 3 + 2] * mz > -0.985) continue;
      const d = mx * x + my * y + mz * z - D[s]; if (d < -4e-4 || d > NEAR) continue; const a = I[s * 3] * 3, b = I[s * 3 + 1] * 3, c = I[s * 3 + 2] * 3;
      if (d < 4e-4) { let k = 0; for (const i of [a, b, c]) for (let j = 0; j < 3; j++) if (same(i, I[t * 3 + j] * 3)) k++; if (k >= 2) continue; } // the other side of the same sheet
      const past = (i: number, j: number) => { const ex = P[j] - P[i], ey = P[j + 1] - P[i + 1], ez = P[j + 2] - P[i + 2], fx = x - P[i], fy = y - P[i + 1], fz = z - P[i + 2]; return (ey * fz - ez * fy) * mx + (ez * fx - ex * fz) * my + (ex * fy - ey * fx) * mz >= -1e-5; };
      if (past(a, b) && past(b, c) && past(c, a)) return true;
    }
    return false;
  };
  for (let t = 0; t < n; t++) {
    if (gone[t] || (size[t] > 1.2 && Math.abs(N[t * 3 + 1]) < 0.5)) continue; // a post's back still keeps the sun from creeping in along the wall
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, s = Math.min(8, 2 + Math.ceil(size[t] / 0.16)); let all = true;
    for (let i = 0; i <= s && all; i++) for (let j = 0; j <= s - i && all; j++) { const u = (i + 0.12) / (s + 0.36), v = (j + 0.12) / (s + 0.36), w = 1 - u - v; all = met(t, P[a] * u + P[b] * v + P[c] * w, P[a + 1] * u + P[b + 1] * v + P[c + 1] * w, P[a + 2] * u + P[b + 2] * v + P[c + 2] * w); }
    if (all) gone[t] = 1;
  }
  // Close up the gaps.
  const nv = P.length / 3, to = new Int32Array(nv).fill(-1); let kept = 0, v = 0; for (let t = 0; t < n; t++) if (!gone[t]) { kept++; for (let j = 0; j < 3; j++) to[I[t * 3 + j]] = 0; }
  for (let i = 0; i < nv; i++) if (to[i] === 0) to[i] = v++;
  const out: Mesh = { ...m, position: new Float32Array(v * 3), normal: new Int8Array(v * 4), color: new Uint8Array(v * 4), aux: new Uint8Array(v * 4), uv: new Float32Array(v * 2), edge: new Int16Array(v * 4), more: new Uint8Array(v * 4), index: new Uint32Array(kept * 3) };
  for (let i = 0; i < nv; i++) { const j = to[i]; if (j < 0) continue; for (let k = 0; k < 3; k++) out.position[j * 3 + k] = P[i * 3 + k]; for (let k = 0; k < 4; k++) { out.normal[j * 4 + k] = m.normal[i * 4 + k]; out.color[j * 4 + k] = m.color[i * 4 + k]; out.aux[j * 4 + k] = m.aux[i * 4 + k]; } out.uv[j * 2] = m.uv[i * 2]; out.uv[j * 2 + 1] = m.uv[i * 2 + 1]; if (m.edge) for (let k = 0; k < 4; k++) out.edge![j * 4 + k] = m.edge[i * 4 + k]; if (m.more) for (let k = 0; k < 4; k++) out.more![j * 4 + k] = m.more[i * 4 + k]; }
  let q = 0; for (let t = 0; t < n; t++) if (!gone[t]) for (let j = 0; j < 3; j++) out.index[q++] = to[I[t * 3 + j]];
  return out;
}
