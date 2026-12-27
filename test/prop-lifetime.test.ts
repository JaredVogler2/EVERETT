import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group, Mesh, ShaderMaterial, Vector3, type BufferGeometry, type Object3D } from 'three';
import { Plan } from '../src/play/plan.ts';
import { Shop } from '../src/play/shopfront.ts';
import { Things } from '../src/play/things.ts';

// Observe ownership without a GPU. The renderer listens for this same event
// to release geometry bindings. Typed arrays in the model shop can be reused.
function observer() {
  const seen = new Map<BufferGeometry, number>();
  const watch = (root: Object3D) => root.traverse(o => {
    if (!(o instanceof Mesh)) return;
    const g = o.geometry as BufferGeometry;
    if (seen.has(g)) return;
    seen.set(g, 0);
    g.addEventListener('dispose', () => seen.set(g, seen.get(g)! + 1));
  });
  return { watch, seen };
}

function gate() {
  let release!: () => void;
  const wait = new Promise<void>(ready => { release = ready; });
  return { wait, release };
}

test('a heron changed and cleared ten times leaves no orphaned geometry', async () => {
  const shop = new Shop(null), paint = new ShaderMaterial(), things = new Things({ lit: {}, paint } as never, shop, {} as never);
  const { watch, seen } = observer();
  paint.addEventListener('dispose', () => assert.fail('the town still uses that paint'));
  let made = 0;
  for (let turn = 0; turn < 10; turn++) {
    for (const state of ['wound', 'pocket']) {
      await things.put('heron', 'me', state);
      const root = things.get('heron')!;
      watch(root);
      const first = root.children[0];
      assert.ok(first instanceof Mesh && first.geometry.index?.count);
      things.clear(new Set(['heron']));
      await things.put('heron', 'me', state);
      assert.equal(root.children[0], first);
      assert.equal(seen.get(first.geometry), 0);
      // A guest such as the ripples in a water glass is managed separately.
      const guest = new Mesh();
      guest.geometry.addEventListener('dispose', () => assert.fail('borrowed geometry'));
      root.add(guest);
    }
    things.clear();
    assert.equal(things.get('heron'), null);
    assert.ok(seen.size >= 8 * (turn + 1));
    for (const count of seen.values()) assert.equal(count, 1);
    if (!turn) made = shop.built;
    assert.equal(shop.built, made, 'reuses the shop cuts');
  }
  shop.close();
});

test('clearing an instrument retires both brushes held separately from the case', async () => {
  const shop = new Shop(null), root = new Group();
  const fig = { root, hold: (_hand: string, o: Object3D | null) => { if (o) root.add(o); } };
  const actors = { cast: new Map([[2, { fig }]]), you: 1, me: () => ({ body: { group: new Group() }, feet: new Vector3() }) };
  const things = new Things({ lit: {}, paint: new ShaderMaterial() } as never, shop, actors as never);
  await things.put('case', 'p:2', 'played');
  assert.equal(root.children.length, 3);
  const { watch, seen } = observer();
  watch(root);
  assert.ok(seen.size >= 3);
  things.clear();
  assert.equal(root.children.length, 0);
  for (const count of seen.values()) assert.equal(count, 1);
  shop.close();
});

test('an old cut cannot replace the same prop ordered again at another distance', async () => {
  const shop = new Shop(null), root = new Group(), started = gate(), later = gate(), cut = shop.cut.bind(shop);
  let deliveries = 0;
  const fig = { root, hold: () => { deliveries++; } };
  const actors = { cast: new Map([[2, { fig }]]), you: 1, me: () => ({ body: { group: new Group() }, feet: new Vector3() }) };
  const things = new Things({ lit: {}, paint: new ShaderMaterial() } as never, shop, actors as never);
  shop.cut = async (...args) => {
    if (args[1]?.far) { started.release(); await later.wait; }
    return cut(...args);
  };
  root.position.z = 22;
  const delayed = things.put('token', 'p:2', 'palm');
  await started.wait;
  root.position.z = 1;
  await things.put('token', 'p:2', 'palm');
  const token = things.get('token')!.children[0];
  assert.ok(token instanceof Mesh);
  later.release(); await delayed;
  assert.equal(deliveries, 1);
  assert.equal(things.get('token')!.children[0], token);
  things.clear(); shop.close();
});

test('a late planning preview cannot undo a newer one or discard a shared wait line', async () => {
  const shop = new Shop(null), started = gate(), later = gate(), cut = shop.cut.bind(shop);
  const body = { group: new Group() }, set = { paint: new ShaderMaterial(), spot: () => ({ body, at: [0, 1, 0] }) };
  const plan = new Plan(shop, set as never), show = (long: number) => JSON.stringify([0, long, 90, 115, 75, 120, 130, 150, 120, 165, 170, 185]);
  shop.cut = async (...args) => {
    if (args[0] === 'jobStrip' && args[1]?.long === 70) { started.release(); await later.wait; }
    return cut(...args);
  };
  await plan.show(show(60));
  const { watch, seen } = observer(); watch(plan.root);
  const first = () => plan.root.children.find(o => o instanceof Group)!.children[0] as Mesh;
  const old = first(), delayed = plan.show(show(70));
  await started.wait;
  assert.equal(first(), old);
  await plan.show(show(45));
  const current = first();
  assert.ok(current !== old);
  assert.equal(seen.get(old.geometry), 1);
  assert.equal([...seen.values()].reduce((sum, n) => sum + n), 2, 'only the replaced pair');
  watch(plan.root);
  later.release(); await delayed;
  assert.equal(first(), current);
  assert.equal(seen.get(current.geometry), 0);
  assert.equal(plan.state, show(45));
  await plan.show(show(60));
  assert.equal(seen.get(current.geometry), 1);
  assert.ok(first().geometry.index?.count);
  shop.close();
});
