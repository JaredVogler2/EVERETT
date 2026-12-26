// A street is one thing, and no picture shows the whole of it: not the one on
// the screen, not the river's, not the sun's close-up of your feet. So a large
// piece is laid out in slices, neighbors next to each other, and every picture
// is handed the runs of them that it can see. Nothing is cut, nothing is added.
import { Matrix4, type BufferGeometry, type Camera, type Material, type Mesh, type OrthographicCamera, type WebGLRenderer } from 'three';
import type { Mesh as Cut } from './kit.ts';

/** Under this many triangles there is nothing to save, a slice has about so many, and nobody wants more of them than this. */
const WORTH = 900, FINEST = 260, MOST = 96, ROW = 8;
/** It is cheaper to draw this many triangles that nobody sees than to ask twice, and nobody asks more often than this. */
const GAP = 1100 * 3, ASKS = 4;

/** Put its triangles in order: halved across its longest side, and each half again, until a slice is small. The parts (solid, wires, small things, what is only for arm's length, leaves, glass) stay apart. */
export function sliced(m: Cut): Cut {
  const I = m.index, P = m.position, n = I.length; if (n < WORTH * 3) return m;
  const cuts = [0, m.wire, m.fine, m.near, m.leaf, m.clear, n].filter((v): v is number => v !== undefined), out = new Uint32Array(n), rows: number[] = [];
  const many = n / 3, mid = new Float32Array(n); for (let t = 0; t < many; t++) for (let c = 0; c < 3; c++) mid[t * 3 + c] = (P[I[t * 3] * 3 + c] + P[I[t * 3 + 1] * 3 + c] + P[I[t * 3 + 2] * 3 + c]) / 3;
  const order = new Uint32Array(many), aside = new Uint32Array(many), full = new Uint32Array(1024); for (let t = 0; t < many; t++) order[t] = t;
  const lay = (a: number, b: number, size: number) => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = a; i < b; i++) for (let c = 0; c < 3; c++) { const v = mid[order[i] * 3 + c]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
    const w = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], axis = w[0] >= w[2] ? w[0] >= w[1] ? 0 : 1 : w[2] >= w[1] ? 2 : 1;
    if (b - a <= size || w[axis] < .02) {
      // Within a slice they keep the order they were made in, which is the one the card likes.
      order.subarray(a, b).sort(); const x = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = a; i < b; i++) for (let j = 0; j < 3; j++) { const v = I[order[i] * 3 + j]; out[i * 3 + j] = v; for (let c = 0; c < 3; c++) { const q = P[v * 3 + c]; if (q < x[c]) x[c] = q; if (q > x[c + 3]) x[c + 3] = q; } } rows.push(a * 3, (b - a) * 3, ...x); return;
    }
    // Halve it by count, unless there is a good wide gap in it somewhere near the middle.
    const B = full.length, k = (B - 1) / w[axis], bin = (t: number) => Math.floor((mid[t * 3 + axis] - lo[axis]) * k); full.fill(0); for (let i = a; i < b; i++) full[bin(order[i])]++;
    let sum = 0, at = 1, best = -1; for (let q = 0, gap = 0; q < B - 1; q++) { if (full[q]) gap = 0; else gap++; sum += full[q]; const share = sum / (b - a), even = 1 - Math.abs(share - .5) * 2, v = even + (gap > 24 && even > .1 ? 1 + gap / B : 0); if (sum && sum < b - a && v > best) { best = v; at = q + 1; } }
    let i = a, j = 0; for (let q = a; q < b; q++) { const t = order[q]; if (bin(t) < at) order[i++] = t; else aside[j++] = t; } order.set(aside.subarray(0, j), i); if (i === a || i === b) i = (a + b) >> 1; lay(a, i, size); lay(i, b, size);
  };
  for (let p = 0; p + 1 < cuts.length; p++) { const a = cuts[p] / 3, b = cuts[p + 1] / 3; if (b > a) lay(a, b, Math.max(FINEST, Math.ceil((b - a) / MOST * 1.4))); }
  m.index = out; m.slices = Float32Array.from(rows); return m;
}

/** How far off what is only for arm's length is still drawn, in meters through a lens that takes in a right angle. A longer lens sees it from farther. */
export const arm = { long: 5 };
const all = new Matrix4(), back = new Matrix4(), f = new Float32Array(24);
/** The runs of slices between two places in the list that a camera has anything of: where each begins, and where it ends. */
export function seen(rows: Float32Array, from: number, to: number, camera: Camera, world: Matrix4, slack = 0, asks = ASKS, near?: readonly [number, number]): number[] {
  const e = all.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(world).elements, runs: number[] = [];
  for (let i = 0; i < 3; i++) for (let s = 0; s < 2; s++) { const k = (i * 2 + s) * 4, q = s ? -1 : 1; for (let c = 0; c < 4; c++) f[k + c] = e[c * 4 + 3] + q * e[c * 4 + i]; }
  let ex = 0, ey = 0, ez = 0, far = Infinity; if (near) { far = (arm.long * camera.projectionMatrix.elements[5]) ** 2; const b = back.copy(world).invert().multiply(camera.matrixWorld).elements; ex = b[12]; ey = b[13]; ez = b[14]; }
  for (let r = 0; r < rows.length; r += ROW) {
    const a = rows[r]; if (a < from || a >= to) continue; let in_ = true;
    if (near && a >= near[0] && a < near[1]) { const x = Math.max(rows[r + 2] - ex, 0, ex - rows[r + 5]), y = Math.max(rows[r + 3] - ey, 0, ey - rows[r + 6]), z = Math.max(rows[r + 4] - ez, 0, ez - rows[r + 7]); if (x * x + y * y + z * z > far) continue; }
    for (let k = 0; k < 24 && in_; k += 4) { const x = f[k], y = f[k + 1], z = f[k + 2]; if (x * (x > 0 ? rows[r + 5] + slack : rows[r + 2] - slack) + y * (y > 0 ? rows[r + 6] + slack : rows[r + 3] - slack) + z * (z > 0 ? rows[r + 7] + slack : rows[r + 4] - slack) + f[k + 3] < 0) in_ = false; }
    if (!in_) continue; const b = a + rows[r + 1], l = runs.length; if (l && a - runs[l - 1] <= GAP) runs[l - 1] = b; else runs.push(a, b);
  }
  // Too many. Close the narrowest gaps.
  while (runs.length > asks * 2) { let at = 1, least = Infinity; for (let i = 1; i + 1 < runs.length; i += 2) if (runs[i + 1] - runs[i] < least) { least = runs[i + 1] - runs[i]; at = i; } runs.splice(at, 2); }
  return runs;
}

/** How wide the sun's close-up is, at most. What only matters close by throws no shade in the others. */
const CLOSE = 24;
/** Have a mesh drawn that way. `sway` is how far the wind may move anything on it. */
export function bySlices(mesh: Mesh, rows: Float32Array | undefined, sway = .4, near?: readonly [number, number]): Mesh {
  if (!rows?.length) return mesh; const g = mesh.geometry, a = g.drawRange.start, b = Math.min(g.index!.count, a + g.drawRange.count); let runs: number[] = [];
  const aim = (camera: Camera, geometry: BufferGeometry, group: unknown, asks: number) => { const q = group as { start: number; count: number } | null, from = q ? Math.max(a, q.start) : a, to = q ? Math.min(b, q.start + q.count) : b; runs = seen(rows, from, to, camera, mesh.matrixWorld, sway, asks, near); if (runs.length) geometry.setDrawRange(runs[0], runs[1] - runs[0]); else geometry.setDrawRange(from, 0); };
  const rest = (r: WebGLRenderer, camera: Camera, geometry: BufferGeometry, material: Material, group: unknown) => { for (let i = 2; i < runs.length; i += 2) { geometry.setDrawRange(runs[i], runs[i + 1] - runs[i]); r.renderBufferDirect(camera, null as never, geometry, material, mesh, group as never); } };
  mesh.onBeforeRender = (_r, _s, camera, geometry, material, group) => aim(camera, geometry, group, material.transparent ? 1 : ASKS);
  mesh.onAfterRender = (r, _s, camera, geometry, material, group) => { if (!material.transparent) rest(r, camera, geometry, material, group); };
  mesh.onBeforeShadow = (_r, _o, _c, shadow, geometry, _m, group) => { if (mesh.userData.close && (shadow as OrthographicCamera).right > CLOSE) { runs = []; geometry.setDrawRange(a, 0); } else aim(shadow, geometry, group, ASKS); };
  mesh.onAfterShadow = (r, _o, _c, shadow, geometry, material, group) => rest(r, shadow, geometry, material, group);
  return mesh;
}
