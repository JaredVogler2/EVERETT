// A save can be handed to a second player without handing over a handle
// into the first player's answers. A drum pattern is a nested object.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game, quickly } from '../../src/core/game.ts';
import { rig } from '../../src/content/rig.ts';

test('editing an exported rhythm or the address of its parent leaves both live histories alone', () => {
  const a = Game.create(rig(), 5);
  const rhythm = { beats: [0, 30, 154] };
  a.act(a.suggest(), rhythm);
  const id = quickly(a.fork(1, 'The sound through the wall'));
  const own = a.save(), other = quickly(Game.open(rig(), own));
  const original = a.digest(), branch = own.branches.find(x => x.id === id)!;
  const parent = { id: 'a', at: 1 };
  const row = a.list().find(x => x.id === id)!;
  const tried = quickly(a.imagine({}, (_world, scene) => scene === 'kit'));
  (tried.log[0].p as typeof rhythm).beats[2] = 116;
  row.from!.at = 91;
  (branch.log[0].p as typeof rhythm).beats[1] = 77;
  branch.from!.id = 'another';
  rhythm.beats[0] = 99;
  const expected = { beats: [0, 30, 154] };
  for (const live of [a, other]) {
    assert.equal(live.digest(), original);
    assert.deepEqual(live.log[0].p, expected);
    assert.deepEqual(live.list().find(x => x.id === id)!.from, parent);
    const again = quickly(Game.open(rig(), live.save()));
    assert.deepEqual(again.log[0].p, expected);
    assert.equal(again.digest(), original);
  }
});

test('brackets and escaped quotes in a note are words, even beside a deeply nested answer', () => {
  const g = Game.create(rig(), 9);
  const nested = (n: number) => Array.from({ length: n }).reduce<unknown>(value => [value], 'beat');
  const note = 'This "shape" ' + '[[{'.repeat(10) + String.fromCharCode(92) + '"';
  const v = { note, strikes: nested(15) };
  g.act(g.suggest(), v);
  assert.deepEqual(g.log[0].p, v);
  const here = g.view.key, count = g.log.length;
  assert.throws(() => g.act(g.suggest(), { note: '}'.repeat(18), strikes: nested(16) }), /too much to carry/);
  assert.equal(g.view.key, here);
  assert.equal(g.log.length, count);
});
