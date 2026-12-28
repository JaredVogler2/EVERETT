// The player moves through the same gate as the cast. Use real strides
// and a live Eye, no renderer and no path supplied by an evening scene.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera } from 'three';
import { dress, LAYOUT } from '../src/play/layout.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { Eye } from '../src/play/eye.ts';
import { Ground, inward } from '../src/play/ground.ts';
import { BERTH, plank, updateGangway } from '../src/play/ride.ts';
import { Body, type TownSet } from '../src/play/set.ts';
import type { V3 } from '../src/render/kit.ts';

function rig() {
  const land = new Body('land'), ferry = new Body('ferry'), ground = new Ground();
  const board = ground.add(plank('west')), { x, y } = board;
  land.deck.floors.push({ x, z: 0, w: 8, d: 5.2, y: y + .05, ry: 0 });
  ferry.deck.floors.push({ x: 0, z: 0, w: 8, d: 5.7, y: 1.58, ry: 0 });
  Object.assign(ferry.deck, BERTH.ferry.west);
  ground.add(land.deck); ground.add(ferry.deck);
  updateGangway(board, ferry.deck, false, 0);
  const set: Pick<TownSet, 'land' | 'bodies' | 'ground' | 'now'> = {
    land, bodies: { land, ferry }, ground, now: { place: 'pier', area: 'yard', way: '', year: 0, low: false },
  };
  const eye = new Eye(new PerspectiveCamera(), set as TownSet), neighbours: V3[] = [];
  eye.neighbours = () => neighbours;
  eye.still = true;
  eye.feet.set(x, y + .05, 1);
  const tick = (dt = 1 / 30) => { eye.update(dt, 0); return eye.world(); };
  const finish = (dt?: number) => {
    for (let i = 0; i < 300 && eye.travelling; i++) tick(dt);
    assert.equal(eye.travelling, false);
    return eye.world();
  };
  return { x, eye, neighbours, tick, finish, land, board, ferry, ground };
}

test('walking stops at the collector, even at a sprint, but Kit can step away and board when he moves', () => {
  for (const step of [.056, .37, 1.48]) {
    const { x, eye, neighbours, land, ferry } = rig();
    neighbours.push([x, 3.14, 4.5]);
    for (let i = 0; i < 80; i++) eye.step(step, 0);
    assert.ok(eye.world().z >= 3.88 && eye.world().z <= 4.02, String(eye.world().z));
    assert.equal(eye.body, land);
    assert.ok(eye.step(-.24, 0));
    neighbours[0][0] += 1;
    assert.ok(eye.step(1, 0));
    assert.equal(eye.body, ferry);
    assert.ok(Math.abs(eye.world().y - 1.58) < .001);
  }
});

test('a tap can walk around a neighbour in the square, without cutting through their head', () => {
  const { x, eye, neighbours, tick } = rig();
  eye.feet.set(x - 2, 1.95, 0);
  neighbours.push([x, 3.5, 0]);
  assert.ok(eye.walkTo([x + 2, 1.95, 0]));
  for (let n = 0; eye.travelling && n < 100; n++) {
    const p = tick(.05);
    assert.ok(Math.hypot(p.x - x, p.z) >= .48);
  }
  assert.ok(Math.abs(eye.world().x - x - 2) < .05);
  assert.ok(eye.free);
});

function landing() {
  const land = new Body('land'), ferry = new Body('ferry'), ground = new Ground();
  for (const body of [land, ferry]) {
    const parts = LAYOUT.filter(e => body === land ? e.piece === 'yardPier' : e.area === 'ferry')
      .map(entry => ({ entry, cut: PIECES[entry.piece](entry.opt) }));
    dress(body.deck, parts);
    if (body === ferry) Object.assign(body.deck, BERTH.ferry.west);
    ground.add(body.deck);
  }
  const ramp = ground.add(plank('west'));
  updateGangway(ramp, ferry.deck, false, 0);
  const set: Pick<TownSet, 'land' | 'bodies' | 'ground' | 'now'> = {
    land, bodies: { land, ferry }, ground, now: { place: 'pier', area: 'yard', way: '', year: 0, low: false },
  };
  return { land, ferry, ground, ramp, set };
}

test('the turn off the ferry keeps a shoulder clear of the collector all the way back to Jo', () => {
  const { land, ferry, ramp, set } = landing();
  const [x, y, z] = land.deck.marks['pier.tolly'].at;
  const target = land.deck.marks['pier.kit'].at;
  // The grid has a bend beside his shoulder on one side of this
  // millimetre, and on the deck side of the hinge on the other.
  for (const dx of [-.06991, -.07012, -.15, 0, .08]) for (const lean of [-.055, 0, .04]) {
    const eye = new Eye(new PerspectiveCamera(), set as TownSet);
    eye.neighbours = () => [[x + lean, y + 1.54, z + .055]];
    eye.body = ferry;
    eye.feet.set(...inward(ferry.deck, ramp.x + dx, 1.557, 5.08002));
    eye.still = true;
    assert.ok(eye.walkTo(target));
    for (let j = 0; j < 120 && eye.travelling; j++) {
      eye.update(1 / 30, j / 30);
      const p = eye.world();
      assert.ok(Math.hypot(p.x - x - lean, p.z - z - .055) >= .48);
    }
    assert.ok(!eye.travelling && eye.body === land);
    const p = eye.world();
    assert.ok(Math.hypot(p.x - target[0], p.z - target[2]) < .12,
      'from ' + dx + ' with lean ' + lean + ' stopped at ' + p.x + ', ' + p.z);
  }
});

test('the whole mouth of the west gangway leads back to the fare, past two people', () => {
  const { land, ferry, ground, ramp, set } = landing();
  const target = land.deck.marks['pier.kit'].at, eye = new Eye(new PerspectiveCamera(), set as TownSet);
  eye.still = true;
  let runs = 0;
  for (const z of [4.86, 5.08, 5.19, 5.48, 6.1, 7.7, 9.25, 12.2]) for (let n = -14; n <= 14; n++) {
    const x = ramp.x + n * .21, y = ground.open(x, z, 1.57);
    if (y === null) continue;
    for (const lean of [-.055, .018]) {
      const heads: V3[] = ['pier.jo', 'pier.tolly'].map(key => {
        const [x, y, z] = land.deck.marks[key].at;
        return [x + lean, y + 1.54, z + .055];
      });
      eye.neighbours = () => heads;
      eye.body = ferry;
      eye.feet.set(...inward(ferry.deck, x, y, z));
      assert.ok(eye.walkTo(target));
      for (let i = 0; i < 400 && eye.travelling; i++) {
        eye.update(1 / 30, i / 30);
        const p = eye.world();
        for (const [a, , b] of heads) assert.ok(Math.hypot(a - p.x, b - p.z) >= .48);
      }
      assert.ok(!eye.travelling && eye.body === land);
      const p = eye.world();
      assert.ok(Math.hypot(p.x - target[0], p.z - target[2]) < .12, 'started at ' + x + ', ' + z);
      runs++;
    }
  }
  assert.ok(runs >= 140, 'only ' + runs + ' starts on open deck');
});

test('on the walk back to the launch, a lean from Jo leaves a way around her', () => {
  const { land, set } = landing();
  const eye = new Eye(new PerspectiveCamera(), set as TownSet);
  eye.still = true;
  const [x, y, z] = land.deck.marks['pier.launchJo'].at, target = land.deck.marks['pier.launchKit'].at;
  const jo: V3 = [x, y + 1.54, z];
  eye.neighbours = () => [jo];
  for (const dt of [1 / 30, 1 / 60, .08]) {
    eye.feet.set(-200.634, 1.95, -2.291);
    jo[2] = z;
    assert.ok(eye.walkTo(target));
    let last = eye.world();
    for (let i = 0; i < 5 / dt && eye.travelling; i++) {
      jo[2] = z + Math.min(.16, i * dt * .2);
      eye.update(dt, i * dt);
      const p = eye.world();
      assert.ok(p.distanceTo(last) <= 2.1 * dt + .001, 'the detour added an extra stride');
      assert.ok(Math.hypot(p.x - jo[0], p.z - jo[2]) >= .48, 'walked through Jo');
      last = p;
    }
    assert.ok(!eye.travelling);
    assert.ok(Math.hypot(last.x - target[0], last.z - target[2]) < .06, 'stopped at ' + last.x + ', ' + last.z);
  }
});

test('tapping somebody stops within speaking distance without searching the whole pier', () => {
  const { x, eye, neighbours, finish, land, ground } = rig();
  eye.feet.set(x - 2, 1.95, 0);
  neighbours.push([x, 3.5, 0]);
  const open = ground.open.bind(ground);
  let samples = 0;
  ground.open = (...args) => { samples++; return open(...args); };
  assert.ok(eye.walkTo([x, 1.95, 0]));
  const p = finish();
  assert.ok(samples < 600, samples + ' floor probes for two metres of open pier');
  assert.equal(eye.body, land);
  assert.ok(x - p.x >= .48 && x - p.x < .75);
  assert.ok(Math.abs(p.z) < .15);
});

test('a tap stops at someone who has stepped into a narrow way and at a lifted ramp', () => {
  for (const dt of [.016, .1, .4]) {
    const { x, eye, neighbours, finish, board, tick } = rig();
    assert.ok(eye.walkTo([x, 1.58, 5.4]));
    tick(.33);
    neighbours.push([x, 3.04, 4.5]);
    const end = finish(dt);
    assert.ok(end.z > 3.88 && end.z <= 4.02, String(end.z));
    neighbours.length = 0;
    assert.ok(eye.walkTo([x, 1.95, 1]));
    assert.ok(Math.abs(finish(dt).z - 1) < .05);
    assert.ok(eye.walkTo([x, 1.58, 5.4]));
    tick(.3);
    board.off = true;
    assert.ok(finish(dt).z <= board.z + .002);
  }
});

test('a tap lands on the right deck and stays there in motion, with upstairs heads out of the way', () => {
  const { x, eye, neighbours, finish, ferry } = rig();
  neighbours.push([x, 5.6, 4.5]);
  assert.ok(eye.walkTo([x, 1.58, 5.4]));
  assert.ok(Math.abs(finish().z - 5.4) < .05);
  assert.equal(eye.body, ferry);
  assert.ok(eye.walkTo([x + 2, 1.58, 5.4]));
  ferry.deck.x += 6;
  const here = finish();
  assert.ok(Math.abs(here.x - x - 8) < .05);
  assert.equal(eye.body, ferry);
  assert.ok(eye.walkTo([here.x - 1, 1.58, 5.4]));
  eye.land();
  assert.equal(finish().x, here.x);
});

test('a standing neighbour can turn toward you without trapping you inside their space', () => {
  const { x, eye, neighbours } = rig();
  neighbours.push([x, 3.47, 1.31]);
  assert.equal(eye.step(.07, 0), false);
  assert.ok(eye.step(-.07, 0));
});

test('inspecting a detail changes the lens, keeps the eye in place and respects reduced motion', () => {
  const { eye, tick } = rig();
  const pos = tick(), wide = eye.camera.fov;
  for (const value of [1, 3, 10]) {
    eye.inspect(value);
    assert.deepEqual(tick().toArray(), pos.toArray());
    assert.ok(Math.abs(eye.camera.fov - wide * .7) < .03);
  }
  eye.inspect(-5); tick();
  assert.ok(Math.abs(eye.camera.fov - wide) < .03);
  eye.still = false;
  eye.inspect(1); tick();
  assert.ok(eye.camera.fov < wide && eye.camera.fov > wide * .8);
  eye.focus(0);
  for (let i = 0; i < 70; i++) tick();
  assert.ok(Math.abs(eye.camera.fov - wide) < .03);
});
