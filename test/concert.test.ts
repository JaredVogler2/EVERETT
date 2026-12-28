import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DataTexture, DataUtils, Group, HalfFloatType, InstancedMesh, LinearFilter, PerspectiveCamera, Ray, ShaderMaterial, Vector3 } from 'three';
import { DELL, LINUS, PIM } from '../src/core/evening.ts';
import { Game, quickly } from '../src/core/game.ts';
import { Ground, deck } from '../src/play/ground.ts';
import { Concert } from '../src/play/concert.ts';
import { Eye } from '../src/play/eye.ts';
import { CLOSE } from '../src/play/layout.ts';
import { BERTH } from '../src/play/ride.ts';
import { Kit, M, type Bed } from '../src/render/kit.ts';
import { lifted, listener, listeners, NORTH, shoal } from '../src/render/pieces/concert.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { spit } from '../src/render/pieces/rise/river.ts';
import { Water } from '../src/render/water.ts';
import { Theatre } from './theatre.ts';
import { carrying, rig } from './wander.ts';
import { small } from './town/kit.ts';

const strikes = { beats: [0, 38, 154] };
const show = { yard: 206, town: 205, apart: true, start: 1230, back: 1304 };

test('the audience answers Dell in order and survives a save at the wet decision', () => {
  const g = Game.create(rig(), 8, 'dell3');
  g.act('off');
  const stage = g.view.stage, cue = stage.sets.concert;
  assert.equal(stage.sets.hangarInside.four, undefined, 'no decision about the room on a direct start');
  assert.equal(cue.apart, true); assert.equal(stage.cast[LINUS], undefined);
  assert.equal(cue.yard, 206); assert.equal(cue.town, 205);
  assert.equal(stage.things.lamp1.at, 'spit.lamp1'); assert.equal(stage.things.lamp2.at, 'spit.lamp2');
  g.act('pim');
  assert.equal(g.view.stage.cast[PIM].mark, 'row.oars'); assert.equal(g.view.stage.sets.concert.row, true);
  g.act('sit'); assert.equal(g.view.t, cue.start);
  const watching = (mark: string) => Object.values(g.view.stage.cast).find(p => p.mark === mark)?.gaze;
  const june = Object.keys(g.view.stage.cast).find(p => g.view.stage.cast[Number(p)].mark === 'spit.mike');
  assert.ok(june);
  assert.equal(watching('spit.c'), 'p:' + june);
  assert.equal(watching('spit.mike'), 'p:' + DELL);
  const cass = Object.keys(g.view.stage.cast).find(p => g.view.stage.cast[Number(p)].mark === 'spit.c');
  assert.ok(cass);
  assert.equal(watching('spit.b'), 'p:' + cass);
  assert.equal(watching('spit.o'), 'spit.drum');
  g.act('call', strikes);
  for (const mark of ['spit.c', 'spit.b', 'spit.o']) assert.equal(watching(mark), 'p:' + DELL);
  const echo = g.view.beats.filter(b => b.b === 'hear' && b.cue === 'clap');
  assert.deepEqual(echo.map(b => b.b === 'hear' && [b.at, b.beats]), [['spit.west', strikes.beats], ['spit.east', strikes.beats]]);
  g.act('play', strikes);
  assert.deepEqual(g.view.beats.flatMap(b => b.b === 'set' && b.piece === 'concert' ? [b.opt.swing] : []), ['yard', 'both', 'quiet']);
  assert.deepEqual(g.view.beats.flatMap(b => b.b === 'me' && b.look?.startsWith('spit.') ? [b.look] : []),
    ['spit.band', 'spit.west', 'spit.yardLights', 'spit.band', 'spit.east', 'spit.townLights', 'spit.band']);
  assert.equal(g.view.t, cue.back); assert.equal(g.view.stage.sets.concert.held, false);
  const restored = quickly(Game.open(rig(), g.save()));
  assert.deepEqual(restored.view.stage, g.view.stage); assert.equal(restored.digest(), g.digest());
  g.act('more'); restored.act('more');
  assert.ok(g.view.beats.some(b => b.b === 'set' && b.piece === 'concert' && b.opt.finish && b.opt.swing === 'both'));
  assert.equal(g.world.story.flags['d.found'], 'pim'); assert.equal(restored.digest(), g.digest());
});

test('forgiven Linus has a seat instead of a light apart, and waiting costs the encore', () => {
  const g = Game.create(rig(), 8, 'dell2', carrying(['quiet']));
  // Waiting in the shed lets Linus tell Dell about the tokens. Thanking him
  // there is what puts him on the island six summers later.
  for (let i = 0; g.view.scene === 'dell2' && i < 16; i++) {
    const { key, acts } = g.view;
    const a = key.includes('/round') ? 'six' : key.includes('/linus') ? acts.some(a => a.id === 'thank') ? 'thank' : 'wait' : g.suggest();
    g.act(a, acts.find(x => x.id === a)?.play ? strikes : undefined);
  }
  assert.equal(g.world.story.flags['d.linus'], 'thank');
  assert.equal(g.view.key, 'dell3/off'); g.act('off');
  assert.equal(g.view.stage.cast[LINUS].mark, 'spit.chair'); assert.equal(g.view.stage.sets.concert.apart, false);
  g.act('sit'); g.act('wait'); g.act('call', strikes); g.act('play', strikes);
  assert.ok(g.view.acts.find(a => a.id === 'more')?.off); assert.equal(g.view.stage.sets.concert.held, true);
});

test('there is room between the families and a single distant light only on the right night', () => {
  const ground = new Ground();
  for (const piece of ['yardPier', 'yardGround', 'yardGate', 'townPier', 'landingGround', 'lanternRail', 'fishTables', 'shelter']) {
    const { floors, solids } = PIECES[piece]();
    ground.add({ ...deck(piece), floors, solids });
  }
  for (const bank of ['yard', 'town'] as const) {
    const n = show[bank], crowd = listeners(bank, n, true);
    assert.equal(crowd.length, n); assert.deepEqual(crowd, listeners(bank, n, true));
    assert.equal(crowd.filter(p => p.light && p.z < -48).length, bank === 'yard' ? 1 : 0);
    const together = listeners(bank, n, false);
    assert.ok(together.every(p => p.z > -48));
    assert.deepEqual(crowd.slice(0, n - 1), together.slice(0, n - 1));
    const lights = crowd.filter(p => p.light).length;
    assert.ok(lights > 45);
    // A lathe built at foreground precision triples the cost at this distance.
    assert.ok((listener().index.length * n + lifted().index.length * lights) / 3 < 15_000);
    for (const [i, p] of crowd.entries()) {
      assert.ok(crowd.slice(0, i).every(q => Math.hypot(p.x - q.x, p.z - q.z) > .47), 'no shared places');
      const floor = ground.floor(p.x, p.z, p.y);
      assert.ok(floor && Math.abs(floor.y - p.y) < .06, `${bank} listener ${i} stands on solid ground`);
      assert.equal(ground.clear({ ...p }), false, `${bank} listener ${i} has room beside the rail`);
    }
  }
});

test('the lamp stands and the rowboat are independent of the tide', () => {
  const bar = spit({ height: 1, concert: true });
  const ordinary = spit({ height: 1 });
  assert.ok(ordinary.marks['spit.boat'] && ordinary.marks['spit.edge']);
  assert.equal(ordinary.marks['spit.drummer'], undefined);
  assert.equal(ordinary.anchors['spit.lamp1'], undefined);
  assert.equal(ordinary.anchors['spit.drum'], undefined);
  assert.equal(bar.marks['spit.boat'], undefined);
  const a = bar.anchors['spit.lamp1'], b = bar.anchors['spit.lamp2'], d = bar.anchors['spit.drum'];
  assert.ok(a[0] > d[0] && d[0] > b[0]);
  assert.ok([a, b].every(p => bar.solids.some(s => Math.abs(s.x - p[0]) < .01 && Math.abs(s.z - p[2]) < .01 && Math.abs(s.y1 - p[1]) < .01)));
  assert.ok(bar.anchors['spit.lamp0'][1] > .81);
  function surfaces(x: number, z: number, mesh = bar, from = new Vector3(x, 2.5, z)) {
    const ray = new Ray(from, new Vector3(x, 0, z).sub(from).normalize()), hit = new Vector3(), wood: number[] = [];
    const p = new Vector3(), q = new Vector3(), r = new Vector3();
    let sand = -Infinity, seat = -Infinity;
    for (let i = 0; i < mesh.index.length; i += 3) {
      p.fromArray(mesh.position, 3 * mesh.index[i]); q.fromArray(mesh.position, 3 * mesh.index[i + 1]); r.fromArray(mesh.position, 3 * mesh.index[i + 2]);
      if (!ray.intersectTriangle(p, q, r, false, hit)) continue;
      if (mesh.aux[4 * mesh.index[i]] % 16 === M.ground) sand = Math.max(sand, hit.y);
      else seat = Math.max(seat, hit.y);
      if (mesh.aux[4 * mesh.index[i]] % 16 === M.wood) wood.push(hit.y);
    }
    return { sand, seat, wood };
  }
  // Each pool has its own level on the slope. The center should have
  // water over the sand and the perimeter should be buried all around.
  for (const mesh of [bar, ordinary]) {
    const pools = new Map<number, Vector3[]>();
    for (let i = 0; i < mesh.position.length / 3; i++) {
      if (mesh.aux[i * 4] % 16 !== M.glass) continue;
      const p = new Vector3().fromArray(mesh.position, i * 3);
      if (p.y < 0 || p.y > .44 || p.z < 17 || p.z > 42) continue;
      const pool = pools.get(p.y) ?? [];
      if (!pool.some(q => q.equals(p))) pool.push(p);
      pools.set(p.y, pool);
    }
    assert.equal(pools.size, 3);
    for (const [level, pool] of pools) {
      const mid = pool.reduce((p, q) => p.add(q), new Vector3()).divideScalar(pool.length);
      const depth = level - surfaces(mid.x, mid.z, mesh).sand;
      assert.ok(depth > .02 && depth < .035);
      for (const p of pool) if (p.distanceTo(mid) > .01) assert.ok(surfaces(p.x, p.z, mesh).sand > level);
    }
    // Dell can see the bottom through both shallows. A vertical drop
    // right off the sand leaves sky showing through these rays.
    const eye = new Vector3(...bar.marks['spit.drummer'].at); eye.y += 1.31;
    for (const dx of [-8.1, 8.1]) for (const z of [29, 32, 35]) {
      const { sand } = surfaces(eye.x + dx, z, mesh, eye);
      assert.ok(sand < -.05 && sand > -.6, 'bottom at ' + dx + ', ' + z + ' is at ' + sand);
    }
    // No open edge hanging above the water on the ferry approach.
    for (const dx of [-1, 0, 1]) {
      const { sand } = surfaces(eye.x + dx, NORTH + .05, mesh);
      assert.ok(sand < 0 && sand > -.4);
    }
    assert.ok(surfaces(eye.x, NORTH + 1.6, mesh).sand > .3, 'the gauge stands on dry ground');
  }
  // A seated mark can still float above the mesh, especially out on the
  // sloping part of the island. Check the seat top and the bed below it.
  for (const name of ['spit.drummer', 'spit.chair', 'spit.piano', 'spit.c', 'spit.o']) {
    const { at: [x, y, z], h } = bar.marks[name];
    const { sand, seat } = surfaces(x, z);
    assert.ok(Math.abs(y - sand) < .02, name + ' rests on the sand');
    assert.ok(Math.abs(y + h - seat) < .007, name + ' has a lid to sit on');
  }
  for (const d of [-.56, .56]) {
    const { sand, wood } = surfaces(6.14 + d * Math.cos(.34), 29.42 - d * Math.sin(.34));
    assert.ok(Math.min(...wood) < sand);
    assert.ok(Math.max(...wood) > .54 && Math.max(...wood) < .7, 'shoes are dry until the extra wash');
    const joint = wood.filter(y => y > .47 && y < .54);
    assert.ok(joint.length >= 2 && Math.max(...joint) - Math.min(...joint) < .004, 'both feet of the plank meet the offcuts');
  }
  // The small stones used to hang over the sloping parts of the bar.
  const stones: Vector3[] = [], ground: Vector3[] = [];
  for (let i = 0; i < bar.position.length / 3; i++) {
    const m = bar.aux[i * 4] % 16;
    if (m === M.stone || m === M.ground) (m === M.stone ? stones : ground).push(new Vector3().fromArray(bar.position, i * 3));
  }
  const loose = stones.filter(p => p.z > 14 && p.z < 45);
  assert.ok(loose.length && loose.every(p => ground.some(q => Math.abs(p.y - q.y) < .015 && p.distanceTo(q) < .045)));
  // The damp patches are in the sand mesh, so a rising surface leaves
  // nothing stuck to the water under the musicians.
  assert.ok(bar.more);
  for (const name of ['spit.mike', 'spit.b', 'spit.c', 'spit.o', 'spit.chair', 'spit.piano']) {
    const [x, y, z] = bar.marks[name].at;
    let dark = false;
    for (let i = 0; i < bar.position.length / 3; i++) {
      if (bar.aux[4 * i] % 16 !== M.ground || bar.color[4 * i + 3] > 190 || !bar.more[4 * i + 2]) continue;
      if (Math.hypot(x - bar.position[3 * i], y - bar.position[3 * i + 1], z - bar.position[3 * i + 2]) < .23) dark = true;
    }
    assert.ok(dark, name + ' is standing on damp sand');
  }
});

test('all four faces and then the whole rail fit in the shots from the stool', () => {
  const bar = spit({ height: 1, concert: true }), set = new Theatre({}).set;
  const stool = bar.marks['spit.drummer'], point = (name: string) => new Vector3(...bar.anchors['spit.' + name]);
  for (const aspect of [1440 / 900, 390 / 844, 844 / 390]) {
    const cam = new PerspectiveCamera(58, aspect, .03, 600), eye = new Eye(cam, set), normal = cam.near;
    eye.settle({ ...stool, body: set.land, stand: true, at: new Vector3(...stool.at) }, 'sit', point('band'));
    cam.updateMatrixWorld();
    const normalFov = cam.fov;
    let clock = 0;
    const step = () => { clock += 1 / 30; eye.update(1 / 30, clock); cam.updateMatrixWorld(); };
    for (const name of ['spit.mike', 'spit.b', 'spit.c', 'spit.o']) {
      const mark = bar.marks[name], [x, y, z] = mark.at;
      for (const side of [-.13, .13]) {
        const head = new Vector3(x + side, y + (mark.pose === 'sit' ? 1.26 : 1.64), z).project(cam);
        assert.ok(Math.abs(head.x) < .97 && Math.abs(head.y) < .85, name + ' has both cheeks in frame');
      }
    }
    for (const [name, dx] of [['spit.c', -.28], ['spit.o', .365]] as const) {
      const [x,y,z] = bar.marks[name].at;
      const outer = new Vector3(x + dx, y + 1.08, z + .16).project(cam);
      assert.ok(Math.abs(outer.x) < .99, `${name} should fit to the elbow or rim at ${aspect}, got ${outer.x}`);
    }
    const turn = (name: string, seconds: number) => {
      const near = CLOSE['spit.' + name], at = () => point(name);
      eye.attend(at, { force: true, rate: 2.6, hold: !!near });
      if (near) eye.peer(at, ...near);
      for (let i = 0; i < seconds * 30; i++) {
        const yaw = eye.yaw;
        step();
        // A single turn between the two magnified views swept almost a
        // quarter of the width per step. Turn back through the band first.
        const width = 2 * Math.atan(aspect * Math.tan(cam.fov * Math.PI / 360));
        assert.ok(Math.abs(eye.yaw - yaw) < width / 9, name + ' turns at the wider angle');
      }
    };
    for (const bank of ['yard', 'town'] as const) {
      turn(bank === 'yard' ? 'west' : 'east', 1); turn(bank + 'Lights', 1.7);
      // The two layers of lettering on the hangar are 18 mm apart. Keep
      // at least three depth steps between them even as Dell breathes.
      assert.ok(280 ** 2 / (cam.near * (2 ** 24 - 1)) < .006);
      const aim = point(bank + 'Lights'), still = aim.clone().project(cam);
      for (let i = 0; i < 6; i++) {
        step();
        const p = aim.clone().project(cam);
        assert.ok(Math.abs(p.y - still.y) < .002 && Math.abs(p.x - still.x) < .03);
        for (const lamp of ['lamp1', 'lamp2', 'drum']) {
          const q = point(lamp).project(cam);
          assert.ok(Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || q.z >= -1, 'no foreground object cut by the long shot');
        }
      }
      let left = 1, right = -1;
      for (const { x, y, z } of listeners(bank, show[bank], true)) {
        const p = new Vector3(x, y + 2.1, z).project(cam);
        assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < 1);
        left = Math.min(left, p.x); right = Math.max(right, p.x);
      }
      assert.ok(right - left > 1, 'the lights fill at least half the width');
      turn('band', 1);
      assert.equal(cam.near, normal);
    }
    for (const release of [() => eye.peer(null), () => eye.drag(.02, .01)]) {
      turn('west', 1); turn('yardLights', 1.7); assert.ok(cam.near > normal);
      assert.ok(cam.fov < normalFov);
      release(); step(); assert.equal(cam.near, normal);
      for (let i = 0; i < 90; i++) step();
      assert.ok(Math.abs(cam.fov - normalFov) < .03);
    }
  }
});

test('the depth chart has shallow water at the drum and stays intact for other crossings', async () => {
  const chart = { x0: -20, z0: 7, size: 3, w: 20, h: 16, data: new Uint8Array(20 * 16) };
  const bar = shoal(chart), height = (x: number, z: number) => bar.data[(z - 7) / 3 * 20 + (x + 20) / 3] * 3.4 / 255 - 2.6;
  assert.ok(Math.abs(height(7, 31) - .44) < .02);
  assert.ok(height(7, 31) > height(10, 31) && height(10, 31) > height(13, 31));
  assert.ok(height(7, 7) < -2 && height(-20, 31) < -2);
  assert.ok(chart.data.every(x => !x));
  const uploads: Bed[] = [], set = new Theatre({ farShore: () => ({ ...new Kit(1).build(), bed: chart }) }).set;
  set.stage.water.bed = b => { uploads.push(b); };
  await set.need('river'); await set.change('concert', show); await set.change('concert', { swing: 'yard' });
  set.forget();
  assert.deepEqual(uploads, [chart, bar, chart]);
});

test('the river keeps sub-byte depth between soundings and reuses its chart through a crossing', () => {
  const river = new Water(8), uniforms = (river.mesh.material as ShaderMaterial).uniforms;
  const chart = { x0: -12, z0: 10, size: 3, w: 16, h: 16, data: Uint8Array.from({ length: 256 }, (_, i) => i) };
  river.bed(chart);
  const map = uniforms.uBed.value as DataTexture, data = map.image.data as Uint16Array, version = map.version;
  assert.equal(map.type, HalfFloatType); assert.equal(map.minFilter, LinearFilter); assert.equal(map.magFilter, LinearFilter);
  assert.ok(data.every((v, i) => Math.abs(DataUtils.fromHalfFloat(v) - i / 255) < .0005));
  let freed = 0;
  map.addEventListener('dispose', () => freed++);
  river.bed(shoal(chart));
  assert.equal(uniforms.uBed.value, map); assert.ok(map.version > version);
  assert.ok(data.some((v, i) => DataUtils.fromHalfFloat(v) > i / 255 + .05));
  river.bed(chart); assert.equal(freed, 0);
  assert.ok(data.every((v, i) => Math.abs(DataUtils.fromHalfFloat(v) - i / 255) < .0005));
  river.dispose(); assert.equal(freed, 1);
});

test('the recorded tide moves the boat, never reverses and clears between stories', () => {
  const c = new Concert(), air = new Group(), paint = new ShaderMaterial();
  const tide = (t: number, dt = 0) => c.update(air, paint, dt, t, 0, false);
  assert.equal(tide(show.back), 0); assert.equal(air.children.length, 0);
  c.say(show, true); assert.equal(tide(show.start), 0);
  assert.deepEqual(c.boat('ferry', BERTH.ferry.east, show.start), BERTH.ferry.east);
  let prev = 0;
  for (let t = show.start; t <= show.back; t++) {
    const height = tide(t); assert.ok(height >= prev && height - prev < .012); prev = height;
  }
  assert.equal(tide(show.back), .54);
  const ferry = () => c.boat('ferry', BERTH.ferry.east, show.back);
  assert.equal(ferry().x, 17.2); tide(show.back, 3.5);
  assert.ok(Math.abs(ferry().x - 11.7) < .001 && ferry().speed > 0);
  c.say({ row: true }, false); const row = BERTH.rowboat.east;
  const start = c.boat('rowboat', row, show.back);
  tide(show.back, 7); const near = c.boat('rowboat', row, show.back);
  assert.ok(near.z > start.z && near.x < start.x);
  c.say({ fetch: true }, false); tide(show.back, 10);
  const fetched = c.boat('rowboat', row, show.back);
  assert.ok(Math.hypot(fetched.x - 2.5, fetched.z - 46.4) < 4);
  assert.equal(ferry().x, 6.2); assert.equal(ferry().speed, 0);
  c.say({ finish: true }, false);
  assert.ok(tide(show.back, 2) > .54); assert.ok(Math.abs(tide(show.back, 2) - .70) < .001);
  let disposed = 0;
  air.traverse(mesh => {
    if (mesh instanceof InstancedMesh) {
      mesh.addEventListener('dispose', () => disposed++);
      mesh.geometry.addEventListener('dispose', () => disposed++);
    }
  });
  c.forget(); assert.equal(air.children.length, 0); assert.equal(tide(show.back), 0);
  assert.equal(disposed, 8, 'release the four instance buffers and four geometries');
  c.say({ ...show, held: true, swing: 'quiet' }, true); assert.equal(tide(show.back), .81); assert.equal(ferry().x, 6.2);
  c.say({ finish: true }, false); assert.equal(tide(show.back, 8), .81);
  c.forget(); paint.dispose();
});

test('claps reach only their own bank and reduced motion steadies both lamps', () => {
  const c = new Concert(), air = new Group(), paint = new ShaderMaterial();
  c.say(show, true);
  const tick = (time: number, still: boolean) => {
    c.update(air, paint, .05, show.start, time, still);
    return ['yard.lights', 'town.lights'].map(name => (air.getObjectByName(name) as InstancedMesh).instanceMatrix.array.slice());
  };
  const before = tick(0, false); c.clap('spit.west'); const answer = tick(0, false);
  assert.notDeepEqual(answer[0], before[0]); assert.deepEqual(answer[1], before[1]);
  c.say({ swing: 'both' }, false);
  assert.deepEqual(tick(1, true), tick(6, true));
  c.forget(); paint.dispose();
});

test('starting the tune together keeps the beat independent of how long Dell waited', () => {
  const paint = new ShaderMaterial();
  const tune = (delay: number) => {
    const c = new Concert(), air = new Group();
    c.say(show, true); c.update(air, paint, delay, show.start, 0, false);
    c.join(); c.say({ swing: 'yard' }, false); c.update(air, paint, 1, show.start, 1, false);
    const hands = (air.getObjectByName('yard.lights') as InstancedMesh).instanceMatrix.array.slice();
    c.forget(); return hands;
  };
  assert.deepEqual(tune(.8), tune(12.5)); paint.dispose();
});

test('the concert six summers later keeps the actual Bay Four deal through a reload', () => {
  const r = { ...rig(), town: (seed: number) => small(seed) };
  const g = Game.create(r, 8, 'dell2');
  g.act('play', strikes); g.act('six'); g.act('tin');
  assert.equal(g.view.key, 'dell2/deal');
  const offer = g.save();
  for (const [deal, use] of [['hold', 'club'], ['give', 'flats'], ['share', 'band']]) {
    const branch = quickly(Game.open(r, offer));
    branch.act(deal);
    for (let i = 0; i < 8 && branch.view.scene === 'dell2'; i++) branch.act(branch.suggest());
    assert.equal(branch.view.key, 'dell3/off');
    branch.act('off'); branch.act('sit');
    assert.equal(branch.view.key, 'dell3/call');
    const restored = quickly(Game.open(r, branch.save()));
    for (const game of [branch, restored]) {
      assert.equal(game.world.story.flags['g.four'], use);
      assert.equal(game.view.stage.sets.hangarInside.four, use);
      assert.equal(game.view.stage.sets.concert.yard, 206);
    }
    assert.equal(restored.digest(), branch.digest());
  }
});
