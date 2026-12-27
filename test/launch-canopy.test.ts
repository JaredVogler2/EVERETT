// The one passenger under cover should be under it even between two ribs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Ray, Vector3 } from 'three';
import { launchBoat } from '../src/render/pieces/yard/boat.ts';

test('the launch canopy shelters the middle seat without closing the boarding lane', () => {
  for (const crates of [true, false]) {
    const mesh = launchBoat({ crates });
    assert.ok(mesh.index.length / 3 <= 6000, 'launch geometry budget, including the load');
    const [x, floor, z] = mesh.marks['launch.seat1'].at;
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), p = new Vector3();
    const hit = (x: number, z: number) => {
      const ray = new Ray(new Vector3(x, floor + 1.35, z), new Vector3(0, 1, 0));
      let y = Infinity;
      for (let t = 0; t < mesh.index.length; t += 3) {
        a.fromArray(mesh.position, 3 * mesh.index[t]); b.fromArray(mesh.position, 3 * mesh.index[t + 1]);
        c.fromArray(mesh.position, 3 * mesh.index[t + 2]);
        if (ray.intersectTriangle(a, b, c, true, p)) y = Math.min(y, p.y);
      }
      return y;
    };
    for (let j = 0; j < 32; j++) {
      const t = Math.PI * (j + .35) / 16;
      const y = hit(x + .155 * Math.cos(t), z + .155 * Math.sin(t));
      assert.ok(y > floor + 1.52 && y < floor + 2.1, `over the seat at ${j} was ${y}`);
    }
    assert.equal(hit(-.48, .94), Infinity);
    assert.equal(hit(-2.62, 0), Infinity);
  }
});
