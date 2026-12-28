// Reusing yesterday must have the same effect as working out the two
// previous nights from the assignment book with no questions asked before.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY, dayOf } from '../../src/core/clock.ts';
import { Looker } from '../../src/core/town/day.ts';
import { Town } from '../../src/core/town/index.ts';
import type { State } from '../../src/core/town/state.ts';
import { id, must, town } from './kit.ts';

const state = (town: Town) => (town as unknown as { s: State }).s;

test('the same riders, missed boats and relief watches in either order, including after a move to small boats', () => {
  const t = town(7, 1), changed = dayOf(t.now);
  must(t, { k: 'crossing', by: id('priya'), way: 'call', nights: 2 });
  t.advance(t.now + 24 * DAY);
  must(t, { k: 'crossing', by: id('priya'), way: 'boats' });
  t.advance(t.now + 23 * DAY);
  const sum = t.digest();
  for (const copy of [t, Town.unpack(t.pack())]) {
    const s = state(copy), history = new Looker(s);
    const days = Array.from({ length: 65 }, (_, i) => changed - 19 + i);
    let reused = 0, rebuilt = 0, called = 0, missed = 0;
    for (const d of days) {
      const day = history.day(d), reference = new Looker(s).day(d);
      assert.deepEqual(day, reference, 'calendar on day ' + d);
      assert.equal(day.last!.last!.last, null);
      if (d > days[0]) {
        const yesterday = history.day(d - 1);
        if (day.last?.rec === yesterday.rec) reused++;
        else rebuilt++;
        assert.deepEqual(yesterday, new Looker(s).day(d - 1), 'yesterday is still intact');
      }
      called += day.called.length;
      for (const n of day.left) missed += n;
    }
    assert.ok(reused && rebuilt && called && missed, JSON.stringify({ reused, rebuilt, called, missed }));
    for (const d of days.reverse()) assert.deepEqual(history.day(d), new Looker(s).day(d), 'backwards, day ' + d);
    assert.equal(copy.digest(), sum);
  }
});

test('a forecast must not become a past crossing after a timetable change', () => {
  const t = town(7, 1), s = state(t), history = new Looker(s), next = dayOf(t.now) + 1;
  const guess = history.day(next);
  must(t, { k: 'crossing', by: id('priya'), way: 'bridge' });
  t.advance(t.now + 4 * DAY);
  history.stamp++;
  const after = history.day(next + 1);
  assert.notEqual(after.last!.way, guess.way);
  assert.deepEqual(after, new Looker(s).day(next + 1));
  assert.deepEqual(history.day(next), new Looker(s).day(next));
});
