// The town is a function of its seed and what was done to it. Not of who was looking, or how long the pauses were.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAST } from '../../src/core/cast.ts';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import { Town } from '../../src/core/town/index.ts';
import { faults, must, small, town } from './kit.ts';

test('more than two thousand people live here on the first morning, and nobody is a number twice', () => {
  const t = town(7), live = t.living(), c = t.census(), names = new Set<string>(); assert.ok(live.length >= 2048, String(live.length)); assert.equal(new Set(live).size, live.length);
  for (const p of CAST) if (p.key !== 'etta') { const v = t.person(p.id)!; assert.equal(v.first, p.first); assert.ok(live.includes(p.id), `${p.first} is not here`); } assert.ok(live.every(p => p < 39 || p >= 64));
  for (const p of live) { const v = t.person(p)!; assert.equal(v.id, p); assert.ok(v.home && v.household.includes(p) && v.age >= 0 && v.age < 105); names.add(`${v.first} ${v.last}`); assert.notEqual(t.whereabouts(p, START + 600).doing, 'gone'); }
  assert.ok(names.size > live.length * .95, `${names.size} names`); assert.deepEqual(faults(t), []); assert.ok(c.working > 900 && c.children > 350 && c.retired > 150 && c.vacant > 10 && c.meanTies > 4 && c.solitary > 0 && c.bridges > 0);
  assert.equal(Town.create(7).digest(), t.digest()); assert.notEqual(Town.create(8).digest(), t.digest());
});

test('however the years are cut up, it is the same town', () => {
  const to = START + 3 * YEAR + 12_345, whole = small(4), steps = small(4), days = small(4); whole.advance(to);
  let k = 0, calls = 0; while (!steps.advance(to, 1 + (k = k * 7919 + 13 & 1023) % 61)) calls++; assert.ok(calls > 100, `${calls} calls`); assert.equal(steps.digest(), whole.digest());
  for (let t = START; t < to; t += 997) days.advance(t); days.advance(to); assert.equal(days.digest(), whole.digest());
  // Stopped half way through a night, asked for less, and asked for nothing.
  assert.equal(whole.advance(to - 5 * DAY), true); assert.equal(whole.now, to); assert.equal(whole.advance(to + 90 * DAY, 0), false); assert.equal(whole.advance(to + 90 * DAY), true); days.advance(to + 90 * DAY); assert.equal(days.digest(), whole.digest());
});

test('a town that is watched all day long does nothing different', () => {
  const to = START + 2 * YEAR, alone = small(5), seen = small(5); alone.advance(to);
  for (let t = START; t < to; t += 19 * DAY + 411) {
    seen.advance(t); const live = seen.living(), was = seen.digest();
    for (let k = 0; k < 9; k++) { const p = live[(k * 7919 + t) % live.length]; seen.person(p); seen.plate(p); seen.beliefs(p); seen.day(p, t); seen.routines(p); seen.whereabouts(p, t - 3 * DAY); seen.whereabouts(p, t + 2 * DAY + 77); seen.events({ who: p }); }
    seen.present('landing', t + 60); seen.present('hall', Math.max(START, t - 200 * DAY)); seen.sailings(); seen.census(); seen.queue(9); seen.journeys(t); seen.runs(t); seen.bridges(); seen.solitary(); seen.applications(); seen.homes({ vacant: true }); seen.money(); seen.pack(); assert.equal(seen.digest(), was);
  }
  seen.advance(to); assert.equal(seen.digest(), alone.digest());
});

test('a copy goes its own way, and a packed town takes up where it was', () => {
  const t = small(6, 1), was = t.digest(), copy = t.clone(), box = structuredClone(t.pack()), out = Town.unpack(box); assert.equal(copy.digest(), was); assert.equal(out.digest(), was); assert.equal(out.now, t.now);
  must(copy, { k: 'die', who: copy.living()[50], spot: 'landing' }); copy.advance(t.now + YEAR); assert.equal(t.digest(), was, 'the first one felt nothing');
  t.advance(START + 4 * YEAR); out.advance(START + 4 * YEAR); assert.equal(out.digest(), t.digest()); assert.notEqual(copy.digest(), was);
  // Copied and packed half way through a day's wake-ups.
  const mid = small(6); mid.advance(START + 200 * DAY, 1234); const a = mid.clone(), b = Town.unpack(structuredClone(mid.pack())); for (const x of [mid, a, b]) x.advance(START + YEAR); assert.equal(a.digest(), mid.digest()); assert.equal(b.digest(), mid.digest());
});

test('quick enough to try another history while you wait', () => {
  // Three to five times what it takes on a quiet machine, and the best of a few tries, because this one may be busy. A slip in the wrong place costs far more than that.
  const time = (f: (k: number) => void, k: number): number => { const t0 = performance.now(); f(k); return performance.now() - t0; }, best = (n: number, f: (k: number) => void): number => Math.min(...Array.from({ length: n }, (_, k) => time(f, k)));
  const made = town(11); assert.ok(best(3, () => { Town.create(11); }) < 250, 'making one'); let t = made.clone(); assert.ok(best(2, () => { t = made.clone(); t.advance(START + 5 * YEAR); }) < 1500, 'five years'); assert.ok(best(8, () => { t.clone(); }) < 10, 'copying one'); const box = t.pack(); assert.ok(best(4, () => { t = Town.unpack(box); }) < 60, 'unpacking one');
  // Saying who somebody is with means working out where everybody is, once for each minute asked about.
  const live = t.living(), noon = t.now - 9 * DAY + 720; assert.ok(best(2, d => { for (let k = 0; k < 200; k++) t.whereabouts(live[k * 5], noon - d * DAY); }) < 500, 'asking after people'); assert.ok(best(2, d => { for (let k = 0; k < 40; k++) t.whereabouts(live[k * 5], noon + d * 60 + k); }) < 500, 'asking after them minute by minute'); assert.ok(best(3, d => { for (let k = 0; k < 40; k++) t.events({ who: live[k * 7 + d], limit: 20 }); }) < 100, 'asking what happened');
});
