// Five interrupted days found across the thirty-year towns. Build them from
// birth and timetables, without inserting missed boats or changing anyone's job.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY } from '../../src/core/clock.ts';
import { Town } from '../../src/core/town/index.ts';

function morning(seed: number, d: number, pid: number) {
  const t = Town.create(seed), zero = d * DAY;
  t.advance(zero + 12 * 60);
  const diary = (town = t) => town.day(pid, zero)
    .map(x => [x.from - zero, x.until - zero, x.spot, x.doing, x.note] as const);
  return { t, zero, diary };
}

test('a third birthday halfway through the morning cannot put a child straight in school', () => {
  const { t, zero, diary } = morning(69, 4044, 2797);
  assert.equal(t.person(2797)!.born % DAY, 505);
  // A save already at noon still has the day it lived, including
  // the old discontinuity. Changing the rules cannot change that day.
  const saved = t.pack();
  delete saved.plain.scheduleFrom;
  const old = Town.unpack(saved), atNoon = diary(old);
  assert.deepEqual(atNoon.find(x => x[0] === 505)?.slice(2, 4), ['school', 'school']);
  assert.equal(old.pack().plain.scheduleFrom, 0);
  old.advance(zero + 2 * DAY);
  assert.equal(old.pack().plain.scheduleFrom, zero + DAY);
  assert.deepEqual(diary(Town.unpack(old.pack())), atNoon);

  t.advance(zero + DAY);
  const now = diary();
  assert.deepEqual(now.find(x => x[0] === 490), [490, 900, 'marshRow', 'caring', 'with the minder']);
  assert.ok(now.every(x => x[2] === 'marshRow'));
});

for (const [seed, d, pid, shift, post, leave] of [
  [78, 6534, 2827, 750, 'wheelhouse', 749],
  [85, 4271, 2026, 795, 'bus', 795],
] as const) {
  test('a late relief at the ' + post + ' waits where the previous watch slept', () => {
    const { t, zero, diary } = morning(seed, d, pid);
    t.advance(zero + DAY);
    const day = diary();
    assert.deepEqual(day[0].slice(0, 4), [0, 380, 'shelter', 'sleeping']);
    assert.deepEqual(day[1].slice(0, 4), [380, leave, 'shelter', 'waiting']);
    if (leave < shift) assert.deepEqual(day[2].slice(0, 4), [leave, shift, 'shelter', 'commuting']);
    assert.deepEqual(day.find(x => x[2] === post)?.slice(0, 4), [shift, post === 'bus' ? 1232 : 1191, post, 'working']);
  });
}

test('ill on the way out of the station, the sorter reaches the turn before setting off for bed', () => {
  const { t, zero, diary } = morning(87, 3980, 877);
  t.advance(zero + DAY);
  const day = diary();
  assert.deepEqual(day.filter(x => x[0] >= 841 && x[0] < 864).map(x => x.slice(0, 4)), [
    [841, 854, 'station', 'commuting'], [854, 863, 'frontSouth', 'commuting'], [863, 864, 'marshRow', 'commuting'],
  ]);
  assert.deepEqual(day.find(x => x[4] === 'ill in bed'), [864, 1230, 'marshRow', 'home', 'ill in bed']);
});

test('a machinist discharged from the clinic gets home and can still take the 12.35 ferry to work', () => {
  const { t, zero, diary } = morning(77, 10301, 3770);
  t.advance(zero + DAY);
  const day = diary();
  assert.equal(day[0][4], 'at the clinic');
  assert.deepEqual(day.slice(3, 9).map(x => x.slice(0, 4)), [
    [677, 746, 'riseFoot', 'home'], [746, 747, 'riseFoot', 'commuting'],
    [747, 755, 'landing', 'waiting'], [755, 764, 'ferry', 'commuting'],
    [764, 765, 'yardPierHead', 'commuting'], [765, 1337, 'floor', 'working'],
  ]);
  assert.equal(day.find(x => x[2] === 'launch')?.[0], 1350);
  assert.deepEqual(day.at(-1)?.slice(2, 4), ['riseFoot', 'sleeping']);
});
