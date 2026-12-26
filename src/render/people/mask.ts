// The blank every face is carved from. One net of points, dense round the eyes,
// nose and mouth and loose over the skull, strung once and shared by everyone.
// Millimetres; x to the person's left, y up from the eye line, z forward from the ears.
import { headField, plainFace } from './face.ts';

export type Where = 'skin' | 'eye' | 'mouth' | 'nose' | 'edge';
export interface Mask {
  n: number;
  /** Rest position on the average head, before anybody's features move it. */
  at: Float64Array;
  /** What it belongs to, which loop of it, and how far round. */
  kind: Where[]; loop: Int8Array; step: Int16Array;
  side: Int8Array;                 // -1 right, 0 middle, 1 left
  tris: Uint16Array;
  /** Vertex numbers of the loops, by side and loop, ready to be stitched to. */
  eyes: { L: number[][]; R: number[][] };
  /** Whole mouth loops, starting at the middle of the upper lip and running to the person's left. */
  mouth: number[][];
  /** Where the head meets the neck, from under the chin round by the left ear. */
  edge: number[];
}

export const EYE_POINTS = 18, MOUTH_HALF = 10, NECK_POINTS = 24;
/** How far each eye loop stands off the opening: up, down, outward, inward. */
export const LID: readonly (readonly [number, number, number, number])[] = [[0, 0, 0, 0], [2.3, 2.2, 2, 1.4], [5.4, 4.6, 4.6, 3], [9.4, 8.2, 8.4, 4.8]];
export const LIP: readonly (readonly [number, number, number])[] = [[0.7, -0.7, 25], [4.3, -5, 26], [8.2, -10.3, 27.4], [12.6, -16.4, 32.5]];


interface P { x: number; y: number; z: number; k: Where; l: number; s: number; h: number }

let made: Mask | null = null;
export function mask(): Mask {
  if (made) return made;
  // The average head, and how far out its skin is in any direction.
  const f = headField(plainFace(30, 0.5, 0.5, 0.35)), half: P[] = [];
  const reach = (x: number, y: number, z: number) => { const l = Math.hypot(x, y, z); let t = 150; for (let i = 0; i < 24; i++) { const d = f(x / l * t, y / l * t, z / l * t); t -= d * 0.9; if (Math.abs(d) < 0.05) break; } return t / l; };
  const depth = (x: number, y: number) => { let z = 130; for (let i = 0; i < 40; i++) { const d = f(x, y, z); z -= d; if (Math.abs(d) < 0.03) break; } return z; };
  const put = (x: number, y: number, z: number, k: Where, l = 0, s = 0, h = 6) => { half.push({ x, y, z, k, l, s, h }); };
  // Eyes. Loops run from the outer corner over the top to the inner corner and back.
  for (let l = 0; l < LID.length; l++) for (let i = 0; i < EYE_POINTS; i++) {
    const t = i / EYE_POINTS * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), o = LID[l];
    const x = 32 + (c > 0 ? 15 + o[2] : 14 + o[3]) * c, y = (s > 0 ? 7.5 + o[0] : 5.5 + o[1]) * s;
    put(x, y, depth(x, y), 'eye', l, i, 4.5 + l * 0.8);
  }
  // Mouth, upper middle to corner to lower middle.
  for (let l = 0; l < LIP.length; l++) for (let i = 0; i <= MOUTH_HALF; i++) {
    const t = Math.PI / 2 - i / MOUTH_HALF * Math.PI, c = Math.cos(t), s = Math.sin(t), o = LIP[l], x = i === 0 || i === MOUTH_HALF ? 0 : o[2] * c, y = -62 + (s > 0 ? o[0] * s : -o[1] * s);
    put(x, y, depth(x, y), 'mouth', l, i, 5 + l * 0.9);
  }
  // Nose: bridge, ridge, flank, tip, wing, and the plane underneath with its nostril.
  for (const [x, y, z] of [
    [0, 11, 88], [0, 4, 87], [0, -4, 90], [0, -12, 95], [0, -20, 101], [0, -27, 107], [0, -33, 112], [0, -38, 111], [0, -42, 106], [0, -44, 100], [0, -47.5, 96],
    [4.6, 4, 85], [4.8, -4, 88], [5, -12, 92.5], [5.3, -20, 98], [5.8, -27, 104], [6, -33, 109], [5.6, -38, 108.5], [3.6, -41.5, 105],
    [10, -12, 84], [10.6, -20, 90], [11.4, -27, 96], [10.8, -33, 101], [10.4, -38, 101.5], [16.4, -17, 80], [18.6, -26, 82],
    [15, -31.5, 93], [14.6, -36.5, 96.5], [14.2, -40.5, 95.5], [18.2, -34, 87], [19.4, -39.5, 86.5], [17.6, -44, 87.5], [5.4, -47.6, 95], [11.6, -47.4, 91.5], [20.5, -47, 84],
  ]) put(x, y, z, 'nose', 0, 0, 6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; put(7.6 + 3.1 * Math.cos(a), -42.6, 99.5 + 4.4 * Math.sin(a), 'nose', 1, i, 3.6); }
  put(7.6, -39.5, 99.5, 'nose', 2, 0, 3.6);
  // The join to the neck.
  const J: [number, number, number][] = [[0, -107, 50], [13, -106, 48], [25, -102, 42], [35, -95, 33], [43, -86, 21], [49, -76, 8], [52, -67, -6], [53, -60, -19], [50, -56, -32], [43, -55, -44], [31, -56, -55], [16, -57, -62], [0, -58, -64]];
  J.forEach(([x, y, z], i) => put(x, y, z, 'edge', 0, i, 14));
  // A few lines a carver would mark first: brow, cheekbone, the fold beside the mouth, chin, jaw.
  for (const [x, y, z, h] of [
    [0, 20, 90, 8], [8, 18, 90, 8], [16, 21, 88, 8], [25, 23, 85, 8], [34, 23, 81, 8], [43, 20.5, 76, 8], [51, 16, 69, 8], [0, 29, 89, 9], [10, 29, 89, 9], [20, 31, 87, 9], [30, 32, 83, 9], [40, 31, 78, 9], [50, 27, 71, 9],
    [24, -31, 80, 8], [27, -38, 80, 8], [31.5, -46, 78, 8], [35.5, -54, 75, 8], [38, -63, 72, 8], [38, -73, 69, 8], [34, -83, 68, 9], [0, -83, 91, 8], [9, -84, 90, 8], [18, -83, 85, 8], [27, -86, 77, 9], [0, -92, 92, 9], [10, -93, 90, 9], [20, -95, 82, 9], [0, -100, 88, 9], [12, -101, 84, 9], [24, -102, 70, 9], [0, -106, 74, 10], [15, -107, 66, 10],
  ]) { const t = reach(x, y, z); put(x * t, y * t, z * t, 'skin', 0, 0, h); }

  // The parting line, up over the crown and down to the nape.
  for (let a = 0.235, h = 11; a < 3.7; a += h / 96) { h = Math.min(21, 9.4 + a * 7); const y = 14 + 110 * Math.sin(a), z = Math.cos(a) > 0 ? 88 * Math.cos(a) - 2 : 98 * Math.cos(a) - 2, t = reach(0, y, z); if (Math.atan2(y, -z) > -0.52 || z > 0) put(0, y * t, z * t, 'skin', 0, 0, h); }

  // Everything between, taken greedily from a fine sweep so spacing follows the reach asked for.
  const want = (x: number, y: number, z: number) => {
    const eye = Math.hypot((x - 32) * 0.8, y), mouth = Math.hypot(x * 0.8, y + 62), near = Math.min(eye - 22, mouth - 26);
    let h = 8.2 + Math.max(0, near) * 0.14; if (z < 45) h = Math.max(h, 12 + (45 - z) * 0.09); if (y > 40) h = Math.max(h, 10 + (y - 40) * 0.13);
    return Math.min(h, 22);
  };
  const cand: P[] = [], tilt = J.map(([x, y, z]) => Math.atan2(y, Math.hypot(x, z)));
  for (let up = -1.15; up < 1.56; up += 0.036) {
    const n = Math.max(1, Math.round(Math.PI * Math.cos(up) / 0.036));
    for (let i = 1; i < n; i++) {
      const a = i / n * Math.PI, dx = Math.sin(a) * Math.cos(up), dy = Math.sin(up), dz = Math.cos(a) * Math.cos(up);
      // Stay above the join, and out of the eyes and the mouth.
      const g = a / Math.PI * 12, j = Math.min(11, Math.floor(g)); if (up < tilt[j] + (tilt[j + 1] - tilt[j]) * (g - j) + 0.1) continue;
      const t = reach(dx, dy, dz), x = dx * t, y = dy * t, z = dz * t;
      if (z > 0 && (Math.hypot((x - 32) / 18, y / 10) < 1 || Math.hypot(x / 26, (y + 62) / 8) < 1)) continue;
      cand.push({ x, y, z, k: 'skin', l: 0, s: 0, h: want(x, y, z) });
    }
  }
  cand.sort((a, b) => a.h - b.h || Math.hypot(a.x - 30, a.y + 25) - Math.hypot(b.x - 30, b.y + 25));
  const fixed = half.length;
  for (const c of cand) {
    if (c.x > 0 && c.x < c.h * 0.46) continue;
    let ok = true;
    for (const q of half) { const dx = c.x - q.x, dy = c.y - q.y, dz = (c.z - q.z) * (q.k === 'nose' ? 0.3 : 1), h = (c.h + q.h) * 0.44; if (dx * dx + dy * dy + dz * dz < h * h) { ok = false; break; } }
    if (ok) half.push(c);
  }

  // Mirror, string, relax, string again.
  const pts: P[] = [], side: number[] = [], pair: number[] = [];
  half.forEach(q => { pts.push(q); side.push(q.x === 0 ? 0 : 1); });
  half.forEach((q, i) => { if (q.x === 0) pair[i] = i; else { pair[i] = pts.length; pts.push({ ...q, x: -q.x }); side.push(-1); } });
  let tris = string(pts, half.length);
  for (let round = 0; round < 3; round++) {
    const sum = half.map(() => [0, 0, 0, 0]);
    for (const t of tris) for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; for (const [u, v] of [[a, b], [b, a]]) if (u < half.length) { const w = sum[u], q = pts[v]; w[0] += q.x; w[1] += q.y; w[2] += q.z; w[3]++; } }
    for (let i = fixed; i < half.length; i++) {
      const w = sum[i], q = half[i]; if (!w[3]) continue;
      q.x = q.x === 0 ? 0 : q.x + (w[0] / w[3] - q.x) * 0.5; q.y += (w[1] / w[3] - q.y) * 0.5; q.z += (w[2] / w[3] - q.z) * 0.5;
      const l = reach(q.x, q.y, q.z); q.x *= l; q.y *= l; q.z *= l;
      if (pair[i] !== i) { const m = pts[pair[i]]; m.x = -q.x; m.y = q.y; m.z = q.z; }
    }
    tris = string(pts, half.length);
  }
  // The left half is strung; the right half is its reflection.
  const all: number[] = [];
  for (const [a, b, c] of tris) { all.push(a, b, c, pair[a], pair[c], pair[b]); }

  const n = pts.length, at = new Float64Array(n * 3);
  pts.forEach((q, i) => { at[i * 3] = q.x; at[i * 3 + 1] = q.y; at[i * 3 + 2] = q.z; });
  const find = (k: Where, l: number, s: number) => half.findIndex(q => q.k === k && q.l === l && q.s === s);
  const eyeL = LID.map((_, l) => Array.from({ length: EYE_POINTS }, (_, i) => find('eye', l, i)));
  const mouth = LIP.map((_, l) => { const a = Array.from({ length: MOUTH_HALF + 1 }, (_, i) => find('mouth', l, i)); return [...a, ...a.slice(1, MOUTH_HALF).reverse().map(i => pair[i])]; });
  const e = Array.from({ length: 13 }, (_, i) => find('edge', 0, i));
  made = {
    n, at, kind: pts.map(q => q.k), loop: Int8Array.from(pts, q => q.l), step: Int16Array.from(pts, q => q.s), side: Int8Array.from(side), tris: Uint16Array.from(all),
    eyes: { L: eyeL, R: eyeL.map(r => r.map(i => pair[i])) }, mouth, edge: [...e, ...e.slice(1, 12).reverse().map(i => pair[i])],
  };
  return made;
}

/** Delaunay on the sphere of directions from the middle of the head. Returns the left half, holes left open. */
function string(pts: P[], half: number): [number, number, number][] {
  // Flatten from a point down inside the neck, so that the midline comes out straight.
  const nx = 0, ny = -0.93, nz = -0.367, n = pts.length, X = new Float64Array(n + 3), Y = new Float64Array(n + 3);
  for (let i = 0; i < n; i++) {
    const p = pts[i], l = Math.hypot(p.x, p.y, p.z), x = p.x / l, y = p.y / l, z = p.z / l, w = 1 - (y * ny + z * nz), v = y * nz * -1 + z * ny * 1;
    X[i] = x / w + nx; Y[i] = -v / w;
  }
  X[n] = -400; Y[n] = -300; X[n + 1] = 400; Y[n + 1] = -300; X[n + 2] = 0; Y[n + 2] = 500;
  interface T { a: number; b: number; c: number; x: number; y: number; r: number }
  const round = (a: number, b: number, c: number): T => {
    const ax = X[a], ay = Y[a], bx = X[b] - ax, by = Y[b] - ay, cx = X[c] - ax, cy = Y[c] - ay, d = 2 * (bx * cy - by * cx) || 1e-18, B = bx * bx + by * by, C = cx * cx + cy * cy, x = (cy * B - by * C) / d, y = (bx * C - cx * B) / d;
    return { a, b, c, x: x + ax, y: y + ay, r: x * x + y * y };
  };
  let list: T[] = [round(n, n + 1, n + 2)];
  for (let i = 0; i < n; i++) {
    const edges = new Map<number, [number, number]>(), keep: T[] = [];
    for (const t of list) {
      const dx = X[i] - t.x, dy = Y[i] - t.y;
      if (dx * dx + dy * dy >= t.r * (1 - 1e-12)) { keep.push(t); continue; }
      for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]] as [number, number][]) { const back = v * 4096 + u; if (edges.has(back)) edges.delete(back); else edges.set(u * 4096 + v, [u, v]); }
    }
    for (const [u, v] of edges.values()) keep.push(round(u, v, i));
    list = keep;
  }
  const out: [number, number, number][] = [];
  for (const t of list) {
    const v = [t.a, t.b, t.c]; if (v.some(i => i >= n)) continue;
    const q = v.map(i => pts[i]);
    if (q.every(p => p.k === 'edge') || q.every(p => p.k === 'eye' && p.l === 0) || q.every(p => p.k === 'mouth' && p.l === 0)) continue;
    if (v.some(i => i >= half)) continue;
    const area = (X[t.b] - X[t.a]) * (Y[t.c] - Y[t.a]) - (Y[t.b] - Y[t.a]) * (X[t.c] - X[t.a]);
    if (Math.abs(area) < 1e-9) continue;
    out.push(area > 0 ? [t.a, t.c, t.b] : [t.a, t.b, t.c]);
  }
  return out;
}
