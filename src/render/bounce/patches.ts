// What light can come back off. A piece of the town, boiled down to its flat
// parts: where each one is, how big, and what color. No three.js, no browser.
import type { Mesh } from '../kit.ts';
import { M } from '../surfaces.ts';

export interface Patches {
  n: number;
  /** One corner of each, xyz in meters. */ p: Float32Array;
  /** Two edges from that corner, xyz xyz in centimeters. */ e: Int16Array;
  /** Red, green, blue as painted; then 0 for a whole parallelogram, 1 for half of one, +2 for leaves. */ c: Uint8Array;
}

/** `least` is the smallest patch worth keeping, in square meters. */
export function patchesOf(m: Mesh, least = .0014): Patches {
  const { position: P, index: I, color: C, aux: A } = m, most = I.length / 3, p = new Float32Array(most * 3), e = new Int16Array(most * 6), c = new Uint8Array(most * 4); let n = 0;
  const put = (a: number, b: number, d: number, half: number, ids: number[]) => {
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[d * 3] - P[a * 3], vy = P[d * 3 + 1] - P[a * 3 + 1], vz = P[d * 3 + 2] - P[a * 3 + 2];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) * (half ? .5 : 1) < least) return;
    const m = A[a * 4] & 15; p[n * 3] = P[a * 3]; p[n * 3 + 1] = P[a * 3 + 1]; p[n * 3 + 2] = P[a * 3 + 2];
    e[n * 6] = Math.round(ux * 100); e[n * 6 + 1] = Math.round(uy * 100); e[n * 6 + 2] = Math.round(uz * 100); e[n * 6 + 3] = Math.round(vx * 100); e[n * 6 + 4] = Math.round(vy * 100); e[n * 6 + 5] = Math.round(vz * 100);
    for (let k = 0; k < 3; k++) { let s = 0; for (const i of ids) s += C[i * 4 + k]; c[n * 4 + k] = Math.round(s / ids.length); } c[n * 4 + 3] = half | (m === M.leaf ? 2 : 0); n++;
  };
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], d = I[t + 2], m = A[a * 4] & 15; if (m === M.glass || m === M.lamp) continue;
    // A card of leaves is about half leaves.
    if (m === M.leaf && A[a * 4] >> 4 >= 4 && t + 5 < I.length) { put(a, b, I[t + 5], 1, [a, b, d, I[t + 5]]); t += 3; continue; }
    // Two triangles written one after the other are nearly always one board.
    if (t + 5 < I.length && I[t + 3] === a && I[t + 4] === d) {
      const f = I[t + 5]; let off = 0; for (let k = 0; k < 3; k++) off = Math.max(off, Math.abs(P[a * 3 + k] + P[d * 3 + k] - P[b * 3 + k] - P[f * 3 + k])); if (off < .012) { put(a, b, f, 0, [a, b, d, f]); t += 3; continue; }
    }
    put(a, b, d, 1, [a, b, d]);
  }
  return { n, p: p.slice(0, n * 3), e: e.slice(0, n * 6), c: c.slice(0, n * 4) };
}
