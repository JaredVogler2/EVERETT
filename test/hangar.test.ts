// Stand where a returning player sees the river side of the works.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PIECES } from '../src/render/pieces/index.ts';
import { apronGrowth } from '../src/render/pieces/yard/gone.ts';
import { H, Y, STEP } from '../src/render/pieces/yard/plan.ts';
import { Ground, deck } from '../src/play/ground.ts';
import { M, type Mesh } from '../src/render/kit.ts';

function wall(m: Mesh) {
  const used = new Set(m.index), p = m.position;
  const samples: number[][] = [];
  for (const i of used) {
    const x = p[3 * i] - H.x1, y = p[3 * i + 1] - Y, z = p[3 * i + 2];
    if (x > .06 && y < 2.4 && z > -5 && z < 6) samples.push([x, y, z, m.aux[4 * i] % 16]);
  }
  return (x: number, y: number, z: number, r: number, material: number = M.metal) =>
    samples.some(([a, b, c, id]) => id === material && Math.hypot(a - x, b - y, c - z) < r);
}

test('the pails hang by both ears from three hooks and the hose runs down to the apron', () => {
  const cut = PIECES.hangar({}), at = wall(cut);
  for (const z of [.7, 1.2, 1.7]) {
    assert.ok(at(.2, 1.34, z, .04), 'hook at ' + z);
    for (const side of [-1, 1]) {
      assert.ok(at(.2, 1.12, z + side * .15, .034), 'ear at ' + z);
      assert.ok(at(.2, 1.25, z + side * .13, .04), 'wire at ' + z);
    }
  }
  assert.ok(at(.254, 1.08, -.4, .06, M.brass), 'reel hub');
  assert.ok(at(.178, 1.08, -.73, .04, M.cloth), 'hose');
  assert.ok(at(.17, 0, -.4, .065), 'supply foot');
  // Both shoulders have to clear the gear, even on a diagonal.
  const g = new Ground(), d = deck('land');
  d.solids.push(...cut.solids);
  d.floors.push({ x: H.x1 + 1, y: Y, z: 0, w: 4, d: 10, ry: 0 });
  g.add(d);
  for (const z of [-.4, .7, 1.2, 1.7]) {
    assert.equal(g.open(H.x1 + .43, z, Y), null);
    assert.equal(g.open(H.x1 + .8, z, Y), Y);
  }
});

test('the supply goes behind the hose at the foot of the reel', () => {
  const m = PIECES.hangar({}), p = m.position;
  // Slice the drawn triangles through the bottom turn. The pipe
  // cannot pass in front of or through the cloth on the way to the hub.
  const section: number[] = [];
  for (let i = 0; i < m.index.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = m.index[i + j], b = m.index[i + (j + 1) % 3];
    if (m.aux[4 * a] % 16 !== M.metal) continue;
    const y = p[3 * a + 1], h = p[3 * b + 1];
    if (h <= y || y > Y + .82 || h < Y + .82) continue;
    const t = (Y + .82 - y) / (h - y);
    const point = (d: number) => p[3 * a + d] * (1 - t) + t * p[3 * b + d];
    if (Math.abs(point(2) + .4) < .05 && point(0) > H.x1 + .04) section.push(point(0) - H.x1);
  }
  assert.ok(section.length);
  assert.ok(Math.max(...section) < .15, 'supply comes through to ' + Math.max(...section));
});

test('the fittings survive a closure, the sand and hose come down, and both seats stay put', () => {
  const open = PIECES.hangar({}), closed = PIECES.hangar({ sign: 'closed', since: 13 }), at = wall(closed);
  for (const z of [.7, 1.2, 1.7]) {
    assert.ok(at(.2, 1.34, z, .04), 'empty hook');
    assert.ok(!at(.2, 1.12, z + .15, .034), 'pails put away');
  }
  assert.ok(!at(.254, 1.08, -.4, .06, M.brass));
  assert.ok(!at(.178, 1.08, -.73, .04, M.cloth));
  for (const id of ['works.bench0', 'works.bench1']) {
    assert.deepEqual(open.marks[id], closed.marks[id]);
    const { h, pose, at: [x, y] } = open.marks[id];
    assert.equal(pose, 'sit');
    assert.equal(h, .47);
    assert.ok(Math.abs(x - H.x1 - .58) < .001 && Math.abs(y - Y) < .001);
  }
});

test('all six shoes and the doorstep meet the uneven apron with shade directly below', () => {
  const m = PIECES.hangar({}), g = PIECES.yardGround({});
  const apron = Array.from(new Set(g.index)).filter(i =>
    g.position[3 * i] >= H.x1 && g.position[3 * i] <= H.x1 + 2 &&
    Math.abs(g.position[3 * i + 1] - Y) < .011 && g.aux[4 * i] % 16 === M.ground);
  function under(x: number, z: number) {
    const i = apron.find(v => Math.hypot(g.position[v * 3] - H.x1 - x, g.position[v * 3 + 2] - z) < .004);
    assert.ok(i !== undefined, 'missing apron point at ' + x + ', ' + z);
    return g.color[i * 4 + 3];
  }
  for (const z of [-4.65, -3.6, -2.55]) for (const x of [.273, .567]) {
    const shoes = Array.from(new Set(m.index)).filter(i => {
      const p = m.position;
      return Math.abs(p[3 * i] - H.x1 - x) < .052 && Math.abs(p[3 * i + 2] - z) < .052 && m.aux[4 * i] % 16 === M.metal;
    });
    assert.ok(shoes.some(i => m.position[i * 3 + 1] < Y - .01), 'daylight under the shoe at ' + z);
    assert.ok(under(x, z) < 130);
    assert.ok(under(1.2, z) > 246);
  }
  assert.ok(under(.71, 5.1) < 155);
  assert.ok(under(1.2, 5.1) > 246);
});

test('grass keeps its roots at the curb and in the real slab joints as the works ages', () => {
  const early = apronGrowth(1), late = apronGrowth(12);
  assert.ok(early.length >= 40 && late.length >= early.length * 2);
  const off = (a: number, step: number) => Math.abs(a - step * Math.round(a / step));
  const loose = late.filter(({ x, z }) => Math.min(
    Math.abs(x - H.x1 - .15), off(x - H.x1, 20.6 / 7), off(z + 34, 74 / 24)) > .012);
  assert.equal(loose.length, 0, `${loose.length} tufts growing out of solid slabs`);
  for (const { x, z } of late) {
    assert.ok(x > H.x1 && x < -255);
    assert.ok(x - H.x1 > STEP.toe || Math.abs(z - STEP.z) > STEP.half, 'growing through the step');
    assert.ok(Math.abs(z - (x < -266 ? 2.6 : 0)) > 1.5, 'route to the hangar');
  }
  for (const p of early) assert.ok(late.some(q => p.x === q.x && p.z === q.z && q.h >= p.h), 'the weeds moved');
});
