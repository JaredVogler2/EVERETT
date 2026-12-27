import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { Eye } from '../src/play/eye.ts';
import { deck, Ground } from '../src/play/ground.ts';
import { HELM } from '../src/play/layout.ts';
import type { TownSet } from '../src/play/set.ts';
import { wheelhouse } from '../src/render/pieces/wheelhouse.ts';

const house = wheelhouse();

test('the opening keeps the grip in reach of the frame without changing the wide shot', () => {
  const lens = new PerspectiveCamera(), eye = new Eye(lens, {} as TownSet);
  const from = new Vector3(...house.anchors.eye);
  const aim = new Vector3(...house.anchors['ferry.first']);
  const grip = new Vector3(...house.anchors['ferry.cord']);
  for (const [w, h] of [[390, 844], [320, 568], [430, 932], [768, 1024], [844, 390], [1440, 900]]) {
    lens.aspect = w / h;
    const to = eye.include(from, aim.clone(), grip, .245);
    assert.equal(to.y, aim.y);
    if (w > h) assert.deepEqual(to, aim);
    assert.ok(Math.abs(from.distanceTo(aim) - from.distanceTo(to)) < 1e-9);
    lens.position.copy(from);
    lens.fov = Math.min(80, Math.max(eye.fov, 360 / Math.PI * Math.atan(Math.tan(24.5 * Math.PI / 180) / lens.aspect)));
    lens.lookAt(to);
    lens.updateMatrixWorld();
    lens.updateProjectionMatrix();
    const {x, y} = grip.clone().project(lens);
    assert.ok(x < 0 && x > -.79 && Math.abs(y) < .2, `${w}×${h} grip projected to ${x},${y}`);
  }
});

test('on the noon boat Nell can speak to Gus at the stool without turning past her shoulder', () => {
  const ground = new Ground(), boat = deck('ferry');
  boat.floors = house.floors; boat.solids = house.solids; ground.add(boat);
  const [x, y, z] = house.marks['ferry.stoolSide'].at;
  assert.notEqual(ground.open(x, z, y), null);
  const [u, , v] = house.marks['ferry.stool'].at;
  assert.ok(Math.hypot(x - u, z - v) < .5, 'Gus should only step back to sit');
  for (const [a, b] of [[x, z], [u, v]]) {
    const forward = a - (HELM[0] - .54), across = Math.abs(b - HELM[2]);
    assert.ok(Math.hypot(forward, across) >= .6);
    assert.ok(Math.atan2(across, forward) < Math.PI * .47);
  }
});
