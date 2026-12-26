// What people wear has to stay on, and what is underneath has to stay there. A
// seated man in a raincoat once had his shirt and trousers come through his back,
// and caps hung on the neck instead of the head. Pictures from in front showed neither.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import type { Person } from '../src/render/people/figure.ts';
import { makeFigure } from '../src/render/people/index.ts';
import { sculpt, type Sculpted } from '../src/render/people/model.ts';
import { B } from '../src/render/people/bones.ts';
import { PART } from '../src/render/people/pile.ts';
import { garment } from '../src/render/people/data.ts';
import type { Stance } from '../src/render/people/types.ts';
import { principal } from '../src/core/cast.ts';

const PIXEL = .006, spread = (n: number, from: number, to: number) => Array.from({ length: n }, (_, i) => { const y = from + (to - from) * (i + .5) / n, a = i * 2.399963, r = Math.sqrt(1 - y * y); return [r * Math.cos(a), y, r * Math.sin(a)]; });
/** For every face, the most dots it fills from any of these directions; and for each direction, how many dots the faces fill that were never seen before. */
function seen(P: ArrayLike<number>, idx: readonly number[], from: number[][], before?: Uint32Array): { most: Uint32Array; fresh: number } {
  const most = new Uint32Array(idx.length / 3); let fresh = 0; for (const [dx, dy, dz] of from) {
    const l = Math.hypot(dx, dz) || 1, ux = dz / l, uz = -dx / l, vx = dy * uz, vy = dz * ux - dx * uz, vz = -dy * ux, n = P.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const i of idx) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; X[i] = (x * ux + z * uz) / PIXEL; Y[i] = (x * vx + y * vy + z * vz) / PIXEL; Z[i] = x * dx + y * dy + z * dz; x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
    const W = Math.ceil(x1 - x0) + 2, H = Math.ceil(y1 - y0) + 2, depth = new Float32Array(W * H).fill(-1e9), whose = new Int32Array(W * H).fill(-1), count = new Uint32Array(most.length);
    for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]], ax = X[a] - x0, ay = Y[a] - y0, bx = X[b] - x0, by = Y[b] - y0, cx = X[c] - x0, cy = Y[c] - y0, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-6) continue; for (let y = Math.ceil(Math.min(ay, by, cy)); y <= Math.max(ay, by, cy); y++) for (let x = Math.ceil(Math.min(ax, bx, cx)); x <= Math.max(ax, bx, cx); x++) { const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const z = Z[a] + u * (Z[b] - Z[a]) + v * (Z[c] - Z[a]), o = y * W + x; if (z > depth[o]) { depth[o] = z; whose[o] = t / 3; } } }
    for (const t of whose) if (t >= 0) count[t]++; let f = 0; for (let t = 0; t < most.length; t++) { most[t] = Math.max(most[t], count[t]); if (before && !before[t]) f += count[t]; } fresh = Math.max(fresh, f);
  } return { most, fresh };
}
const facesAt = (m: Sculpted, k: number): number[] => (k ? [m.lump.runs[k + 2]] : m.lump.runs.slice(0, 3)).flatMap(([a, n]) => Array.from(m.lump.index.subarray(a, a + n)));
/** Every corner where the bones of this moment put it. */
function posed(f: Person, m: Sculpted): Float32Array { const M = f.mesh.skeleton.boneMatrices!, L = m.lump, p = L.position, o = new Float32Array(p.length); for (let i = 0; i < p.length / 3; i++) for (let e = 0; e < 4; e++) { const w = L.skinWeight[i * 4 + e] / 255, b = L.skinIndex[i * 4 + e] * 16; if (w) for (let c = 0; c < 3; c++) o[i * 3 + c] += w * (M[b + c] * p[i * 3] + M[b + 4 + c] * p[i * 3 + 1] + M[b + 8 + c] * p[i * 3 + 2] + M[b + 12 + c]); } return o; }

test('hats, scarves round a head and glasses go with the head, and with nothing else', () => {
  for (const name of ['cap', 'driver', 'beanie', 'bandana', 'sunhat', 'round', 'square']) { const g = garment(name); assert.ok(g.head, name); for (let i = 0; i < g.n; i++) { let on = 0, all = 0; for (let e = 0; e < 4; e++) { const w = g.part[i * 4 + e], b = g.bone[i * 4 + e]; all += w; if (b === B.head || b === B.tail || b === B.tail2) on += w; } assert.equal(all, 255, name); assert.equal(on, 255, `${name}: a point of it stays behind when the head turns`); } }
});

test('sitting, sleeping or driving, nobody’s shirt or trousers come through what they wear over them', () => {
  // Seen from all round at rest, whatever is covered is covered. A hem that rides up shows a hand's breadth of what was under it, and more than that is a hole.
  const from = spread(16, -.15, .85), round = spread(70, -1, 1), POSES: [string, Stance, number, boolean, number][] = [['on a chair', 'sit', .45, false, 80], ['asleep', 'lie', .5, true, 60], ['at the wheel', 'drive', .47, false, 80]]; let worst = 0; const bad: string[] = [];
  for (const id of [18, 25, 37, 9, 1, 14, 4, 7]) { const c = principal(id)!, o = { look: c.look, age: c.age, seed: c.id, pron: c.pron, detail: 'near' as const }, m = sculpt(o), cloth = (t: number, idx: readonly number[]) => m.lump.part[idx[t * 3] * 4] === PART.cloth;
    for (const k of [0, 1, 2]) { const idx = facesAt(m, k), rest = seen(m.lump.position, idx, round).most; for (let t = 0; t < rest.length; t++) if (!cloth(t, idx)) rest[t] = 1; /* skin and hair have tests of their own */
      for (const [how, stance, seat, sleeps, most] of POSES) { const f = makeFigure(o, m); f.place(new Vector3(), 0, stance, seat); if (sleeps) f.act('sleep'); for (let i = 0; i < 90; i++) f.update(1 / 30); const cm2 = seen(posed(f, m), idx, from, rest).fresh * PIXEL * PIXEL * 1e4 * /* as on a grown person: a small child is a small target */ (1.72 / m.height) ** 2; if (cm2 > worst) worst = cm2; if (cm2 >= most) bad.push(`${c.key} ${how}, distance ${k}: ${cm2.toFixed(0)} cm²`); f.dispose(); } } }
  assert.ok(worst > 0); assert.deepEqual(bad, [], 'what is underneath comes through');
});
