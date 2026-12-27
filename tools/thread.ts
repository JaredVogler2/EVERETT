#!/usr/bin/env node
// Two recorded histories to look at in the game. Pass the result to thread-check.mjs.
// node tools/thread.ts 7 .cache/73.json
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { alone, flip, madeSo, TWICE, type Twice } from '../src/content/came.ts';
import { Loom, skeinOf } from '../src/content/loom.ts';
import { rig, settleTown } from '../src/content/rig.ts';
import { START, YEAR } from '../src/core/clock.ts';
import { Game, quickly } from '../src/core/game.ts';
import { Town } from '../src/core/town/index.ts';
import type { TownApi } from '../src/core/town/types.ts';
import { pagesOf } from '../src/play/pages.ts';
import { shotOf } from '../src/play/shots.ts';

/** Come by the decisions through Nell, Kit and Ruth's questions. The comparison itself
 * uses the same two long histories as the ten examples in tools/twice.ts. */
export function thread(x: Twice, mine: TownApi, other: TownApi) {
  const { seed, key, c, year, place } = x, want: Record<string, string> = { 'nell/bell': c.pilot, 'kit/token': c.runner, 'ruth/gate': c.driver };
  const g = quickly(Game.start(rig(), seed, 'nell'));
  for (let n = 0; g.view.scene !== 'under' && n < 200; n++) {
    const id = want[g.view.key.replace(/[~#].*/, '')];
    quickly(g.step(id ?? g.suggest()));
  }
  assert.equal(g.view.scene, 'under');
  const t = START + YEAR * year;
  assert.equal(mine.now, t);
  assert.equal(other.now, t);
  const a = mine.place!(place, t)!, b = other.place!(place, t)!;
  const event = madeSo(a, x);
  assert.ok(event && skeinOf(mine, place, event, key, t), 'No thread back from the recorded change');
  const l = new Loom(g, { place, event, key, to: x.other, imagined: null, far: { mine, other } });
  l.fresh = () => rig().town(seed);
  const first = quickly(l.open()), back = quickly(pagesOf(l));
  quickly(l.answer('end'));
  const view = quickly(l.answer('if.' + x.other));
  assert.ok('stage' in view);
  const both = quickly(pagesOf(l));
  assert.equal(both.option, want[key]);
  assert.equal(both.on?.to, x.other);
  return { x, a, b, event, camera: shotOf(place, a.spot), first, back, view, both };
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [, , n, file] = process.argv, x = TWICE[Number(n)];
  if (!x || !file) throw Error('node tools/thread.ts EXAMPLE_INDEX OUTPUT.json');
  settleTown(s => Town.create(s), p => Town.unpack(p));
  const t = START + x.year * YEAR;
  const a = quickly(alone(rig().town(x.seed), x.c, t)), b = quickly(alone(rig().town(x.seed), flip(x.c, x.key, x.other), t));
  const story = thread(x, a, b);
  writeFileSync(file, JSON.stringify(story) + '\n');
  console.log({ x, event: story.event, back: story.back.back.length, forward: story.both.on!.pages.length, camera: story.camera.id });
}
