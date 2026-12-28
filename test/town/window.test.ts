// Reusing yesterday must have the same effect as working out the two
// previous nights from the assignment book with no questions asked before.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY, START, YEAR, dayOf } from '../../src/core/clock.ts';
import { Looker } from '../../src/core/town/day.ts';
import { Town } from '../../src/core/town/index.ts';
import type { State } from '../../src/core/town/state.ts';
import { id, must, small, town } from './kit.ts';

const state = (town: Town) => (town as unknown as { s: State }).s;

test('a longer roll of riders keeps the old seats and gives newcomers their place in line', () => {
  const t = town(11);
  const first = t.now;
  const week = (from: number) => Array.from({ length: 7 }, (_, i) => {
    const when = from + i * DAY;
    // Compute each timetable after the day, never as a forecast.
    const journeys = t.journeys(when), order = journeys.map(j => j.who);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    return { journeys, runs: t.runs(when) };
  });
  t.advance(first + 8 * DAY);
  const before = week(first + DAY);
  const ids = (days: typeof before) => new Set(days.flatMap(d => d.journeys.map(j => j.who)));
  const then = ids(before);
  t.advance(first + 2 * YEAR);
  const later = t.now - 8 * DAY, after = week(later), now = ids(after);
  assert.ok([...now].some(id => !then.has(id)));
  const living = new Set(t.living());
  assert.ok([...then].some(id => !living.has(id)));
  assert.deepEqual(week(first + DAY), before);
  // Rebuilding the index from a long assignment book must give the
  // same order as extending it while the town grows.
  const copy = Town.unpack(t.pack());
  for (const [i, day] of after.entries()) {
    assert.deepEqual(copy.journeys(later + i * DAY), day.journeys);
    assert.deepEqual(copy.runs(later + i * DAY), day.runs);
  }
});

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

test('the dawn count can stand through a neighbour’s absence, and the pilot still gets the call', () => {
  const t = small(7), monday = START + 3 * DAY, d = dayOf(monday);
  t.advance(monday + 510);
  const s = state(t), look = new Looker(s), board = look.day(d);
  assert.ok(board.dispatch > 510 && !board.noPilot);
  const spare = t.living().find(p => {
    const j = t.person(p)!.job;
    return j?.spot === 'wheelhouse' && j.start === 470;
  })!;
  const away = (who: number) => {
    must(t, { k: 'absent', who, at: 'station', until: monday + DAY });
    look.stamp++;
    const now = look.day(d);
    assert.deepEqual(now, new Looker(s).day(d), 'fresh count after ' + who + ' left');
    return now;
  };
  assert.ok(away(id('kit')).rec === board.rec, 'repeated a settled passenger count');
  const changed = away(id('bram'));
  assert.ok(changed.rec !== board.rec && changed.cover?.has(spare));
  const tied = away(spare);
  assert.equal(tied.noPilot, true);
  assert.equal(board.noPilot, false);
  t.advance(monday + DAY + 480);
  look.stamp++;
  assert.deepEqual(look.day(d + 1), new Looker(s).day(d + 1));
});

test('after a day without a question, yesterday can still begin at the right stop', () => {
  const t = small(11, 1), s = state(t);
  let hits = 0;
  for (let d = dayOf(t.now) - 31; d < dayOf(t.now) - 2; d += 2) {
    const book = new Looker(s), first = book.day(d), later = book.day(d + 2);
    assert.deepEqual(later, new Looker(s).day(d + 2));
    if (later.last?.last?.rec === first.rec) hits++;
    assert.deepEqual(first, new Looker(s).day(d));
  }
  assert.ok(hits > 0, 'the first of the two nights was never reused');
});

test('asking about a minute before a new neighbour arrived gives the same answer after a reload', () => {
  const t = small(7), then = START + DAY + 510;
  t.advance(then + DAY);
  const next = state(t).people.n + 1;
  const book = new Looker(state(t));
  book.at(then);
  const older = t.whereabouts(id('kit'), then);
  t.advance(then + 2 * YEAR);
  assert.ok(state(t).people.row[next], 'a new neighbour was registered');
  const copy = Town.unpack(t.pack());
  const before = copy.whereabouts(next, then);
  book.stamp++;
  assert.equal(book.one(next, then), new Looker(state(t)).one(next, then));
  assert.equal(before.doing, 'gone');
  assert.deepEqual(t.whereabouts(next, then), before);
  assert.deepEqual(t.whereabouts(id('kit'), then), older);
});

test('a launch stays provisional up to and including its departure minute', () => {
  const monday = START + 3 * DAY, d = dayOf(monday);
  for (const extra of [0, 1]) {
    const t = small(7), s = state(t), history = new Looker(s);
    t.advance(monday + 510);
    const morning = history.day(d);
    assert.ok(morning.dispatch && !morning.noPilot);
    const when = monday + morning.dispatch + extra;
    t.advance(when);
    history.stamp++;
    const plan = history.day(d);
    assert.deepEqual(plan, new Looker(s).day(d));
    must(t, { k: 'absent', who: id('bram'), at: 'station', until: monday + DAY });
    history.stamp++;
    const last = history.day(d);
    assert.equal(last.noPilot, extra === 0);
    assert.deepEqual(last, new Looker(s).day(d));
    assert.equal(plan.noPilot, false);
    const restored = state(Town.unpack(t.pack()));
    assert.deepEqual(last, new Looker(restored).day(d));
  }
});
