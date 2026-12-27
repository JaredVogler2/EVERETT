import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, PerspectiveCamera, Vector3 } from 'three';
import { principal } from '../src/core/cast.ts';
import { makeFigure, type Side } from '../src/render/people/index.ts';
import { Soles } from '../src/render/soles.ts';

test('foot contact has a single bounded batch and ignores hidden, distant and withdrawn actors', () => {
  const batch = new Soles(), camera = new PerspectiveCamera(50, 1.6, .01, 150);
  const root = new Group();
  let opacity = 1;
  const fig = { root, height: 1.7, sole(side: Side, a: Vector3, b: Vector3) {
    const x = side === 'L' ? -.1 : .1;
    a.set(x, 0, -.08).applyMatrix4(root.matrixWorld);
    b.set(x, 0, .13).applyMatrix4(root.matrixWorld);
    return opacity;
  } };
  const actors = [{ fig }];
  batch.source = () => actors;
  const at = (x: number, z: number) => {
    root.position.set(x, 0, z); root.updateMatrixWorld();
    return batch.collect(camera);
  };
  assert.equal(at(0, -3), 2);
  assert.equal(at(0, 3), 0);
  assert.equal(at(-10, -3), 0);
  assert.equal(at(0, -14), 0);
  root.visible = false;
  assert.equal(at(0, -3), 0);
  root.visible = true;
  opacity = 0;
  assert.equal(at(0, -3), 0);
  opacity = 1;
  for (let i = 0; i < 99; i++) actors.push({ fig });
  assert.equal(at(0, -3), 48);
  batch.enabled = false;
  assert.equal(at(0, -3), 0);
  batch.enabled = true;
  batch.dispose();
  assert.equal(at(0, -3), 0);
});

test('the contacts travel with the heel and toe, including on a tilted and turning deck', () => {
  const c = principal(8)!;
  const fig = makeFigure({ look: c.look, age: c.age, seed: c.id, detail: 'near' });
  const deck = new Group(), a = new Vector3(), b = new Vector3();
  deck.add(fig.root);
  fig.place(new Vector3(), .2);
  const contact = fig.sole!.bind(fig);
  let grounded = 0, raised = 0;
  const measure = () => {
    deck.updateMatrixWorld(true);
    for (const side of ['L', 'R'] as const) {
      assert.equal(contact(side, a, b), 1);
      deck.worldToLocal(a); deck.worldToLocal(b);
      assert.ok(a.distanceTo(b) > .08 && a.distanceTo(b) < .31);
      if (Math.max(Math.abs(a.y), Math.abs(b.y)) < .01) grounded++;
      if (Math.min(a.y, b.y) > .025) raised++;
    }
  };
  fig.update(1 / 60); measure();
  assert.equal(grounded, 2);
  fig.walk([new Vector3(), new Vector3(.4, 0, 3)], 'walk');
  for (let i = 0; i < 140; i++) {
    deck.position.set(i * .03, 2 + Math.cos(i * .1) * .05, 6);
    deck.rotation.set(.1, -.3 + i * .01, -.03);
    fig.update(1 / 60); measure();
  }
  assert.ok(grounded > 70, String(grounded));
  assert.ok(raised > 10, String(raised));
  fig.ghost?.(.75);
  assert.equal(contact('R', a, b), .25);
  fig.dispose();
});
