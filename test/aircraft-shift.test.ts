import assert from 'node:assert/strict';
import { test } from 'node:test';
import { craftIsland, craftYellow } from '../src/render/pieces/yard/craft.ts';
import { hangarBays } from '../src/render/pieces/yard/bays.ts';
import { floatplaneProp } from '../src/render/pieces/yard/plane.ts';
import { CRAFT } from '../src/render/pieces/yard/plan.ts';

test('both planes have engines and blades before the shift, both lose the red sleeve only on clearance', () => {
  for (const [name, draw] of [['bay1', craftYellow], ['bay2', craftIsland]] as const) {
    const noon = { year: 18, bays: 2 }, fitting = draw(noon), signed = draw({ ...noon, done: true });
    const outside = draw({ ...noon, out: true }), empty = draw({ ...noon, bays: 0 });
    const key = name + '.hold';
    const [x, y, z] = fitting.anchors[key];
    const [cx, cy, cz] = CRAFT[name];
    assert.ok(Math.abs(x - cx) < .6 && y > cy + .8 && y < cy + 1.7 && z > cz + 3);
    assert.deepEqual(fitting.anchors[name + '.blade'], signed.anchors[name + '.blade']);
    assert.ok(!signed.anchors[key] && !outside.anchors[key] && !empty.anchors[key]);
    assert.ok(outside.anchors[name + '.blade'][0] > -265);
    assert.ok(!empty.anchors[name + '.blade']);
    assert.ok(!draw({ year: 9, bays: 2 }).anchors[key]);
  }
});

test('the hold stays on the lower blade when the engine is turned', () => {
  for (const turn of [0, .3, .6, 1.7, Math.PI]) {
    const bare = floatplaneProp({ turn }), held = floatplaneProp({ turn, hold: true });
    assert.ok(held.index.length > bare.index.length);
    assert.ok((held.index.length - bare.index.length) / 3 < 200);
    const [, y, z] = held.anchors['prop.hold'], [, endY, endZ] = held.anchors['prop.tip'];
    assert.ok(Math.abs(y * endZ - endY * z) < .0001);
    assert.ok(y * endY + z * endZ < 0);
  }
});

test('the engine gantry moves clear of the yellow plane for the fair', () => {
  const spot = (year: number) => hangarBays({ year, bays: 2 }).anchors['floor.hoist'];
  assert.equal(spot(9)[0], CRAFT.bay1[0]);
  assert.ok(spot(18)[0] - CRAFT.bay1[0] > 4);
});
