// Nobody should be asked to hand something to a person behind a wall. This
// stands the real town up with no picture of it, plays people's lives, and
// checks from the player's own eyes what each scene says is there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { View } from '../src/core/scene.ts';
import { recorded, type Walls } from '../src/play/walls.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { Theatre } from './theatre.ts';
import { wander } from './wander.ts';

const RUNS: [from: string, until: string, seeds: number[]][] = [['nell', 'gus1', [1, 2]], ['wren18', 'under', [3]], ['gus1', 'under', [11]], ['dell1', 'under', [12]], ['pim1', 'life', [11]], ['thea', 'under', [5]], ['life', 'under', [31, 41]]];
for (const [from, until, seeds] of RUNS) test(`${from}: everything on offer can be seen and reached`, async () => {
  const views: [View, Record<number, Walls>][] = [], th = new Theatre(PIECES); for (const s of seeds) wander(s, from, (_g, sc) => sc.at(-1) === until, { most: 400, check: (v, g) => views.push([JSON.parse(JSON.stringify(v)) as View, recorded(v, g.world.clone().town, new Map())]) });
  for (const [v, known] of views) await th.watch(v, known); assert.ok(th.asks > 2, `${from} asked nothing`); assert.deepEqual([...th.set.missing], [], 'names nobody has given a place to'); assert.deepEqual(th.slips.map(s => `${s.key}: ${s.what}: ${s.detail}`), []);
});
