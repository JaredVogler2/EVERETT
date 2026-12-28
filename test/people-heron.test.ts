import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, Vector3 } from 'three';
import { contestBird, fair, fairCrank } from '../src/render/pieces/landing/fair.ts';
import { Theatre } from './theatre.ts';

test('the heron strikes the worn spot on the board without passing through it', async () => {
  const set = new Theatre({ fair, fairCrank, fairHeron: contestBird }).set;
  await set.scene('fair', 18, [['fair', { stage: 'during' }]]);
  const board = set.where('fair.board').at, bill = set.moving.bill;
  const forward = board.clone().sub(set.where('fair.stand').at).normalize();
  bill.root.updateWorldMatrix(true, true);
  const v = new Vector3(), tip = new Vector3();
  let previous = Infinity, swing = 0;
  assert.equal(bill.root.children.length, 7);
  for (const page of bill.root.children) {
    assert.ok(page instanceof Mesh);
    const points = page.geometry.getAttribute('position');
    // Take the underside of the last centimetre of the bill. Further
    // back the cable can be below the bill while the head is still up.
    let front = -Infinity;
    for (let i = 0; i < points.count; i++) {
      v.fromBufferAttribute(points, i).applyMatrix4(page.matrixWorld).sub(board);
      front = Math.max(front, v.dot(forward));
    }
    tip.set(0, Infinity, 0);
    for (let i = 0; i < points.count; i++) {
      v.fromBufferAttribute(points, i).applyMatrix4(page.matrixWorld).sub(board);
      if (v.dot(forward) > front - .01 && v.y < tip.y) tip.copy(v);
    }
    assert.ok(tip.y < previous, 'the beak backed up on the way down');
    assert.ok(tip.y >= 0, 'the beak went through the board by ' + -tip.y);
    if (tip.y < .5) swing = Math.max(swing, Math.hypot(tip.x, tip.z));
    previous = tip.y;
  }
  // The little dish is 60 mm wide and sits 1.5 mm proud of the wood.
  assert.ok(Math.hypot(tip.x, tip.z) < .005 && Math.abs(tip.y - .0015) < .0005, 'missed the dish');
  assert.ok(swing > .15, 'the neck telescoped instead of swinging');
});
