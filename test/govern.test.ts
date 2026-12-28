// The pace keeper: what it gives up, in what order, and whether it ever stops fidgeting.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { App } from '../src/play/app.ts';
import { firstTier, Governor } from '../src/play/govern.ts';
import { fineness } from '../src/render/stage.ts';

/** A machine that needs so many milliseconds for a whole picture at full sharpness. Pictures come on the beat of a 60 Hz screen. */
function run(g: Governor, cost: (g: Governor, t: number) => number, seconds: number) { let t = 0, changes = 0, slow = 0, n = 0; const log: string[] = []; while (t < seconds) { const beat = 1000 / 60, need = cost(g, t), ms = Math.max(g.half ? 2 : 1, Math.ceil(need / beat - .02)) * beat; if (g.frame(ms)) { changes++; log.push(`${t.toFixed(1)} ${g.tier} ${g.scale}${g.half ? ' half' : ''}`); } t += ms / 1000; n++; if (ms > (g.half ? 34 : 17)) slow++; } return { changes, slow: slow / n, log }; }
const WEIGHT = { high: 1, medium: .55, low: .28 }, phone = (full: number) => (g: Governor) => full * WEIGHT[g.tier] * (.25 + .75 * g.scale ** 2);

test('a fast machine is left alone', () => { const g = new Governor('high'), r = run(g, phone(12), 600); assert.equal(r.changes, 0); assert.equal(g.scale, 1); });
test('sharpness goes before the light does', () => { const g = new Governor('high'), r = run(g, phone(19), 30); assert.equal(g.tier, 'high'); assert.ok(g.scale < 1); assert.ok(r.changes <= 3, r.log.join(', ')); });
test('a weak machine ends up at an even pace, and stays there', () => {
  const g = new Governor('high'); run(g, phone(90), 60); const later = run(g, phone(90), 600); assert.equal(g.tier, 'low'); assert.ok(later.slow < .05, 'late pictures: ' + later.slow.toFixed(3)); assert.ok(later.changes < 14, later.log.join(', '));
});
test('it comes back when a hot phone has cooled down', () => { const g = new Governor('medium'); run(g, (g, t) => phone(t < 60 ? 60 : 15)(g), 60); assert.ok(g.tier === 'low' || g.scale < 1); run(g, phone(15), 900); assert.equal(g.tier, 'medium'); assert.equal(g.scale, 1); assert.equal(g.half, false); });
test('it never goes above what was asked for', () => { const g = new Governor('low'); run(g, phone(3), 900); assert.equal(g.tier, 'low'); });
test('a pause is not slowness', () => { const g = new Governor('high'); for (let i = 0; i < 600; i++) g.frame(i % 20 ? 16.7 : 900); assert.equal(g.scale, 1); assert.equal(g.tier, 'high'); });
test('repeated long frames reduce the load even below four frames a second', () => {
  for (const pattern of [[410], [710, 17], [350, 150, 110], [175, 180, 510, 193, 109, 73]]) {
    const g = new Governor('high');
    for (let i = 0; i < 160; i++) g.frame(pattern[i % pattern.length]);
    assert.equal(g.tier, 'low', pattern.join(','));
    assert.ok(g.half);
    assert.equal(g.scale, .65);
    // Without another pause, a real recovery can still climb back.
    callbacks(g, 60, 600);
    assert.equal(g.tier, 'high');
    assert.equal(g.scale, 1);
  }
});
test('a scene change or two long callbacks followed by normal delivery do not drop a tier', () => {
  const g = new Governor('medium');
  for (let i = 0; i < 90; i++) {
    assert.equal(g.frame(8400), false);
    assert.equal(g.frame(480), false);
    for (let n = 0; n < 130; n++) assert.equal(g.frame(16), false);
  }
  for (const invalid of [0, -1, NaN, Infinity]) assert.equal(g.frame(invalid), false);
  assert.equal(g.tier, 'medium');
  assert.equal(g.scale, 1);
});
test('a phone never begins with the finest kind, and never climbs to it by itself', () => {
  assert.equal(firstTier({ touch: true, short: 390 }), 'medium'); assert.equal(firstTier({ touch: true, short: 820 }), 'medium'); assert.equal(firstTier({ touch: true, short: 1024 }), 'high');
  assert.equal(firstTier({ touch: false, short: 900 }), 'high'); assert.equal(firstTier({ touch: false, short: 900, memory: 4 }), 'medium'); assert.equal(firstTier({ touch: false, short: 900, memory: 8 }), 'high');
  const g = new Governor(firstTier({ touch: true, short: 390 })); run(g, phone(4), 900); assert.equal(g.tier, 'medium');
});
test('a small screen gets finer dots, and still fewer of them than a large one', () => {
  const dots = (tier: 'high' | 'medium' | 'low', ratio: number, w: number, h: number) => w * h * fineness(tier, ratio, w, h) ** 2;
  assert.equal(fineness('medium', 3, 390, 844), 2); assert.equal(fineness('medium', 3, 844, 390), 2); assert.equal(fineness('medium', 2, 1440, 900), 1.5); assert.equal(fineness('low', 3, 390, 844), 1.5); assert.equal(fineness('high', 1, 1440, 900), 1); assert.equal(fineness('high', 3, 1440, 900), 2);
  for (const t of ['medium', 'low'] as const) assert.ok(dots(t, 3, 390, 844) < dots(t, 3, 1440, 900));
});

// Hand the governor each animation callback, including ones that arrive too
// soon after a draw. The renderer sees only the interval between draws.
function callbacks(g: Governor, hz: number, seconds: number, train = true, jitter = 0) {
  let last = 0, changes = 0; const intervals: number[] = [];
  for (let n = 1; n <= hz * seconds; n++) {
    const now = n * 1000 / hz + jitter * (n % 2 ? 1 : -1), dt = now - last;
    if (!g.due(dt)) continue;
    last = now; intervals.push(dt);
    if (train && g.frame(dt)) changes++;
  }
  return { changes, intervals };
}

test('a low power browser at 30 Hz still presents every callback', () => {
  const g = new Governor('medium'), { changes, intervals } = callbacks(g, 30, 600, true, 1.1);
  assert.ok(g.half); assert.equal(intervals.length, 18000); assert.ok(changes < 22);
  assert.ok(Math.max(...intervals) < 36);
});

test('the lower cadence tracks elapsed time on fast, capped and uneven displays', () => {
  for (const hz of [24, 30, 40, 60, 90, 120, 144]) {
    const g = new Governor('low'); g.half = true;
    const { intervals } = callbacks(g, hz, 60, false);
    assert.ok(Math.abs(intervals.length - Math.min(hz, 30) * 60) <= 1, hz + ' Hz gave ' + intervals.length);
    if (hz % 30 === 0) assert.ok(intervals.every(dt => Math.abs(dt - 1000 / 30) < .01));
    assert.ok(g.due(900)); assert.equal(g.due(1000 / 60), false);
  }
});

test('even a prolonged slowdown can recover the requested cadence and sharpness', () => {
  const g = new Governor('medium');
  callbacks(g, 20, 60);
  assert.equal(g.tier, 'low'); assert.ok(g.half); assert.equal(g.scale, .65);
  const { intervals } = callbacks(g, 60, 900);
  assert.equal(g.tier, 'medium'); assert.ok(!g.half); assert.equal(g.scale, 1);
  assert.ok(intervals.slice(-600).every(dt => dt < 17));
});

test('the game tick delivers the accumulated time, including after a skipped callback', () => {
  const raf = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
  const seen: number[] = [], app = Object.assign(Object.create(App.prototype), {
    settings: { mode: 'stage' }, stage: {}, pace: new Governor('medium'), last: 100, rush: 1,
    step(dt: number) { seen.push(dt); },
  });
  app.pace.half = true;
  try {
    Object.defineProperty(globalThis, 'requestAnimationFrame', { configurable: true, value: () => 0 });
    for (const hz of [30, 60, 120]) {
      seen.length = 0;
      const at = app.last;
      for (let n = 1; n <= 2 * hz; n++) app.tick(at + n * 1000 / hz);
      assert.equal(seen.length, 60, hz + ' Hz');
      assert.ok(seen.every(dt => Math.abs(dt - 1 / 30) < .00001));
      assert.equal(app.last, at + 2000);
    }
    app.tick(app.last + 1600);
    assert.equal(seen.at(-1), .1, 'a long interruption does not jump ahead');
  } finally {
    if (raf) Object.defineProperty(globalThis, 'requestAnimationFrame', raf);
    else Reflect.deleteProperty(globalThis, 'requestAnimationFrame');
  }
});

test('only a sustained stall in a playing scene gets extra bounded updates before the next picture', () => {
  const raf = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
  const seen: [number, number][] = [];
  const app = Object.assign(Object.create(App.prototype), {
    settings: { mode: 'stage' }, stage: {}, performer: { playing: true }, last: 100, rush: 1,
    step(dt: number, draw = true, parts = 1) { assert.ok(draw); seen.push([dt, parts]); },
  });
  const tick = (ms: number) => app.tick(app.last + ms);
  try {
    Object.defineProperty(globalThis, 'requestAnimationFrame', { configurable: true, value: () => 0 });
    tick(2700); tick(17); tick(1200); tick(600);
    assert.deepEqual(seen, [[.1, 1], [.017, 1], [.1, 1], [.1, 1]]);
    tick(800); tick(230);
    assert.deepEqual(seen.slice(-2), [[.3, 3], [.23, 3]]);
    assert.equal(seen.length, 6, 'six pictures, even with intermediate updates');
    app.performer.playing = false;
    for (let i = 0; i < 6; i++) tick(1000);
    assert.ok(seen.slice(-6).every(([dt, n]) => dt === .1 && n === 1), 'a decision never runs on');
    app.performer.playing = true;
    tick(1300); tick(1300);
    app.paused = true; tick(10000);
    app.paused = false; tick(1100);
    assert.deepEqual(seen.at(-1), [.1, 1], 'discard accumulated delays across a pause');
    app.held = { id: 'sail' };
    for (let i = 0; i < 4; i++) tick(1000);
    assert.deepEqual(seen.at(-1), [.1, 1], 'the player still controls the bell');
    app.held = null; app.rush = 2; tick(1400);
    assert.deepEqual(seen.at(-1), [.4, 1]);
  } finally {
    if (raf) Object.defineProperty(globalThis, 'requestAnimationFrame', raf);
    else Reflect.deleteProperty(globalThis, 'requestAnimationFrame');
  }
});

test('an automatic start can shed the reflection before the model queue is empty', t => {
  const doc = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const page = { hidden: false };
  Object.defineProperty(globalThis, 'document', { configurable: true, value: page });
  t.after(() => {
    if (doc) Object.defineProperty(globalThis, 'document', doc);
    else Reflect.deleteProperty(globalThis, 'document');
  });
  const changes: string[] = [];
  const app = Object.assign(Object.create(App.prototype), {
    auto: false, shop: { owing: 10 },
    stage: {
      tier: 'medium', dark: 1,
      setTier(tier: string) { this.tier = tier; changes.push(tier); },
      sharpen(scale: number) { assert.ok(scale <= 1 && scale >= .65); },
    },
  });
  const warm = () => [6600, 192, 475, 523, 374, 3800, 4500].forEach(ms => app.govern(ms));
  warm();
  assert.deepEqual(changes, [], 'manual setting');
  page.hidden = app.auto = true;
  warm();
  assert.deepEqual(changes, [], 'background page');
  page.hidden = false;
  for (let i = 0; i < 4; i++) {
    app.govern(2100); app.govern(1660);
    for (let n = 0; n < 12; n++) app.govern(380);
  }
  assert.deepEqual(changes, [], 'a pair of stalls while assets are arriving');
  warm();
  assert.deepEqual(changes, ['low']);
  assert.ok(app.pace.half && app.pace.scale < 1);
  for (let i = 0; i < 600; i++) app.govern(16);
  assert.equal(app.stage.tier, 'low', 'no upward probe behind a busy door');
  app.shop.owing = 0;
  app.stage.dark = 0;
  for (let i = 0; i < 4800; i++) app.govern(16.7);
  assert.deepEqual(changes, ['low', 'medium'], 'recovers only as far as the original phone setting');
});
