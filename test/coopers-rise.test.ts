import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TWICE } from '../src/content/came.ts';
import { SPOTS } from '../src/content/loom.ts';
import { DRAWN } from '../src/core/town/lots.ts';
import { deck, Ground } from '../src/play/ground.ts';
import { LOOSE, shotOf } from '../src/play/shots.ts';
import { kept, type Walls } from '../src/play/walls.ts';
import { Kit, type Mesh, type V3 } from '../src/render/kit.ts';
import { keptAt } from '../src/render/pieces/kept.ts';
import { riseGardens } from '../src/render/pieces/rise/gardens.ts';
import { lot, OAK } from '../src/render/pieces/rise/plan.ts';
import { riseStreet } from '../src/render/pieces/rise/rise.ts';

const byDoor = (w: Walls) => riseGardens(new Map(kept(w)).get('rise.gardens'));
const way = (...pieces: Mesh[]) => {
  const g = new Ground(), d = deck('land');
  for (const p of pieces) { d.floors.push(...p.floors); d.solids.push(...p.solids); }
  g.add(d); return g;
};

test('the two houses by the oak have their own numbers on the hill and across the river', () => {
  assert.equal(DRAWN.oak, 14);
  assert.equal(DRAWN.hens, 9);
  assert.ok(TWICE.some(t => t.place === 'home:14' && t.what === 'ramp'));
  assert.ok(SPOTS.includes('home:14') && LOOSE.rise.includes('home:14'));
  assert.equal(shotOf('home:14', 'riseMid').id, 'oak');
  const walls: Walls = { oak: { u: 'empty', a: [['ramp', 6]] }, hens: { c: 'sage' }, 'riseMid.0': { c: 'rose' }, 'riseMid.1': { d: 1 } };
  const parts = new Map(kept(walls));
  for (const name of ['rise.gardens', 'riseFar']) {
    for (const [id, h] of Object.entries(walls)) assert.deepEqual(keptAt(parts.get(name), id), h, name + ' ' + id);
  }
  assert.equal(keptAt(parts.get('rise.hill'), 'oak'), null);
});

test('the same threshold at 73 can be reached by the steps or the recorded ramp', () => {
  const street = riseStreet(), ground = lot('oak').y;
  const ramp = byDoor({ oak: { u: 'empty', a: [['ramp', 6]] } });
  const stairs = byDoor({ oak: { u: 'empty' }, hens: { a: [['ramp', 6]] } });
  const grade = (cut: Mesh) => cut.floors.filter(f => f.x > 290 && f.x < 297 && f.z > 3 && f.z < 6 && f.y1 !== undefined);
  assert.equal(grade(ramp).length, 1);
  assert.equal(grade(stairs).length, 0, 'the house across the street has the ramp');
  const [r] = grade(ramp);
  assert.ok(Math.abs(Math.abs(r.y1! - r.y) / r.w - 1 / 12) < .00001);
  assert.ok(stairs.floors.some(f => f.z < -14 && f.z > -16 && f.y1 !== undefined));
  const from: V3 = [294.4, ground, -1.55], gate: V3 = [294.4, ground, .52], turn: V3 = [295.64, ground, 3.6], toe: V3 = [295.64, ground, 5.24];
  const top: V3 = [OAK.door, ground + OAK.step, 5.24], first: V3 = [OAK.door, ground, 4.31];
  for (const [cut, route] of [[ramp, [from, gate, turn, toe, top]], [stairs, [from, gate, first, top]]] as const) {
    const g = way(street, cut);
    assert.ok(Math.abs(g.open(top[0], top[2], top[1])! - top[1]) < .001);
    for (const [i, b] of route.entries()) if (i > 0) {
      const a = route[i - 1];
      assert.ok(g.clearWay(a, b) && g.clearWay(b, a), 'no way between ' + a + ' and ' + b);
    }
    assert.equal(g.open(OAK.door, OAK.z0, top[1]), null, 'the closed door stays closed');
    assert.equal(g.open(292, -.43, ground), null, 'the wall beside the gate is solid');
  }
  const up = way(street, ramp);
  let y = ground;
  for (let n = 0; n <= 60; n++) {
    const x = OAK.door + .695 + r.w * (1 - n / 60);
    const h = up.open(x, 5.24, y);
    assert.ok(h !== null && h >= y - .00001 && h - y < .005, `step at ${x} from ${y} to ${h}`);
    y = h;
  }
  assert.ok(Math.abs(y - top[1]) < .001);
  assert.equal(up.open(293, 4.69, ground), null, 'the front rail cannot be walked through');
});

test('work on one house leaves the next garden alone, even when an asset cannot be built', () => {
  const a = new Kit(123), b = new Kit(123);
  a.seeded(4411, k => k.box(1, 1, 1, 0, 0, 0));
  assert.equal(a.rand(), b.rand());
  assert.throws(() => a.seeded(7311, k => { k.rand(); throw Error('bad cut'); }), /bad cut/);
  assert.equal(a.rand(), b.rand());
});
