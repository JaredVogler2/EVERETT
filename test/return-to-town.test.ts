import assert from 'node:assert/strict';
import test from 'node:test';
import { dayOf, START, YEAR, yearOf } from '../src/core/clock.ts';
import { Game, quickly } from '../src/core/game.ts';
import { FIXTURE, Town } from '../src/core/town/index.ts';
import { packWorld } from '../src/core/world.ts';
import { rig } from '../src/content/rig.ts';
import { runner } from '../src/content/runner.ts';
import { straight } from './histories.ts';
import { town } from './town/kit.ts';

test('after the first shift, Gus still comes to the works on Saturday morning', () => {
  const first = straight(['wait', 'keep', 'hold', 'freight', 'freight', 'stay'], 3);
  // The shift in year eighteen is a possibility. The town hasn't run yet.
  assert.equal(packWorld(first.world).town, null);
  const g = quickly(Game.open({ ...rig(), town: seed => Town.create(seed, { residents: FIXTURE }) }, first.save()));
  g.act('gus');
  const l = g.world.story.lives.at(-1)!;
  assert.equal(g.view.key, 'gus1/lock');
  assert.equal(yearOf(l.from), 0);
  assert.equal(l.from, g.view.t - 4);
  assert.equal(l.from, g.world.town.now);
});

function later(clock = 23) {
  const t = town(2, 23, FIXTURE);
  return Game.create({ ...rig(), town: () => t }, 2, 'under', w => {
    w.t = START + clock * YEAR;
    w.story.arg.life = runner(w, t.now);
    Object.assign(w.story.flags, { 'g.done': true, 'd.done': true, 'p.done': true });
  });
}

for (const scene of ['thea', 'wren18']) test('come back to the same town after ' + scene, () => {
  const g = later(), now = g.world.town.now;
  g.act(scene);
  assert.equal(yearOf(g.view.t), scene === 'thea' ? 4 : 18);
  for (let i = 0; g.view.scene !== 'under'; i++) {
    assert.ok(i < 70);
    g.act(g.suggest());
  }
  if (scene === 'thea') {
    const l = g.world.story.lives.at(-1)!;
    assert.equal(yearOf(l.from), 4);
    assert.equal(dayOf(l.from), dayOf(l.to!));
    assert.ok(l.from <= l.to!);
  }
  assert.equal(g.world.town.now, now);
  assert.equal(g.world.t, now);
  g.act('back');
  assert.equal(g.view.scene, 'life');
  assert.ok(dayOf(g.view.t) > dayOf(now));
  assert.ok(g.view.t >= g.world.town.now);
});

test('an older record with a lagging clock can still return or follow somebody running', () => {
  for (const answer of ['back', 'run']) {
    const g = later(4), now = g.world.town.now;
    g.act(answer);
    assert.equal(g.view.scene, 'life');
    assert.ok(g.view.t >= now);
    assert.ok(g.view.t >= g.world.town.now);
    assert.ok(g.world.story.lives.at(-1)!.from >= now);
  }
});
