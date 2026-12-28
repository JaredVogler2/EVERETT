import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import { sampleResidents } from '../../tools/sample-residents.ts';
import { small } from './kit.ts';

test('a census experiment leaves the town and every earlier appointment alone', () => {
  const t = small(7, 2), before = t.digest(), yesterday = t.now - DAY;
  const { list, days, at, was, full, moved, changed } = sampleResidents(t, 30, yesterday);
  assert.equal(t.now, START + 2 * YEAR);
  assert.equal(t.digest(), before);
  assert.equal(new Set(list).size, 30);
  assert.ok(moved > 0);
  assert.deepEqual(changed, []);
  assert.deepEqual(days, [yesterday, yesterday - YEAR]);
  for (const [k, p] of list.entries()) {
    assert.deepEqual(full[k], t.day(p, yesterday));
    for (const [i, day] of days.entries()) assert.deepEqual(was[i][k], at.map(m => t.whereabouts(p, day + m)));
  }
});

test('a named weekday compares with the same weekday and a small town cannot supply duplicate people', () => {
  const t = small(7, 2), d = t.now - 3 * DAY;
  for (const count of [0, -1, 1.5, NaN, t.living().length + 1]) assert.throws(() => sampleResidents(t, count, d), /distinct residents/);
  assert.deepEqual(sampleResidents(t, 5, d, true).days, [d, d - 364 * DAY]);
});
