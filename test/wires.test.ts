import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Mesh, ShaderMaterial } from 'three';
import { combed, Kit } from '../src/render/kit.ts';
import { standing } from '../src/render/leaves.ts';

test('the thin line to a house keeps its true radius and local direction through the sag', () => {
  const k = new Kit();
  k.sag([0, 8, 0], [18, 8, 0], 1, .011, 6, 3);
  const m = combed(k.build());
  assert.equal(m.wire, 0);
  const axis = m.edge!;
  for (let i = 0; i < m.position.length / 3; i++) {
    const [x, y, z, width] = axis.subarray(i * 4, i * 4 + 4);
    assert.equal(width, -110);
    assert.ok(Math.abs(Math.hypot(x, y, z) - 32767) < 1);
    assert.ok(x > 32000 && z === 0);
    if (m.position[i * 3] < 1) assert.ok(y < 0);
    if (m.position[i * 3] > 17) assert.ok(y > 0);
  }
  const paint = new ShaderMaterial(), scene = standing(m, paint);
  const lines = scene.getObjectByName('wires') as Mesh;
  assert.ok(lines && !lines.castShadow);
  assert.equal(lines.geometry.drawRange.count, m.index.length);
  assert.notEqual(lines.material, paint);
  assert.equal((lines.material as ShaderMaterial).depthWrite, false);
});

test('a short line or a heavy hawser retains its round section and its shadows', () => {
  for (const [run, r] of [[2, .012], [16, .04]]) {
    const k = new Kit();
    k.sag([0, 0, 0], [0, 0, run], .2, r);
    const m = combed(k.build());
    assert.equal(m.wire, undefined);
    assert.equal(m.edge!.some(x => x !== 0), false);
  }
});

test('just one short run of triangles still gets the span material, and a nearby sign keeps its paint', () => {
  const k = new Kit();
  k.sag([0, 4, 0], [0, 4, 6], .3, .012, 4, 3);
  k.near(b => b.tri([0, 1, 0], [.2, 1, 0], [0, 1.1, 0]));
  const m = combed(k.build()), paint = new ShaderMaterial(), group = standing(m, paint);
  const lines = group.getObjectByName('wires') as Mesh, sign = group.getObjectByName('fine') as Mesh;
  assert.ok(lines && sign);
  assert.notEqual(lines.material, paint);
  assert.equal(sign.material, paint);
  assert.equal(lines.geometry.drawRange.count, 72);
  assert.deepEqual(sign.geometry.drawRange, { start: 72, count: 3 });
});
