import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START } from '../../src/core/clock.ts';
import { Town } from '../../src/core/town/index.ts';
import { id, must, small, town } from './kit.ts';

test('the two pupils ill in bed on day 370 take no seats on either crossing', () => {
  const t = town(22), day = 370 * DAY;
  t.advance(day + DAY);
  const trips = t.journeys(day);
  for (const p of [787, 1083]) {
    assert.equal(t.whereabouts(p, day + 490).note, 'ill in bed');
    assert.equal(t.whereabouts(p, day + 1005).note, 'ill in bed');
    assert.ok(!trips.some(j => j.who === p));
  }
  const runs = t.runs(day).filter(r => r.id === 1 || r.id === 11);
  assert.deepEqual(runs.map(r => [r.at, r.riders]), [[490, 26], [1005, 24]]);
  for (const r of runs) for (const m of [r.at, r.arrives - 1]) {
    const passengers = t.present('ferry', day + m, Infinity).filter(w => w.doing !== 'working');
    assert.equal(passengers.length, r.riders);
  }
});

const monday = START + 3 * DAY, pupil = 149;
const schoolTrips = (t: Town, day: number) => t.journeys(day).filter(j => j.who === pupil && (j.to === 'school' || j.from === 'school'));

test('back by nine still means missing school if the walk to the boat has already begun', () => {
  for (const call of [false, true]) {
    const t = small(2);
    if (call) must(t, { k: 'crossing', way: 'call', nights: 7, by: id('priya') });
    const leave = t.day(pupil, monday).find(w => w.doing === 'commuting')!.from;
    const deck = call ? 'launch' : 'ferry', aboard = t.day(pupil, monday).find(w => w.spot === deck)!;
    assert.equal(schoolTrips(t, monday).length, 2);
    for (const until of [leave, leave + 1, aboard.from + 1, monday + 540]) {
      const u = t.clone(), caught = until === leave;
      must(u, { k: 'absent', who: pupil, at: 'gate', until });
      assert.equal(schoolTrips(u, monday).length, caught ? 2 : 0);
      assert.equal(u.whereabouts(pupil, aboard.until - 1).spot === deck, caught);
      assert.equal(u.whereabouts(pupil, monday + 540).spot === 'school', caught);
    }
  }
});

test('a saved count survives the new school roll, including when the diary is resumed in steps', () => {
  for (const minute of [239, 240, 540]) {
    const t = small(2);
    must(t, { k: 'absent', who: pupil, at: 'gate', until: monday + 2 * DAY });
    t.advance(monday + minute);
    const packed = t.pack();
    delete packed.plain.schoolFrom; // rules 8
    const old = Town.unpack(packed), resumed = Town.unpack(old.pack()), digest = old.digest();
    const journeys = (u: Town) => [monday, monday + DAY].map(day => schoolTrips(u, day).length);
    assert.deepEqual(journeys(old), [2, 2]);
    const until = monday + DAY + 540;
    assert.equal(old.advance(until, 0), false);
    assert.equal(old.digest(), digest);
    assert.equal(resumed.digest(), digest);
    old.advance(old.now + 1);
    assert.deepEqual(journeys(old), [minute < 240 ? 0 : 2, 0]);
    const saved = Town.unpack(old.pack());
    saved.advance(until);
    while (!resumed.advance(until, 1)) { /* one wake at a time */ }
    assert.equal(saved.digest(), resumed.digest());
    assert.deepEqual(journeys(resumed), journeys(old));
  }
});

test('a hold before the count leaves room for a known absence, even without reopening the save', () => {
  const t = small(2), count = t.queue(Infinity).find(e => e.what === 'sample')!.t, day = count - 240;
  t.advance(day);
  assert.equal(schoolTrips(t, day).length, 2);
  const bus = t.runs(day).find(r => r.from === 'shelter')!;
  must(t, { k: 'held', what: 'bus', at: bus.at, minutes: 2, by: id('priya') });
  must(t, { k: 'absent', who: pupil, at: 'gate', until: day + DAY });
  const saved = Town.unpack(t.pack());
  t.advance(count);
  saved.advance(count);
  assert.equal(schoolTrips(t, day).length, 0);
  assert.equal(t.digest(), saved.digest());
});

test('the pupil and the board both see a ferry held after the count', () => {
  const t = small(2);
  t.advance(monday + 480);
  assert.equal(t.whereabouts(pupil, monday + 490).spot, 'ferry');
  const run = t.runs(monday).find(r => r.at === 490 && r.from === 'yardPierHead')!;
  must(t, { k: 'held', what: 'boat', at: run.at, minutes: 2, by: id('priya') });
  assert.equal(t.runs(monday).find(r => r.id === run.id)!.at, 492);
  assert.equal(t.whereabouts(pupil, monday + 490).spot, 'yardPierHead');
  assert.equal(t.whereabouts(pupil, monday + 492).spot, 'ferry');
  assert.deepEqual(t.runs(monday), t.clone().runs(monday));
});
