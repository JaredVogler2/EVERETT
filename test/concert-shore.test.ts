import assert from 'node:assert/strict';
import test from 'node:test';
import { DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, ShaderMaterial, Vector3 } from 'three';
import { M } from '../src/render/kit.ts';
import { toGeometry } from '../src/render/paint.ts';
import { Soles } from '../src/render/soles.ts';
import { atRail, dye, knit, paperLight } from '../src/render/pieces/listeners.ts';
import { Concert } from '../src/play/concert.ts';
import { listeners, type Bank } from '../src/render/pieces/concert.ts';

const show = { yard: 206, town: 205, apart: true, start: 1230, back: 1304 };
const stage = new Vector3(6, 2, 32), west = new Vector3(-236.7, 3.54, 3.35), east = new Vector3(212, 3, -9);

function concert() {
  const cue = new Concert(), air = new Group(), paint = new ShaderMaterial();
  cue.say(show, true);
  const step = (eye: Vector3, t: number, still = false) =>
    cue.update(air, paint, 1 / 30, show.start, t, still, eye);
  const meshes = () => {
    const all: InstancedMesh[] = [];
    air.traverse(m => { if (m instanceof InstancedMesh) all.push(m); });
    return all;
  };
  const visible = (bank: Bank) => meshes().filter(m => m.name.startsWith(bank + '.') && m.visible && m.count);
  const triangles = (bank: Bank) => visible(bank).reduce((n,m) => n + m.count * m.geometry.index!.count / 3, 0);
  return { cue, air, paint, step, meshes, visible, triangles };
}

test('crossing both quays never duplicates a singer, listener or light and only dresses the near shore', () => {
  const c = concert();
  const placement = (bank: Bank, close: boolean) => {
    const people = listeners(bank, show[bank], true), lights = people.filter(p => p.light);
    const bodies = c.visible(bank).filter(m => m.name.includes('.listeners'));
    const arms = c.visible(bank).filter(m => m.name.includes('.lights'));
    const count = (all: InstancedMesh[]) => all.reduce((n, m) => n + m.count, 0);
    assert.equal(count(bodies), people.length); assert.equal(count(arms), lights.length);
    assert.equal(bodies.length > 1, close, 'dress only the near shore');
    if (close) assert.ok(c.triangles(bank) < 110_000, 'close cost ' + c.triangles(bank));
    else assert.ok(c.triangles(bank) < 15_000 && c.visible(bank).length === 2);
    const here = new Set<string>(), m = new Matrix4();
    for (const body of bodies) for (let i = 0; i < body.count; i++) {
      body.getMatrixAt(i, m);
      const [x,y,z] = new Vector3().setFromMatrixPosition(m).toArray();
      const p = people.find(p => Math.hypot(p.x - x, p.y - y, p.z - z) < .001);
      assert.ok(p);
      if (body.name.includes('.listeners.')) {
        const tint = body.geometry.getAttribute('aTint');
        assert.equal(tint.getW(i), -knit);
        assert.deepEqual([tint.getX(i), tint.getY(i), tint.getZ(i)], dye(p).map(Math.fround));
      }
      here.add(x + '/' + z);
    }
    assert.equal(here.size, people.length);
    for (const arm of arms) for (let i = 0; i < arm.count; i++) {
      arm.getMatrixAt(i, m);
      const [x,y,z] = new Vector3().setFromMatrixPosition(m).toArray();
      const p = lights.find(p => {
        const side = p.cut % 2 ? 1 : -1;
        return Math.abs(p.x + Math.cos(p.face) * .16 * p.wide * side - x) < .001 &&
          Math.abs(p.z - Math.sin(p.face) * .16 * p.wide * side - z) < .001 &&
          Math.abs(p.y + 1.37 * p.tall - y) < .012;
      });
      assert.ok(p, 'a shoulder has lost its arm');
      if (arm.name.includes('.lights.')) {
        const tint = arm.geometry.getAttribute('aTint');
        assert.equal(tint.getW(i), -knit);
        assert.deepEqual([tint.getX(i), tint.getY(i), tint.getZ(i)], dye(p).map(Math.fround));
      }
    }
  };
  c.step(stage, 0); placement('yard', false); placement('town', false);
  assert.equal(c.meshes().length, 4);
  c.step(west, 1); placement('yard', true); placement('town', false);
  c.step(east, 2, true); placement('yard', false); placement('town', true);
  c.step(stage, 3, true); placement('yard', false); placement('town', false);
  const all = c.meshes(); let released = 0;
  for (const mesh of all) {
    mesh.addEventListener('dispose', () => released++);
    mesh.geometry.addEventListener('dispose', () => released++);
  }
  c.cue.forget(); c.paint.dispose();
  assert.equal(released, all.length * 2);
  assert.equal(c.air.children.length, 0);
});

test('near listeners breathe out of time and can be stilled without moving their feet', () => {
  const c = concert(); c.step(west, 0);
  const get = () => c.visible('yard').filter(m => m.name.includes('.listeners.')).flatMap(m =>
    Array.from({ length: m.count }, (_, i) => {
      const t = new Matrix4(); m.getMatrixAt(i, t);
      return [t.elements[5], ...new Vector3().setFromMatrixPosition(t).toArray()];
    }));
  const start = get(); assert.ok(start.length > 20);
  c.step(west, .7); const end = get();
  assert.ok(end.some((p, i) => p[0] > start[i][0]) && end.some((p, i) => p[0] < start[i][0]));
  assert.deepEqual(start.map(p => p.slice(1)), end.map(p => p.slice(1)));
  c.step(west, 2, true); const still = get(); c.step(west, 5.2, true);
  assert.deepEqual(get(), still);
  c.cue.forget(); c.paint.dispose();
});

test('the nearest listeners put both shoes into the existing contact pass and take them away', () => {
  const c = concert(), shade = new Soles(), camera = new PerspectiveCamera(44, 16 / 9, .06, 500);
  camera.position.copy(west); camera.lookAt(-241.2, 3.35, 7.5); camera.updateMatrixWorld();
  shade.source = () => c.cue.footfalls();
  c.step(stage, 0);
  assert.equal(shade.collect(camera), 0);
  c.step(west, 1);
  const n = shade.collect(camera);
  assert.ok(n >= 16 && n <= 48);
  const a = new Vector3(), b = new Vector3();
  let last = 0;
  for (const { fig } of c.cue.footfalls()) {
    const p = new Vector3().setFromMatrixPosition(fig.root.matrixWorld);
    const range = Math.hypot(p.x - west.x, p.z - west.z);
    assert.ok(range >= last, 'nearest shoes first');
    last = range;
    for (const foot of ['L', 'R'] as const) {
      assert.ok(fig.sole!(foot, a, b) > 0);
      assert.equal(a.y, p.y); assert.equal(b.y, p.y);
      assert.ok(a.distanceTo(b) > .075 && a.distanceTo(b) < .30);
    }
  }
  c.step(stage, 2);
  assert.equal(shade.collect(camera), 0);
  c.cue.forget(); c.paint.dispose(); shade.dispose();
});

test('the hems sit outside the trousers, even on the forward knee', () => {
  const cloth = new MeshBasicMaterial({ side: DoubleSide }), ray = new Raycaster();
  for (let style = 0; style < 8; style++) {
    const cut = atRail(style), coat = new Mesh(toGeometry(cut), cloth);
    const surface = (x: number, y: number, side: number) => {
      ray.set(new Vector3(x, y, side), new Vector3(0, 0, -side));
      const hit = ray.intersectObject(coat)[0];
      assert.ok(hit, 'hole in the hem');
      // The welt and the hem can shade differently. Both must be knit.
      return cut.aux[hit.face!.a * 4];
    };
    assert.equal(surface(0, .829, 1), knit);
    for (const side of [-1, 1]) for (const y of [.771, .816, .85]) {
      for (const x of [-.17, -.15, -.124, .124, .15, .17]) {
        assert.equal(surface(x, y, side), knit, 'trousers showing through style ' + style + ' at ' + [x,y,side]);
      }
    }
    coat.geometry.dispose();
  }
  cloth.dispose();
});

test('the same pose stays out of arm’s reach and the dye only reaches the knit', () => {
  for (const bank of ['yard','town'] as const) {
    const crowd = listeners(bank, show[bank], true);
    for (const [i, p] of crowd.entries()) {
      assert.equal(p.light, p.cut < 4);
      for (const q of crowd.slice(0, i)) {
        if (q.cut === p.cut) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 1.2, bank + ' ' + i);
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    const parts = [atRail(i)];
    if (i < 4) parts.push(paperLight(i));
    for (const mesh of parts) {
      const colours = new Set(Array.from(mesh.index, vertex => mesh.aux[vertex * 4]));
      assert.ok(colours.has(knit));
      assert.ok(colours.has(M.skin), 'skin');
      assert.notEqual(knit % 16, M.skin);
    }
  }
});
