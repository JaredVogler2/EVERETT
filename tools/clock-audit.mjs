#!/usr/bin/env node
// Read the eight --keep files from clock-check.mjs. Check that the five clocks
// agreed at every stop, AND that the independent run without a screen ended in
// the very same town. No drawing times or real-device measurements here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EIGHT } from '../src/core/evening.ts';
import { Game } from '../src/core/game.ts';
import { rig } from '../src/content/rig.ts';
import { play } from './evenings.ts';

const folder = process.argv[2];
if (!folder) throw Error('Expected the folder of eight clock runs');
const worlds = new Set(), clocks = ['60', '30', '10', 'ragged', 'paused'];
let steps = 0, pauses = 0, stops = 0, lines = 0;
console.log('evening          stops  lines  pauses  final town');
for (const route of EIGHT) {
  const evening = [route.pilot, route.runner, route.driver].join(',');
  const runs = JSON.parse(readFileSync(join(folder, evening + '.json'), 'utf8'));
  const expected = play(route).digest(), first = runs['60'];
  const replay = Game.create(rig(), 1);
  assert.equal(first.out.length, first.log.length + 1, evening);
  for (const [i, stop] of first.out.entries()) {
    const { key, t, acts } = replay.view;
    const choices = acts.filter(a => !a.off && !a.meta).map(a => a.id).join();
    assert.deepEqual([stop.key, stop.t, stop.digest, stop.acts], [key, t, replay.digest(), choices], evening);
    const cmd = first.log[i];
    if (cmd) {
      assert.equal(cmd.k, key);
      replay.act(cmd.a, cmd.p, cmd.w);
    }
  }
  const stopsAt = x => x.out.map(({ key, t, digest, acts }) => [key, t, digest, acts]);
  for (const clock of clocks) {
    const run = runs[clock], where = evening + ' ' + clock;
    assert.ok(run, 'Missing ' + where);
    assert.equal(run.out.at(-1).key, 'under/drift', where);
    assert.equal(run.out.at(-1).digest, expected, where);
    assert.deepEqual(run.log, first.log, where);
    assert.deepEqual(stopsAt(run), stopsAt(first), where);
    assert.deepEqual(run.said, first.said, where);
    assert.equal(run.naps.length > 0, clock === 'paused', where);
    assert.ok(Number.isSafeInteger(run.steps) && run.steps > 0, where);
    steps += run.steps;
  }
  worlds.add(expected);
  pauses += runs.paused.naps.length;
  stops += first.out.length;
  lines += first.said.length;
  const counts = [first.out.length, first.said.length, runs.paused.naps.length].map(n => String(n).padStart(5));
  console.log(evening.padEnd(16), counts.join('  '), '  ' + expected);
}
assert.equal(worlds.size, 8);
console.log(worlds.size, 'towns,', stops, 'stops and', lines, 'caption entries per clock');
console.log(clocks.length, 'clocks,', steps, 'steps,', pauses, 'pauses in all');
