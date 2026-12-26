// The pace keeper: what it gives up, in what order, and whether it ever stops fidgeting.
import assert from 'node:assert/strict'; import { test } from 'node:test';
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
