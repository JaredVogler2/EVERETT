import assert from 'node:assert/strict';
import test from 'node:test';
import { Matrix4, PerspectiveCamera, ShaderMaterial, Vector3 } from 'three';
import { LAND } from '../src/core/places.ts';
import { RunningGear } from '../src/play/freight.ts';
import { yardPier } from '../src/render/pieces/pier.ts';

test('Kit can watch the train without losing sight of Jo on a narrow screen', () => {
  const p = yardPier(), [x,,z] = p.marks['crossing.kit'].at, [jx,,jz] = p.marks['crossing.jo'].at;
  const [u,,v] = p.anchors['crossing.glance'];
  const bearing = Math.atan2(u - x, v - z), direction = Math.atan2(jx - x, jz - z);
  const half = Math.atan(Math.tan(40 * Math.PI / 180) * 320 / 844);
  assert.ok(Math.abs(direction - bearing) + Math.atan(.1 / Math.hypot(jx - x, jz - z)) < half);
  assert.ok(Math.hypot(jx - x, jz - z) > 1.5);
  assert.ok(jx <= LAND.track - 2.45, 'Jo stays back from the side of the train');
});

test('looking at the boxcar door and turning away does not draw the wheels', () => {
  const gear = new RunningGear(new ShaderMaterial()), cam = new PerspectiveCamera(70, 390 / 844, .1, 60);
  const car = { kind: 'boxcar' as const, z: 0, n: 8 };
  cam.position.set(LAND.track - 3.5, LAND.bankTop + 1.6, 0);
  const look = (x: number, z: number) => {
    cam.lookAt(x, LAND.bankTop + .5, z);
    cam.updateMatrixWorld();
    gear.update([car], [{ visible: true }], cam.position, cam);
    assert.equal(gear.wheels.count, 2 * gear.trucks.count);
    assert.equal(gear.wheels.visible, gear.trucks.count > 0);
    return gear.trucks.count;
  };
  assert.equal(look(LAND.track, 0), 0);
  assert.equal(look(LAND.track, 4.5), 1);
  assert.equal(look(LAND.track, -4.5), 1);
  assert.equal(look(LAND.track - 8, 0), 0);
  cam.aspect = 16 / 9;
  cam.updateProjectionMatrix();
  assert.equal(look(LAND.track, 0), 2);
});

test('inspection marks roll with the wheel even if the car changes slots', () => {
  const gear = new RunningGear(new ShaderMaterial()), p = new Vector3(LAND.track - 3.5, 3.75, 0);
  const car = { kind: 'boxcar' as const, z: 1.6, n: 7 }, on = { visible: true }, off = { visible: false };
  gear.update([car], [on], p);
  assert.equal(gear.trucks.count, 2);
  assert.equal(gear.wheels.count, 4);
  const before = new Matrix4(), after = new Matrix4();
  gear.wheels.getMatrixAt(0, before);
  const centre = new Vector3().setFromMatrixPosition(before);
  assert.ok(centre.distanceTo(new Vector3(LAND.track, LAND.bankTop + .44, car.z - 4.5 - .84)) < .00001);
  const mark = new Vector3(centre.x, centre.y - .42, centre.z).applyMatrix4(before.clone().invert());
  const other = { ...car, n: 8, z: 14.6 + car.z };
  car.z += .42 * Math.PI / 2;
  gear.update([other, car], [off, on], p);
  gear.wheels.getMatrixAt(0, after);
  const to = mark.clone().applyMatrix4(after);
  assert.ok(to.distanceTo(new Vector3(centre.x, centre.y, centre.z + .42 * (Math.PI / 2 - 1))) < .00001,
    'a quarter turn carries the bottom of the wheel to the back');
  car.z -= .42 * Math.PI;
  gear.update([car], [on], p);
  gear.wheels.getMatrixAt(0, after);
  assert.ok(mark.applyMatrix4(after).distanceTo(new Vector3(centre.x, centre.y, centre.z - .42 * (Math.PI / 2 - 1))) < .00001,
    'backing across the same rail carries it through the bottom and up the other side');
  gear.update([car], [on], new Vector3(-150, 3, 0));
  assert.equal(gear.wheels.visible, false);
  assert.equal(gear.trucks.visible, false);
  gear.update([], [], p);
  assert.equal(gear.wheels.count, 0);
  assert.equal(gear.trucks.count, 0);
});
