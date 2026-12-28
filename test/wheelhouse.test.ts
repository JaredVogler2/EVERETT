import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { Eye } from '../src/play/eye.ts';
import { deck, Ground } from '../src/play/ground.ts';
import { CORD, HELM, PULL } from '../src/play/layout.ts';
import { crosses, place, type Block, type Rect } from '../src/play/labels.ts';
import { Body, type TownSet } from '../src/play/set.ts';
import { ferryHouse } from '../src/render/pieces/ferry.ts';
import { PROPS } from '../src/render/props/index.ts';
import { wheelhouse } from '../src/render/pieces/wheelhouse.ts';

const house = wheelhouse();

test('the sock pointer ends on wool, above the ledge and between cuff and toe at either distance', () => {
  for (const far of [false, true]) {
    const m = PROPS.sock({down:true, far}), {wool, grip, toe} = m.anchors;
    assert.ok(wool[1] > grip[1] && wool[1] > .01);
    assert.ok(wool[2] > grip[2] && wool[2] < toe[2]);
    const p = m.position;
    let nearest = Infinity;
    for (let i = 0; i < p.length; i += 3) {
      nearest = Math.min(nearest, Math.hypot(p[i]-wool[0], p[i+1]-wool[1], p[i+2]-wool[2]));
    }
    assert.ok(nearest < .01);
  }
});

test('the first portrait makes room for the tapping hands and the red grip on the opposite side', () => {
  const body = new Body('ferry'), mark = house.marks['ferry.nell'];
  const set = { land: body, now: { place: 'ferry', year: 0 } } as TownSet;
  const rail = new Vector3(...ferryHouse().anchors['ferry.dellRail']);
  for (const [w, h] of [[390, 844], [320, 568], [430, 932], [844, 390], [1440, 900]]) {
    const lens = new PerspectiveCamera(58, w / h, .03, 600), eye = new Eye(lens, set);
    const from = new Vector3(...house.anchors.eye), first = new Vector3(...house.anchors['ferry.first']);
    const grip = new Vector3(...house.anchors['ferry.cord']);
    const at = { ...mark, body, stand: true, at: new Vector3(...mark.at) };
    // On a fresh entry the previous body is standing. A return to
    // the same question can start from the helm itself.
    const aim = eye.include(from, first.clone(), grip, .245, 'helm');
    eye.settle(at, 'helm', aim); lens.updateMatrixWorld();
    assert.deepEqual(eye.include(from, first.clone(), grip, .245), aim);
    if (h > 800 && h > w) assert.ok(lens.fov > 87 && lens.fov <= 90);
    if (w > h) assert.equal(lens.fov, 58);
    const pull = grip.clone().project(lens);
    assert.ok(pull.x > -.8 && pull.x < 0 && Math.abs(pull.y) < .2);
    for (const shift of [-.16, .16]) {
      const palm = rail.clone(); palm.z += shift; palm.project(lens);
      assert.ok(palm.x > pull.x + .3 && Math.abs(palm.x) < .91 && Math.abs(palm.y) < .5,
        `${w}×${h} hand at ${palm.x},${palm.y}`);
    }
    set.now.year = 5;
    eye.settle(at, 'helm', aim);
    assert.ok(lens.fov <= 80, 'keep the later crossings at their usual lens');
    set.now.year = 0;
  }
});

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

test('the long question to Dell leaves both red ends of the handle clear on the portrait boat', () => {
  const lens = new PerspectiveCamera(80, 390 / 844), eye = new Eye(lens, {} as TownSet);
  const from = lens.position.set(...house.anchors.eye);
  const first = new Vector3(...house.anchors['ferry.first']), grip = new Vector3(...house.anchors['ferry.cord']);
  lens.lookAt(eye.include(from, first, grip, .245));
  lens.updateMatrixWorld(); lens.updateProjectionMatrix();
  const at = (m: number) => {
    const pos = new Vector3(...CORD); pos.y -= m;
    const r = 422 * PULL.clear / (pos.distanceTo(from) * Math.tan(lens.fov * Math.PI / 360));
    const {x,y} = pos.project(lens);
    return {x: (1+x)*195, y: (1-y)*422, r};
  };
  const pull = [PULL.top, PULL.waist, PULL.foot].map(at);
  // Widths and heights of the two-line labels and actual edge buttons
  // in the 390 by 844 capture, including the minutes on each.
  const words: Block[] = [
    {x:336, y:470, w:248, h:52, rx:50, ry:77, was:null},
    {x:242, y:559, w:213, h:44, rx:110, ry:50, was:null},
    {...pull[1], w:249, h:52, rx:61, ry:234, was:null},
  ];
  const fixed: Rect[] = [{x:328,y:0,w:62,h:62}, {x:0,y:630,w:133,h:88}, {x:270,y:674,w:120,h:44}];
  const avoid = [{x:114,y:245,r:48}, {x:337,y:432,r:32}, ...pull];
  const rects = place(words, {w:390,h:844,head:8,foot:118}, fixed, avoid, [{x:286,y:401,w:100,h:195}], true);
  for (const rect of rects) {
    for (const dot of pull) {
      const dx = Math.max(rect.x - dot.x, 0, dot.x - rect.x - rect.w);
      const dy = Math.max(rect.y - dot.y, 0, dot.y - rect.y - rect.h);
      assert.ok(Math.hypot(dx, dy) >= dot.r, JSON.stringify([dot, rect]));
    }
    assert.ok(rect.line);
    for (const other of [...rects, ...fixed]) if (other !== rect) assert.ok(!crosses(rect.line, other));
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
