// A large piece is handed to every picture as the runs of slices that picture can
// see. Nothing that is in the picture may be missing from them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Frustum, Matrix4, OrthographicCamera, PerspectiveCamera, Triangle, Vector3, type Camera } from 'three';
import { combed, type Mesh } from '../src/render/kit.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { seen, sliced } from '../src/render/slices.ts';

const STREETS = ['frontStreet.south', 'farShore', 'busInside', 'rise.hill', 'landingGreen'], named = (n: string): Mesh => combed(PIECES[n]({}));
const key = (m: Mesh, t: number) => [m.index[t], m.index[t + 1], m.index[t + 2]].join();

test('slicing keeps every triangle, and keeps the parts apart', () => {
  for (const n of STREETS) {
    const a = named(n), before = Array.from({ length: a.index.length / 3 }, (_, t) => key(a, t * 3)), b = sliced({ ...a, index: a.index.slice() }), cuts = [0, b.wire, b.fine, b.leaf, b.clear, b.index.length].filter((v): v is number => v !== undefined);
    for (let p = 0; p + 1 < cuts.length; p++) assert.deepEqual(before.slice(cuts[p] / 3, cuts[p + 1] / 3).sort(), Array.from({ length: (cuts[p + 1] - cuts[p]) / 3 }, (_, t) => key(b, cuts[p] + t * 3)).sort(), n + ' part ' + p);
    const rows = b.slices!; assert.ok(rows, n + ' is long enough to be worth it'); let at = 0; for (let r = 0; r < rows.length; r += 8) { assert.equal(rows[r], at); at += rows[r + 1]; } assert.equal(at, b.index.length);
  }
});

test('whatever a camera can see of a piece is in the runs it is handed', () => {
  let drawn = 0, whole = 0, asked = 0;
  for (const n of STREETS) {
    const m = sliced(named(n)), P = m.position, I = m.index, end = m.leaf ?? m.clear ?? I.length, world = new Matrix4().makeRotationY(.7).setPosition(3, 1, -2), lo = new Vector3(1e9, 1e9, 1e9), hi = lo.clone().negate(), v = new Vector3();
    for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(world); lo.min(v); hi.max(v); }
    for (let k = 0; k < 14; k++) {
      const u = (j: number) => { const x = Math.sin((k + 1) * 12.9898 + j * 78.233 + n.length) * 43758.5453; return x - Math.floor(x); }, eye = new Vector3(lo.x + (hi.x - lo.x) * u(1), lo.y + (hi.y - lo.y) * u(2) + 1.6, lo.z + (hi.z - lo.z) * u(3)), to = new Vector3(lo.x + (hi.x - lo.x) * u(4), lo.y + (hi.y - lo.y) * u(5), lo.z + (hi.z - lo.z) * u(6));
      const c: Camera = k % 3 ? new PerspectiveCamera(50, 1.6, .1, 500) : new OrthographicCamera(-13, 13, 13, -13, 1, 280); c.position.copy(eye); c.lookAt(to); c.updateMatrixWorld(true);
      const runs = seen(m.slices!, 0, end, c, world), in_ = (i: number) => { for (let r = 0; r < runs.length; r += 2) if (i >= runs[r] && i < runs[r + 1]) return true; return false; }, f = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)), t = new Triangle(); assert.ok(runs.length <= 8); for (let r = 0; r < runs.length; r += 2) drawn += runs[r + 1] - runs[r]; whole += end; asked = Math.max(asked, runs.length / 2);
      for (let i = 0; i < end; i += 3) { if (in_(i)) continue; for (const [q, j] of [[t.a, 0], [t.b, 1], [t.c, 2]] as const) q.fromArray(P, I[i + j] * 3).applyMatrix4(world); for (const q of [t.a, t.b, t.c]) assert.ok(!f.containsPoint(q), `${n}: a corner at ${q.toArray().map(x => x.toFixed(1))} is in the picture and is not drawn`); }
    }
  }
  console.log(`# drawn ${(drawn / whole * 100).toFixed(1)}%, at most ${asked} runs`); assert.ok(asked > 1, 'some of them come in more than one run'); assert.ok(drawn < whole * .62, `and it is worth doing: ${(drawn / whole * 100).toFixed(0)}% of the triangles are drawn`);
});

test('what is made for arm\'s length is handed over close by and nowhere else', () => {
  const m = sliced(named('gusHouse')), a = m.near!, b = m.leaf ?? m.clear ?? m.index.length, P = m.position, I = m.index; assert.ok(b - a > 3000, 'there is some'); const world = new Matrix4(), v = new Vector3(), table = new Vector3(280.95, 8.38, -14.42);
  let mine = 0; for (let i = a; i < b; i++) assert.equal(m.more![I[i] * 4 + 3], 253); for (const [end, from] of [[a, 0], [m.index.length, b]]) for (let i = from; i < end; i++) assert.notEqual(m.more![I[i] * 4 + 3], 253, 'and it is all together');
  const near = [0, 1, 2, 3].map(k => { const c = new PerspectiveCamera(62, 1.5, .05, 500), d = [.7, 3, 7, 30][k]; c.position.copy(table).add(new Vector3(-d * .8, d * .5, d * .33)); c.lookAt(table); c.updateMatrixWorld(true); const runs = seen(m.slices!, a, b, c, world, 0, 99, [a, b]); let n = 0; for (let r = 0; r < runs.length; r += 2) n += runs[r + 1] - runs[r];
    if (!k) for (let i = a; i < b; i++) { v.fromArray(P, I[i] * 3); if (v.distanceTo(table) > .5) continue; mine++; assert.ok(runs.some((_, r) => r % 2 === 0 && i >= runs[r] && i < runs[r + 1]), 'the cutlery is on the table'); } return n; });
  assert.ok(mine > 900); assert.ok(near[0] > 0 && near[1] > 0); assert.equal(near[3], 0, 'and nobody counts forks from the road');
});
