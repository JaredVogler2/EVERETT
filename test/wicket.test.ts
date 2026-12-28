// Compare the drawn leaves with a walk across both tracks. Looking through
// the gap at a low angle misses the little door inside the second leaf.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { LAND } from '../src/core/places.ts';
import { deck, Ground } from '../src/play/ground.ts';
import { LEAF } from '../src/render/pieces/grow.ts';
import { M } from '../src/render/kit.ts';
import { toGeometry } from '../src/render/paint.ts';
import { PIECES, type Options } from '../src/render/pieces/index.ts';
import { H, Y, DOOR } from '../src/render/pieces/yard/plan.ts';

const width = DOOR.z1 - DOOR.z0, mid = DOOR.z1 - width / 2, wicket = mid + width / 8;
function entrance(options: Options) {
  const cut = PIECES.hangar(options), g = new Ground(), d = deck('land');
  d.solids.push(...cut.solids);
  d.floors.push({ x: H.x1, y: Y, z: mid, w: 6, d: width, ry: 0 });
  g.add(d);
  const mesh = new Mesh(toGeometry(cut), new MeshBasicMaterial({ side: DoubleSide }));
  const ray = new Raycaster(new Vector3(), new Vector3(-1, 0, 0), 0, 2.5);
  return {
    walk: (z: number) => g.clearWay([H.x1 + 2, Y, z], [H.x1 - .5, Y, z]),
    wall(z: number, h = 1.25) {
      ray.ray.origin.set(H.x1 + 2, Y + h, z);
      return ray.intersectObject(mesh)[0]?.point.x - H.x1;
    },
    faces(z: number, h: number) {
      ray.ray.origin.set(H.x1 + 2, Y + h, z);
      return ray.intersectObject(mesh).map(hit => hit.point.x - H.x1);
    },
    g,
  };
}

test('the chained works has no walkable slit through the wicket', () => {
  const door = entrance({ sign: 'astley', shut: true, boards: true, since: 3 });
  for (let i = 1; i < 150; i++) {
    const z = DOOR.z0 + i / 10;
    assert.ok(!door.walk(z), 'unlocked at ' + z);
  }
  const stale = entrance({ sign: 'astley', shut: true, boards: true, doors: 1 });
  assert.ok(!stale.walk(mid) && !stale.walk(wicket), 'a stale open position cannot override the chain');
  for (const z of [wicket - .32, wicket, wicket + .32]) {
    const x = door.wall(z);
    assert.ok(x > .42 && x < .57, 'leaf must sit in its frame, x ' + x);
  }
});

test('a loose wicket admits a person and the open leaf still stops a shoulder', () => {
  const door = entrance({ sign: 'astley', shut: true, boards: false });
  for (const z of [wicket - .18, wicket, wicket + .18]) {
    assert.ok(door.walk(z));
    assert.ok(Number.isNaN(door.wall(z)), 'walking through timber at ' + z);
  }
  assert.equal(door.g.open(H.x1 + 1.22, wicket + .5, Y), null);
  assert.ok(!door.walk(mid));
});

test('a working bay leaves a clear run across both rails', () => {
  const door = entrance({ sign: 'cooperative', bays: 3 });
  for (const z of [mid - 5, mid, wicket, mid + 5]) {
    assert.ok(door.walk(z));
    assert.ok(Number.isNaN(door.wall(z)));
  }
});

function outerGate(options: Options) {
  const g = new Ground(), d = deck('land');
  d.solids.push(...PIECES.yardGate(options).solids);
  d.floors.push({ x: LAND.gate, y: Y, z: 0, w: 8, d: 14, ry: 0 });
  g.add(d);
  return {
    walk: (z: number) => g.clearWay([LAND.gate + 1, Y, z], [LAND.gate - 2, Y, z]),
    g,
  };
}

test('the small gate and the lorry gates agree with a closure', () => {
  const overrides: Options[] = [{}, { open: 1 }];
  for (const extra of overrides) {
    const door = outerGate({ sign: 'astley', shut: true, boards: true, ...extra });
    for (let i = -50; i <= 40; i++) assert.ok(!door.walk(i / 10), 'walked through the gate at ' + i / 10);
  }
});

test('opening the small gate clears the way but the swinging leaf still occupies the yard', () => {
  const door = outerGate({ sign: 'cooperative', bays: 3 });
  for (const z of [-4.04, 0]) assert.ok(door.walk(z), 'footway blocked at ' + z);
  assert.equal(door.g.open(LAND.gate - .52, -4.55, Y), null);
});

test('both padlocks hang on a shackle and the last link on each side reaches a grab iron', () => {
  const closed = { sign: 'astley', boards: true, shut: true };
  for (const [piece, x, h, z] of [['hangar', H.x1 + .4, Y + 1.25, mid], ['yardGate', LAND.gate - .02, Y + 1.16, 0]] as const) {
    const m = PIECES[piece](closed), p = m.position;
    const section: number[][] = [];
    for (const i of new Set(m.index)) {
      const a = p[3 * i] - x, b = p[3 * i + 1] - h, c = p[3 * i + 2] - z;
      if (a > .021 && a < .2 && Math.abs(b) < .38 && Math.abs(c) < .33) section.push([a, b, c, m.aux[4 * i] % 16]);
    }
    const near = (depth: number, dy: number, dz: number, material: number, r: number) =>
      section.some(([a, b, c, id]) => id === material && Math.hypot(a - depth, b - dy, c - dz) < r);
    for (const side of [-1, 1]) {
      assert.ok(near(.14, -.195, side * .25, M.metal, .037), piece + ' grab');
      assert.ok(near(.091, -.015, side * .25, M.metal, .024), piece + ' ring around grip');
      assert.ok(near(.095, -.076, side * .115, M.metal, .023), piece + ' chain');
    }
    assert.ok(near(.1, -.13, 0, M.metal, .023), piece + ' shackle');
    assert.ok(near(.1, -.17, 0, M.brass, .052), piece + ' lock');
  }
});

test('the meeting stiles and rails put one coat of white paint under the chain', () => {
  const door = entrance({ sign: 'astley', boards: true, shut: true });
  for (const [z, y] of [[mid + .013, .715], [mid - .019, 1.873], [mid + .096, 2.172], [mid - .105, .142]]) {
    const hits = door.faces(z, y);
    const front = hits.filter(x => x > .43 && x < .49);
    assert.ok(front.length, 'daylight in the join at ' + [z, y]);
    for (let i = 1; i < front.length; i++) assert.ok(front[i - 1] - front[i] > .001,
      'coincident paint at ' + [z, y] + ' on ' + front);
  }
});

test('an open wicket leaves room for shoes below the bottom rail', () => {
  const door = entrance({ sign: 'astley', shut: true, boards: false });
  for (const z of [wicket, wicket - .3, wicket + .3]) {
    assert.ok(Number.isNaN(door.wall(z, .17)), 'timber across both ankles at ' + z);
  }
});

test('every low tuft along the works fence is rooted in a concrete joint', () => {
  const gates: Options[] = [{ sign: 'works' }, { sign: 'astley', boards: true, shut: true, since: 13 }];
  for (const opt of gates) {
    const { position: p, aux, uv } = PIECES.yardGate(opt);
    const off = (a: number, step: number) => Math.abs(a - step * Math.round(a / step));
    let n = 0, loose = 0;
    // Each tuft has a pair of vertices at the foot of its upright blade.
    // Ignore the plants in the old float and the bare earth to the north.
    for (let i = 0; i < p.length / 3 - 3; i++) {
      if (aux[4 * i] !== M.leaf + 16 * LEAF.weed || p[3 * i + 1] > Y) continue;
      if (uv[i * 2 + 1] > .03 || uv[i * 2 + 3] > .03 || uv[i * 2 + 5] < .99 || uv[i * 2 + 7] < .99) continue;
      const x = (p[i * 3] + p[i * 3 + 3]) / 2, z = (p[i * 3 + 2] + p[i * 3 + 5]) / 2;
      if (z < -34 || z > 40) continue;
      if (Math.min(off(x + 272, 20.6 / 7), off(z + 34, 74 / 24)) > .012) loose++;
      n++;
    }
    assert.ok(n > (opt.shut ? 140 : 30), 'lost the weeds at the gate');
    assert.equal(loose, 0, loose + ' of ' + n + ' blades on unbroken concrete');
  }
});

test('both bolts on the closed notice go through timber behind it', () => {
  const gate = PIECES.yardGate({ sign: 'astley', boards: true, shut: true, since: 3 });
  const mesh = new Mesh(toGeometry(gate), new MeshBasicMaterial({ side: DoubleSide }));
  const p = gate.position;
  for (const side of [-1, 1]) {
    const heads = Array.from(new Set(gate.index)).filter(i =>
      gate.aux[i * 4] % 16 === M.metal && p[i * 3] > LAND.gate + .053 &&
      Math.abs(p[i * 3 + 1] - Y - 1.49) < .08 && p[i * 3 + 2] * side > .35 && p[i * 3 + 2] * side < .9);
    assert.ok(heads.length >= 6, 'missing bolt');
    const center = (axis: number) => heads.reduce((n, i) => n + p[i * 3 + axis], 0) / heads.length;
    const ray = new Raycaster(new Vector3(LAND.gate + .1, center(1), center(2)), new Vector3(-1, 0, 0), 0, .2);
    const backing = ray.intersectObject(mesh).filter(h => Math.abs(h.point.x - LAND.gate - .012) < .001);
    assert.ok(backing.length, 'loose bolt around z=' + center(2));
  }
});
