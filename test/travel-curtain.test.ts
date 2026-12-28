import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { App } from '../src/play/app.ts';
import { Performer } from '../src/play/performer.ts';
import { Door } from '../src/play/pause/door.ts';
import { look } from '../src/render/look.ts';
import { Pulse } from '../src/play/pulse.ts';

function latch() {
  let resolve!: () => void;
  const promise = new Promise<void>(r => { resolve = r; });
  return { promise, resolve };
}

// Walking from the rivets to the orders clock takes a shortcut under
// darkness. A slow renderer may still be hanging the new set when the
// last stride ends. Neither the listener nor the question should be lost.
function corridor() {
  const light = latch(), end = latch();
  const events: string[] = [];
  let stride = 0;
  const crew = {
    eye: {
      feet: { set() {} },
      async travel() { events.push('walk'); if (++stride === 2) await end.promise; },
    },
    curtain: { async fade(to: number) {
      events.push(to ? 'close' : 'open');
      if (!to) { await light.promise; events.push('lit'); }
    } },
    pulse: { wait: async () => {} },
    actors: { ahead() { events.push('catch up'); } },
  };
  const performer = Object.assign(Object.create(Performer.prototype), { c: crew, cut: 1 }) as Performer;
  const run = performer['skip']([[0,0,0], [0,0,12]], 12, 1.5,
    {} as Parameters<Performer['skip']>[3], () => events.push('face')).then(() => { events.push('ask'); });
  return { light, end, events, run };
}
const next = () => new Promise<void>(r => setImmediate(r));

test('hurrying the lines never offers the token before both people arrive', async () => {
  const pulse = new Pulse();
  let arrive!: () => void;
  const walk = new Promise<void>(r => { arrive = r; });
  const c = { pulse, actors: { gaze() {}, go: () => walk }, captions: { async read() {} } };
  const performer = Object.assign(Object.create(Performer.prototype), { c, you: 3 }) as Performer;
  let taken = false;
  const go = { b: 'go', who: 8, to: 'pier.launchJo', gait: 'hurry' } as const;
  const landing = performer.beat({ ...go, meanwhile: 'together' }, () => false).then(() => { taken = true; });
  for (let i = 0; i < 12; i++) { pulse.hurry(); pulse.tick(1); await next(); }
  assert.equal(taken, false);
  // Background crossings still let the next line play immediately.
  await performer.beat({ ...go, meanwhile: true }, () => false);
  arrive();
  await landing;
  assert.equal(taken, true);
});

for (const rush of [false, true]) test('Linus gets down the aisle before Dell crosses it, hurry ' + rush, async () => {
  const pulse = new Pulse();
  const performer = Object.assign(Object.create(Performer.prototype), { c: { pulse } }) as Performer;
  let done = false;
  const crossing = performer.beat({ b: 'rest', s: 3.4, minimum: 2.6 }, () => false).then(() => { done = true; });
  if (rush) pulse.hurry();
  pulse.tick(2.5); await next();
  assert.equal(done, false);
  pulse.tick(.2); await next();
  assert.equal(done, rush);
  pulse.tick(.8);
  await crossing;
  assert.equal(done, true);
});

for (const slow of ['lamp','walk']) test('the workshop clock waits for the last stride and a lit room, slow ' + slow, async () => {
  const {light, end, events, run} = corridor();
  await next();
  assert.deepEqual(events, ['walk','close','catch up','face','open','walk']);
  (slow === 'lamp' ? end : light).resolve();
  await next();
  assert.ok(!events.includes('ask'), 'the clock was offered too soon');
  (slow === 'lamp' ? light : end).resolve();
  await run;
  assert.deepEqual(events.slice(-2),['lit','ask']);
});

// A restore used to start both the buttons and the optional patience
// clock at the beginning of the fade, even with the picture fully black.
for (const replaced of [false, true]) test(replaced
  ? 'a newer history supersedes the controls still waiting for light'
  : 'a restored question waits for the scene to be visible before it starts the choice clock', async () => {
  const { App } = await import('../src/play/app.ts');
  const ready = latch(), light = latch();
  const seen: string[] = [], frame = { view: { key: 'kit/token' } };
  const app = Object.assign(Object.create(App.prototype), {
    settings: { mode: 'stage' }, stage: {}, meet() {}, onframe() {},
    reader: { clear() {}, add() {} }, performer: { async open() {} },
    crowd: { async ready() {} },
    curtain: { fade() { ready.resolve(); return light.promise; } },
    offer(view: { key: string }) { seen.push(view.key); },
  });
  const visit = app.begin(frame, false);
  await ready.promise;
  assert.deepEqual(seen, []);
  if (replaced) app.frame = { view: { key: 'nell/look' } };
  light.resolve();
  await visit;
  assert.deepEqual(seen, replaced ? [] : ['kit/token']);
});

test('a neighbour can hide the road without preventing Gus from walking home', async () => {
  const { App } = await import('../src/play/app.ts');
  const { PerspectiveCamera, Vector3 } = await import('three');
  const width = 360, height = 640;
  const camera = new PerspectiveCamera(60, width / height, .05, 500);
  const aim = new Vector3(0, 0, -31);
  const app = Object.assign(Object.create(App.prototype), {
    v: new Vector3(), stage: { camera }, canvas: { clientWidth: width, clientHeight: height },
    performer: { point: (_on: string, out: typeof aim) => out.copy(aim) },
    eye: { at: camera.position, yaw: 0, toward: () => ({ yaw: 0 }) },
    behind: new WeakSet(), bodies: [{ x: 80, y: 120, w: 190, h: 430 }],
  });
  const home = { id: 'home', on: 'rise.foot', how: 'walk', walk: true };
  const route = app.see(home);
  assert.ok(route.front, 'asking a second time would just turn in place');
  assert.ok(route.free, 'do not put a leader or a hit target on the person in front');
  assert.ok(!app.see({ ...home, walk: false, how: 'look' }).front, 'Gus cannot see through people');
  // The road lies just under the neighbour's other shoulder, still
  // inside their outline but off the centre of Gus's view.
  aim.x = 5;
  assert.ok(!app.see(home).front, 'first ask Gus to turn toward the road');
  aim.set(0, 0, 31);
  assert.ok(!app.see(home).front, 'cannot set out for a door behind the camera');
  aim.set(0, 0, -31);
  // On the next question the same word may send another person home.
  // Breathing room around this passenger belongs to Gus's question alone.
  app.bodies = [{ x: 200, y: 120, w: 100, h: 430 }];
  assert.ok(app.see(home).free, 'the head has only moved 20 px away');
  assert.ok(!app.see({ ...home }).free, 'another question inherited the old obstruction');
  app.bodies = [];
  const clear = app.see(home);
  assert.ok(clear.front && !clear.free, 'when clear, the road gets its pointer back');
});

test('the first sky uses the arrival time even while the scene is still being built', async () => {
  const scene = latch(), light = 200 * 1440 + 1087;
  const point = { clone() { return this; } };
  const c = {
    eye: { at: point, ahead: point, feet: point }, captions: { clear() {} },
    set: { asOf() {}, scene: () => scene.promise },
    actors: { ready() {} },
  };
  const player = Object.assign(Object.create(Performer.prototype), {
    c, t: 0, limit: 0, started: false, covers: () => [],
  }) as Performer;
  const cut = { who: 1, t: light, place: 'ferry' } as Parameters<Performer['change']>[0];
  const building = player['change'](cut, [], {} as Parameters<Performer['change']>[2], () => true);
  await next();
  scene.resolve();
  await building;
  assert.equal(player.t, light);
  assert.equal(player.limit, light, 'opening clock held until the cast arrives');
});

test('taking up the book mid-opening never offers a cancelled stage question', async () => {
  const ready = latch(), offered: string[] = [];
  const app: App = Object.assign(Object.create(App.prototype), {
    stage: {}, settings: { mode: 'stage' }, people: {}, onframe() {},
    reader: { clear() {}, add() {} }, performer: { async play() { await ready.promise; return false; } },
    offer() { offered.push('stage'); },
  });
  const turn = app.begin({ people: {}, view: {} } as Parameters<App['begin']>[0], true);
  app.settings.mode = 'read';
  ready.resolve();
  await turn;
  assert.deepEqual(offered, []);
});

test('the illustrated crossing holds through slow draws and yields to a pause or a broken clock', async t => {
  const doc = Object.getOwnPropertyDescriptor(globalThis, 'document'), page = { hidden: false };
  const app = { pulse: new Pulse(), down: false, drawn: true };
  const door = Object.assign(Object.create(Door.prototype), { app }) as Door;
  const before = look.uFade.value;
  Object.defineProperty(globalThis, 'document', { configurable: true, value: page });
  t.after(() => {
    look.uFade.value = before;
    if (doc) Object.defineProperty(globalThis, 'document', doc);
    else Reflect.deleteProperty(globalThis, 'document');
  });
  let wall = 0, count = 0, step: (n: number) => void;
  t.mock.method(performance, 'now', () => wall);
  t.mock.method(globalThis, 'setTimeout', (resolve: () => void) => {
    assert.ok(count < 20, 'room stayed dark');
    step(++count);
    resolve();
  });
  const until = async (f: (n: number) => void) => {
    count = 0; step = f; page.hidden = false; app.down = false; app.drawn = true; look.uFade.value = 1;
    await door['firstLight']();
    return count;
  };
  assert.equal(await until(n => {
    wall += 40_000;
    app.pulse.tick(.1);
    if (n === 6) look.uFade.value = .75;
  }), 6);
  assert.equal(await until(n => { wall += 30_000; page.hidden = n <= 5; }), 7);
  assert.equal(await until(() => { app.pulse.tick(10); }), 6);
  assert.equal(await until(() => { app.down = true; }), 1);
  assert.equal(await until(() => { app.drawn = false; }), 1);
});
