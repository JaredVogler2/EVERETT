import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START } from '../../src/core/clock.ts';
import { Town } from '../../src/core/town/index.ts';
import { id, must, small } from './kit.ts';

test('the inspector still in bed at 8:25 takes neither a seat nor a return ticket', () => {
  const t = Town.create(48, { residents: 120 }), day = 866 * DAY, who = 139;
  t.advance(day + DAY);
  assert.equal(t.person(who)?.job?.start, 540);
  assert.equal(t.whereabouts(who, day + 505).note, 'ill in bed');
  assert.equal(t.whereabouts(who, day + 505).until, day + 524);
  assert.equal(t.day(who, day).some(w => w.doing === 'working'), false);
  assert.deepEqual(t.journeys(day).filter(j => j.who === who), []);
  const run = t.runs(day).find(r => r.at === 505)!;
  assert.equal(run.riders, 15);
  for (const at of [run.at, run.arrives - 1]) {
    const aboard = t.present('ferry', day + at, Infinity).filter(w => w.doing !== 'working');
    assert.equal(aboard.length, run.riders);
  }
});

const monday = START + 3 * DAY, worker = 76;
const trips = (t: Town, day: number) => t.journeys(day).filter(j => j.who === worker);

test('missing the walk to the bus cancels the shift across the water, including by launch', () => {
  for (const call of [false, true]) {
    const t = small(2);
    if (call) must(t, { k: 'crossing', way: 'call', nights: 7, by: id('priya') });
    const route = t.day(worker, monday), leave = route.find(w => w.doing === 'commuting')!.from;
    const deck = call ? 'launch' : 'ferry', aboard = route.find(w => w.spot === deck)!;
    const bus = route.find(w => w.spot === 'bus')!;
    assert.ok(leave < bus.from && bus.until < aboard.from);
    for (const until of [leave, leave + 1, bus.until, aboard.from, monday + 540]) {
      const u = t.clone(), caught = until === leave;
      must(u, { k: 'absent', who: worker, at: 'station', until });
      const what = (call ? 'launch' : 'ferry') + ' until ' + (until - monday);
      assert.equal(trips(u, monday).length, caught ? 2 : 0, what);
      assert.equal(u.whereabouts(worker, bus.from).spot === 'bus', caught, what);
      assert.equal(u.whereabouts(worker, aboard.from).spot === deck, caught, what);
      assert.equal(u.whereabouts(worker, monday + 540).spot === 'floor', caught, what);
    }
  }
});

test('an old passenger list is left alone after dawn and adapts before the next count', () => {
  for (const minute of [239, 240, 540]) {
    const t = small(2);
    must(t, { k: 'absent', who: worker, at: 'station', until: monday + 520 });
    t.advance(monday + minute);
    const packed = t.pack();
    delete packed.plain.boardFrom; // rules 10, with the old count
    const old = Town.unpack(packed), stepped = Town.unpack(old.pack()), digest = old.digest();
    assert.equal(trips(old, monday).length, 2);
    const until = monday + DAY + 540;
    assert.equal(old.advance(until, 0), false);
    assert.equal(old.digest(), digest);
    old.advance(old.now + 1);
    assert.equal(trips(old, monday).length, minute < 240 ? 0 : 2);
    const saved = Town.unpack(old.pack());
    saved.advance(until);
    while (!stepped.advance(until, 1)) { /* one wake at a time */ }
    assert.equal(saved.digest(), stepped.digest());
    assert.equal(trips(saved, monday).length, minute < 240 ? 0 : 2);
    assert.equal(trips(saved, monday + DAY).length, 2);
  }
});
