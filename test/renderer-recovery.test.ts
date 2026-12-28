import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { DirectionalLight, PerspectiveCamera, Scene, Vector3, WebGL3DRenderTarget, WebGLCoordinateSystem, WebGLRenderTarget, type Color, type RenderTarget, type ShaderMaterial, type WebGLRenderer } from 'three';
import { Around, around, pool } from '../src/render/around.ts';
import { Clouds } from '../src/render/cloud.ts';
import { groves } from '../src/render/grove.ts';
import { hour, look, none } from '../src/render/look.ts';
import { leafy } from '../src/render/matter.ts';
import { Glass } from '../src/render/mirror.ts';
import { Post } from '../src/render/post.ts';
import { Rain } from '../src/render/rain.ts';
import { arm } from '../src/render/slices.ts';
import { Stage, TIERS } from '../src/render/stage.ts';
import { Water } from '../src/render/water.ts';

// Real targets, cameras and uniforms. Record which draws were requested,
// without trying to infer GPU timing or pixel contents from Node.
function fixture(t: TestContext) {
  // The suite can share one process. Never leave a different tier behind.
  const { reach, most } = groves, { long } = arm, fine = leafy.uFine.value, sky = look.uClouds.value;
  const scene = new Scene(), camera = new PerspectiveCamera(), water = new Water(8);
  camera.position.set(0, 2, 3); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  const g = new Glass([[-.4, -.3], [.4, -.3], [.4, .3], [-.4, .3]]);
  scene.add(water.mesh, g.mesh);
  const calls: { to: RenderTarget | null; side: number; source: Scene }[] = [];
  let to: RenderTarget | null = null, side = 0;
  const renderer = {
    shadowMap: {}, info: { reset() {} }, coordinateSystem: WebGLCoordinateSystem, domElement: { height: 844 },
    getRenderTarget: () => to,
    setRenderTarget(t: RenderTarget | null, k = 0) { to = t; side = k; },
    render(source: Scene) { calls.push({ to, side, source }); },
    setClearColor() {}, getClearColor: (c: Color) => c, getClearAlpha: () => 1, clear() {},
    properties: { get: () => ({}) }, getContext: () => ({}),
  } as unknown as WebGLRenderer;
  const reloaded: string[] = [];
  const stage: Stage = Object.assign(Object.create(Stage.prototype), {
    scene, camera, water, renderer, glasses: [g], post: new Post(renderer),
    suns: [new DirectionalLight(), new DirectionalLight(), new DirectionalLight()],
    since: [0, 0, 0], frame: 0, last: 0, clouds: new Clouds(), around: new Around(), rain: new Rain(),
    matter: { again() { reloaded.push('materials'); }, resize() {} },
    woods: { again() { reloaded.push('trees'); } }, resize() {},
  });
  t.after(() => {
    stage.around.cut(); stage.around.dispose(); stage.clouds.dispose(); stage.rain.dispose();
    water.dispose(); g.dispose(); stage.post.dispose();
    groves.reach = reach; groves.most = most; arm.long = long;
    leafy.uFine.value = fine; look.uClouds.value = sky;
  });
  stage.setTier('medium');
  return { stage, water, scene, g, camera, renderer, calls, reloaded };
}

test('the visible river and wet street stay inside the feathered edge of the mirror', t => {
  const { camera, scene, renderer, calls, water } = fixture(t);
  const mirror = (water.mesh.material as ShaderMaterial).uniforms;
  for (const aspect of [390 / 844, 1440 / 900, 844 / 390]) for (const flood of [null, .8]) {
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 62 : 20;
    camera.updateProjectionMatrix();
    camera.lookAt(14, 1.65, -17);
    camera.updateMatrixWorld();
    const original = camera.projectionMatrix.clone(), start = calls.length;
    water.reflect(renderer, scene, camera, flood);
    assert.equal(calls.length, start + 1);
    assert.ok(camera.projectionMatrix.equals(original));
    assert.equal(calls[start].to!.width, TIERS.medium.mirror);
    const at = flood ?? water.level, fade = flood === null ? .03 : .05;
    const matrix = mirror.uMirrorMat.value;
    if (flood !== null) assert.ok(pool.uPoolMat.value.equals(matrix));
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
      const point = new Vector3(x, y, .9).unproject(camera);
      point.y = 2 * at - point.y;
      const sample = point.clone().applyMatrix4(matrix);
      const drawn = point.project(water.cam);
      assert.ok(Math.abs(sample.x * 2 - 1 - drawn.x) < 1e-6);
      assert.ok(Math.abs(sample.y * 2 - 1 - drawn.y) < 1e-6);
      const margin = Math.min(sample.x, sample.y, 1 - sample.x, 1 - sample.y);
      assert.ok(margin > fade && margin < .5 + 1e-8, 'mirror fade on screen at ' + [x, y, sample.x, sample.y]);
      if (x) assert.ok((.5 - sample.x) * x > .43, 'lost horizontal detail');
      if (y) assert.ok((sample.y - .5) * y > .43, 'lost vertical detail');
    }
  }
});

test('low quality retires the wet street, river reflection, distant shadow and bus mirror', t => {
  const { stage, water, renderer, scene, camera, g, calls } = fixture(t);
  const u = (water.mesh.material as ShaderMaterial).uniforms, glass = (g.mesh.material as ShaderMaterial).uniforms;
  const off = () => {
    assert.equal(water.mirrored.value, 0); assert.equal(u.uMirror.value, none);
    assert.equal(pool.uPoolAt.value.y, 0); assert.equal(pool.uPool.value, none);
  };
  off();
  water.reflect(renderer, scene, camera, 1);
  assert.equal(water.mirrored.value, 1); assert.equal(pool.uPoolAt.value.y, 1);
  assert.equal(u.uMirror.value, calls[0].to!.texture); assert.equal(pool.uPool.value, u.uMirror.value);
  stage.lookInto(g);
  assert.equal(glass.uLive.value, 1);
  const far = stage.suns[2].shadow.map = new WebGLRenderTarget(8, 8);
  const dropped: string[] = [];
  far.addEventListener('dispose', () => dropped.push('sun'));
  calls[0].to!.addEventListener('dispose', () => dropped.push('water'));
  calls[1].to!.addEventListener('dispose', () => dropped.push('mirror'));
  stage.setTier('low');
  assert.deepEqual(dropped.sort(), ['mirror', 'sun', 'water']);
  assert.equal(stage.suns[2].shadow.map, null);
  assert.equal(glass.uLive.value, 0); assert.equal(glass.uShown.value, null);
  off(); water.reflect(renderer, scene, camera, 1); off();
  assert.equal(calls.length, 2);
  stage.setTier('medium'); off();
  water.reflect(renderer, scene, camera);
  assert.equal(water.mirrored.value, 1); assert.equal(pool.uPoolAt.value.y, 0);
  water.reflect(renderer, scene, camera, 3); off();
  water.reflect(renderer, scene, camera, 1);
  stage.setTier('high'); off();
});

test('a restore at the same instant rebuilds generated maps and discards a partial room reflection', t => {
  const { stage, water, scene, camera, g, renderer, calls, reloaded } = fixture(t);
  const { clouds, rain, post } = stage;
  const glass = (g.mesh.material as ShaderMaterial).uniforms;
  const room = (all: boolean) => stage.around.tick(renderer, scene, camera, [], water.mirrored, 1 / 30, all);
  const roofs = () => rain.tick(renderer, scene, camera, [], false, 1 / 30, 0, 320);
  const volume = () => calls.filter(c => c.to instanceof WebGL3DRenderTarget).map(c => c.side);
  const layers = Array.from({ length: 64 }, (_, i) => i);
  const oldRain = look.uRain.value, oldTime = look.uTime.value, oldStill = look.uStill.value;
  look.uRain.value = 1; look.uTime.value = 12; look.uStill.value = 1;
  try {
    clouds.tend(renderer, 64);
    assert.deepEqual(volume(), layers); assert.equal(clouds.waiting, false);
    water.reflect(renderer, scene, camera, 1); stage.lookInto(g);
    room(true); assert.equal(around.uAroundAt.value.w, 1);
    camera.position.x += 10; room(false); room(false);
    post.develop(camera, 1 / 30); assert.equal(post.seen.cut, false);
    calls.length = 0; roofs(); roofs(); assert.equal(calls.length, 1);
    calls.length = 0; water.tick(renderer); water.tick(renderer); assert.equal(calls.length, 2);
    stage.again();
    assert.deepEqual(reloaded, ['materials', 'trees']);
    assert.equal(glass.uLive.value, 0); assert.equal(water.mirrored.value, 0); assert.equal(pool.uPoolAt.value.y, 0);
    assert.equal(post.seen.cut, true); assert.equal(around.uAroundAt.value.w, 0);
    assert.equal(clouds.waiting, true); assert.equal(look.uClouds.value, none);
    calls.length = 0; clouds.tend(renderer, 64);
    assert.deepEqual(volume(), layers); assert.equal(clouds.waiting, false);
    calls.length = 0; room(true);
    assert.deepEqual(calls.filter(c => c.source === scene).map(c => c.side), [0, 1, 2, 3, 4, 5]);
    assert.equal(around.uAroundAt.value.w, 1);
    calls.length = 0; roofs(); assert.equal(calls.length, 1);
    calls.length = 0; water.tick(renderer); water.tick(renderer); assert.equal(calls.length, 2);
  } finally {
    look.uRain.value = oldRain; look.uTime.value = oldTime; look.uStill.value = oldStill;
  }
});

test('a tier change keeps the last sky until the final tile and shows it just once', t => {
  const { stage, renderer, calls } = fixture(t), { clouds } = stage;
  clouds.tend(renderer, 64);
  const sky = calls.at(-1)!.to!;
  assert.equal(look.uClouds.value, sky.texture);
  assert.equal(sky.width, TIERS.medium.cloud[0]);
  assert.equal(calls.filter(c => c.to === sky).length, 1);
  let retired = 0;
  sky.addEventListener('dispose', () => retired++);
  stage.setTier('low');
  assert.equal(clouds.waiting, true);
  calls.length = 0; clouds.tend(renderer, 63);
  assert.equal(retired, 0);
  assert.equal(sky.width, TIERS.medium.cloud[0]);
  assert.equal(look.uClouds.value, sky.texture);
  assert.equal(calls.some(c => c.to === sky), false);
  clouds.tend(renderer, 1);
  assert.equal(clouds.waiting, false);
  assert.equal(retired, 1);
  assert.equal(sky.width, TIERS.low.cloud[0]);
  assert.equal(calls.filter(c => c.to === sky).length, 1);
});

test('behind black or wool, wait for the room, fill its reflection once and skip the main picture', t => {
  const { stage, calls, scene, water } = fixture(t);
  const fade = look.uFade.value, wool = look.uWool.value.clone();
  t.after(() => { look.uFade.value = fade; look.uWool.value.copy(wool); });
  let loading = true, tended = 0, knitted = 0;
  stage.waiting = () => loading;
  stage.tend = () => { tended++; };
  Object.assign(stage, { aimSun() {} });
  water.tick = () => {};
  stage.rain.tick = () => assert.fail('drew the town while hidden');
  stage.post.curtain = () => { knitted++; };
  stage.post.develop = () => assert.fail('processed a hidden picture');
  look.uFade.value = 1;
  look.uWool.value.x = 0;
  stage.render();
  assert.equal(calls.length, 0);
  assert.equal(stage.around.due, true);
  loading = false;
  stage.render();
  assert.equal(stage.around.due, false);
  assert.equal(calls.filter(c => c.source === scene).length, 6);
  assert.equal(knitted, 0);
  calls.length = 0;
  look.uWool.value.x = 1;
  stage.render();
  assert.equal(calls.length, 0);
  assert.equal(knitted, 1);
  stage.deep = true;
  stage.around.cut();
  stage.render();
  assert.equal(calls.length, 0);
  assert.equal(knitted, 2);
  assert.equal(tended, 4);
});

test('lighting still advances under a fixed shader clock', t => {
  const { stage } = fixture(t), intervals: number[] = [], exposure: number[] = [];
  const oldTime = look.uTime.value;
  try {
    stage.deep = true; look.uTime.value = 12;
    stage.tend = (dt = 0) => { intervals.push(dt); };
    stage.post.develop = (_camera, dt) => { exposure.push(dt); };
    stage.render(1 / 60); stage.render(1 / 30); stage.render(); stage.render(2);
    assert.deepEqual(intervals, [1 / 60, 1 / 30, 0, .25]);
    assert.deepEqual(exposure, intervals);
    assert.equal(look.uTime.value, 12);
  } finally { look.uTime.value = oldTime; }
});

test('rain releases the previous instance arrays once per change in count', () => {
  const rain = new Rain(), g = rain.mesh.geometry, retired: number[] = [];
  g.addEventListener('dispose', () => retired.push(g.getAttribute('aDice').count));
  for (const level of ['low', 'low', 'medium', 'high', 'low'] as const) {
    rain.resize(...TIERS[level].rain);
    assert.equal(g.getAttribute('aDice').count, g.instanceCount);
    assert.equal(g.getAttribute('aKind').count, g.instanceCount);
  }
  assert.deepEqual(retired, [1820, 6080, 12400]);
  rain.dispose();
});

test('behind pause the last scan replaces the provisional view once and the clock stays still', () => {
  const pictures: (number | undefined)[] = [];
  const matter = { waiting: 5, tend(n: number) { this.waiting = Math.max(0, this.waiting - n); } };
  const woods = { waiting: 4, tend() { this.waiting = Math.max(0, this.waiting - 1); } };
  const s = Object.assign(Object.create(Stage.prototype) as Stage, {
    matter, woods, render(dt?: number) { pictures.push(dt); },
  });
  s.held(true);
  for (let i = 0; i < 3; i++) s.held(false);
  assert.deepEqual(pictures, [0], 'leaves the first picture up while either atlas is incomplete');
  for (let i = 0; i < 120; i++) s.held(false);
  assert.equal(matter.waiting + woods.waiting, 0);
  assert.deepEqual(pictures, [0, 0], 'no more render work once the device has recovered');
  s.held(true); s.held(false);
  assert.deepEqual(pictures, [0, 0, 0], 'one redraw for a later resize');
});

test('a finished sky rests behind the curtain until the weather, hour or tier changes', t => {
  const { stage, renderer, calls } = fixture(t), { clouds } = stage;
  const was = { ...hour };
  t.after(() => { Object.assign(hour, was); });
  const hidden = () => {
    calls.length = 0;
    clouds.tend(renderer, 64, true);
    assert.equal(clouds.waiting, false);
    return calls.length;
  };
  assert.ok(hidden() > 64);
  const shown = look.uClouds.value;
  for (let i = 0; i < 80; i++) assert.equal(hidden(), 0);
  assert.equal(look.uClouds.value, shown);
  hour.minute += 7;
  assert.ok(hidden() > 64);
  hour.day++;
  assert.ok(hidden() > 64);
  assert.equal(hidden(), 0);
  stage.setTier('low');
  assert.ok(hidden() > 64);
  assert.equal(hidden(), 0);
  clouds.tend(renderer, 1);
  assert.ok(calls.length > 0, 'resume the visible sky');
});
