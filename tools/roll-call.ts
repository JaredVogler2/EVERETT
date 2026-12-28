#!/usr/bin/env node
// Compare a change to the daily timetable against a separate copy of
// the same rules. See evidence/town-revision.md for the reference build.
// node tools/roll-call.ts --before .cache/before
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { castId } from '../src/core/cast.ts';
import { DAY, START, YEAR } from '../src/core/clock.ts';
import { Town } from '../src/core/town/index.ts';

const { values } = parseArgs({ options: { before: { type: 'string' } } });
if (!values.before) throw Error('Supply --before and the root of the previous source tree');
const from = pathToFileURL(resolve(values.before, 'src/core/town/index.ts'));
const { Town: Before } = await import(from.href) as typeof import('../src/core/town/index.ts');
assert.notEqual(Before, Town, 'The two source trees must be different');

function visit(make: typeof Town, seed: number, absence: boolean) {
  const t = make.create(seed), day = START + 3 * DAY, pilot = castId('bram');
  for (let i = 1; i < 6; i++) assert.ok(t.runs(START + i * DAY).length);
  const start = performance.now(), cost = process.cpuUsage();
  if (absence) {
    // Ask before and after an absence. The roster is already warm.
    t.advance(day + 470);
    t.runs(day);
    assert.ok(t.tell({ k: 'absent', who: pilot, at: 'station', until: day + DAY }).ok);
    t.runs(day);
    t.advance(day + 1331);
  }
  t.advance(START + 5 * YEAR);
  const wall = Math.round(performance.now() - start), { user, system } = process.cpuUsage(cost);
  const cpu = Math.round((user + system) / 1000), digest = t.digest(), living = t.census().living;
  const dates = absence ? [0, 1, 3, 8, 22, 89, 180, 500, 760, 1834, 5 * 365 - 1] : [];
  const samples = dates.map(d => {
    const time = START + d * DAY;
    return [t.runs(time), t.journeys(time), t.present('launch', time + 1331), t.whereabouts(pilot, time + 1430)];
  });
  return { wall, cpu, records: { digest, living, samples } };
}

const results = { before: [] as number[], after: [] as number[] };
const seeds = [11, 11, 11, 1, 7, 19, 63, 102, 132, 4, 77, 111];
for (const [i, seed] of seeds.entries()) {
  // Alternate which version goes first. Report but omit both warmups
  // from the summary. The regular time.test.ts wall budget still applies.
  const order: (keyof typeof results)[] = ['before', 'after'];
  let reference: ReturnType<typeof visit> | undefined;
  for (const version of i % 2 ? order.reverse() : order) {
    const v = visit(version === 'before' ? Before : Town, seed, i >= 3);
    console.log(i, seed, version, v.wall, 'wall ms', v.cpu, 'cpu ms', v.records.digest, v.records.living);
    if (i >= 2) results[version].push(v.cpu);
    if (reference) assert.deepEqual(v.records, reference.records, 'Changed history for seed ' + seed);
    else reference = v;
  }
}
for (const [version, costs] of Object.entries(results)) {
  console.log(version, costs.join(','), 'mean', costs.reduce((a, b) => a + b, 0) / costs.length, 'cpu ms');
}
