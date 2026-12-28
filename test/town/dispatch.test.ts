// Paper tickets and actual sailings. No passenger should be carried by an
// empty wheel. Never elect a replacement for a watch that someone else took.
import assert from 'node:assert/strict';
import test from 'node:test';
import { boardCount } from '../../tools/board-count.ts';
import { DAY, START } from '../../src/core/clock.ts';
import { Town } from '../../src/core/town/index.ts';
import { LAUNCH, LAUNCH_OVER, LAUNCH_SEATS } from '../../src/core/town/travel.ts';
import { faults, id, must, small, town } from './kit.ts';

const monday = START + 3 * DAY;
const rides = (t: Town, d: number) => t.runs(d).filter(x => x.seats === LAUNCH_SEATS);
const wheel = (t: Town, at: number) => t.present('launch', at).filter(p => p.doing === 'working').map(p => p.pid);
const standby = (t: Town) => t.living().find(p => {
  const j = t.person(p)!.job;
  return j?.spot === 'wheelhouse' && j.start === 470;
})!;
const away = (t: Town, who: number) => must(t, { k: 'absent', who, at: 'station', until: monday + DAY });

test('a morning illness can still call the spare for two, without revising the morning watch', () => {
  const t = small(7);
  t.advance(monday + 510);
  const p = standby(t), morning = wheel(t, monday + 430), board = t.runs(monday);
  assert.deepEqual(wheel(t, monday + 1330), [id('bram')]);
  assert.equal(rides(t, monday).length, 2);
  away(t, id('bram'));
  assert.deepEqual(wheel(t, monday + 430), morning);
  assert.deepEqual(wheel(t, monday + 840), [p]);
  assert.deepEqual(t.runs(monday), board);
  for (const r of rides(t, monday)) {
    assert.deepEqual(wheel(t, monday + r.at), [p]);
    assert.deepEqual(wheel(t, monday + r.arrives - 1), [p]);
  }
  assert.match(t.whereabouts(p, monday + 1330).note!, /standing in/);
  const another = Town.unpack(t.pack());
  another.advance(monday + DAY * 61);
  assert.deepEqual(wheel(another, monday + 1330), [p]);
  assert.deepEqual(another.runs(monday), board);
});

test('when both pilots are away neither late launch sails, and a rules 12 day keeps its tickets', () => {
  const t = small(7);
  t.advance(monday);
  const board = t.runs(monday);
  assert.deepEqual(rides(t, monday).map(r => r.id), [LAUNCH_OVER, LAUNCH]);
  away(t, id('bram')); away(t, standby(t));
  const saved = t.pack();
  delete saved.plain.dispatchFrom;
  const old = Town.unpack(saved);
  assert.deepEqual(old.runs(monday), board);
  old.advance(monday + 3 * DAY);
  assert.equal(old.pack().plain.dispatchFrom, monday + DAY);
  assert.deepEqual(Town.unpack(old.pack()).runs(monday), board);

  const sum = t.digest(), trips = t.runs(monday);
  assert.deepEqual(rides(t, monday), []);
  assert.deepEqual(wheel(t, monday + 1330), []);
  assert.deepEqual(trips.filter(r => r.at < 1330), board.filter(r => r.at < 1330));
  assert.equal(t.digest(), sum);
  const copy = Town.unpack(t.pack());
  copy.advance(monday + 60 * DAY);
  assert.deepEqual(copy.runs(monday), trips);
  assert.equal(rides(copy, monday + DAY).length, 2);
  assert.deepEqual(faults(copy), []);
});

test('town seven has nobody at the late wheel on day 710, even though there was a fare to collect', () => {
  const t = town(7), day = 710 * DAY;
  t.advance(day + DAY - 1);
  const saved = t.pack();
  delete saved.plain.dispatchFrom;
  const old = Town.unpack(saved);
  assert.deepEqual(wheel(t, day + 1330), []);
  assert.deepEqual(rides(old, day).map(r => r.riders), [1, 0]);
  assert.deepEqual(rides(t, day), []);
  assert.deepEqual(Town.unpack(t.pack()).runs(day), t.runs(day));
});

test('a late call leaves the passenger in the shelter, changes the count and explains the missed launch', () => {
  const t = town(7), day = 430 * DAY, rider = 2189;
  t.advance(day + 960); // after the second call, on a day the county is counting
  const early = t.day(rider, day).filter(x => x.until <= t.now);
  assert.deepEqual(rides(t, day).map(r => r.riders), [1, 0]);
  assert.equal(t.whereabouts(rider, day + 1330).spot, 'launch');
  assert.equal(t.queue(Infinity).filter(x => x.what === 'dispatch' && x.t === day + 1330).length, 1);
  const weekly = boardCount(t.pack().logs.boats);
  const absence = must(t, { k: 'absent', who: id('bram'), at: 'station', until: day + DAY });
  assert.equal(t.whereabouts(rider, day + 1330).spot, 'landing');
  const until = day + DAY + 540;
  const earlySave = Town.unpack(t.pack());
  while (!earlySave.advance(until, 3)) { /* allow a save at any hour */ }
  t.advance(day + 1330);
  const atPier = Town.unpack(t.pack());
  t.advance(until);
  atPier.advance(until);
  for (const s of [t, earlySave, atPier]) {
    assert.equal(s.digest(), t.digest());
    assert.deepEqual(s.day(rider, day).filter(x => x.until <= day + 960), early);
    const home = s.journeys(day).find(x => x.who === rider && x.way === 'home')!;
    assert.deepEqual([home.there, home.missed, home.why], [-1, 1330, 'no pilot']);
    assert.deepEqual(rides(s, day), []);
    const packed = s.pack(), counts = packed.small;
    assert.deepEqual(boardCount(packed.logs.boats), weekly);
    assert.equal(counts.riders[LAUNCH_OVER * 12 + 5], 0);
    assert.equal(counts.left[LAUNCH_OVER * 12 + 5], 1);
    const waiting = s.whereabouts(rider, day + 1330);
    assert.match(waiting.note!, /no pilot/);
    assert.deepEqual([waiting.spot, waiting.doing], ['landing', 'waiting']);
    for (const m of [1410, 1441, 1560]) {
      const n = s.whereabouts(rider, day + m);
      assert.deepEqual([n.spot, n.doing], ['shelter', 'sleeping']);
    }
    const missed = s.events({ who: rider, kinds: ['missed'] }).filter(e => e.t === day + 1330);
    assert.equal(missed.length, 1);
    assert.match(missed[0].note!, /no pilot/);
    const posted = s.events({ kinds: ['timetable'] }).find(e => e.t === day + 1330)!;
    assert.ok(posted.why.includes(absence.event));
    assert.ok(missed[0].why.includes(posted.id));
  }
  assert.deepEqual(faults(t), []);
});

test('a fall during a late watch on the moored launch lets the pilot go ashore', () => {
  const t = town(7), d = DAY * 354, p = id('bram');
  t.advance(d + 1023);
  assert.deepEqual(wheel(t, d + 1023), [p]);
  assert.equal(rides(t, d).length, 2);
  t.advance(d + 1024);
  const injury = t.events({ who: p, kinds: ['ill'] }).find(e => e.t === d + 1024)!;
  assert.equal(injury.note, 'a fall');
  const reopen = Town.unpack(t.pack());
  reopen.advance(d + 35 * DAY);
  for (const b of [t, reopen]) {
    assert.deepEqual(wheel(b, d + 1023), [p]);
    assert.deepEqual(wheel(b, d + 1330), []);
    assert.deepEqual(rides(b, d), []);
    assert.equal(b.whereabouts(p, d + 1330).note, 'ill in bed');
    // The launch was still alongside, unlike a passenger mid-crossing.
    const ashore = b.day(p, d).find(x => x.from === d + 1024)!;
    assert.equal(ashore.doing, 'commuting');
    assert.ok(ashore.until < d + 1040);
  }
});

test('a pilot who left town after roll call cannot take either leg that night', () => {
  const t = town(7), day = 430 * DAY;
  t.advance(day + 1000);
  assert.deepEqual(rides(t, day).map(x => x.riders), [1, 0]);
  assert.deepEqual(wheel(t, day + 1000), [id('bram')]);
  must(t, { k: 'leave', who: id('bram') });
  const copy = Town.unpack(t.pack());
  for (const b of [t, copy]) {
    b.advance(day + DAY);
    assert.equal(b.whereabouts(id('bram'), day + 1330).doing, 'gone');
    assert.deepEqual(rides(b, day), []);
    assert.equal(b.pack().small.riders[LAUNCH_OVER * 12 + 5], 0);
    assert.equal(b.whereabouts(2189, day + 1400).spot, 'shelter');
  }
  assert.equal(t.digest(), copy.digest());
});
