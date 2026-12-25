// Three days of Gus, any way at all.
import assert from 'node:assert/strict';
import test from 'node:test';
import { id, wander } from './wander.ts';

const GUS = id('gus'), everything = new Set<string>();
test('any three days of Gus come to an end, and so does she', () => {
  for (let seed = 1; seed <= 24; seed++) {
    let gone = false;
    const { game, asked } = wander(seed, 'gus1', (g, scenes) => scenes.includes('dell1') || scenes.includes('thea') || (scenes.at(-1) === 'under' && (gone = true)), { check: v => assert.ok(!gone || v.who !== GUS) });
    for (const a of asked) everything.add(a);
    const w = game.world; assert.equal(w.story.flags['g.done'], true); assert.ok(w.town.person(GUS)?.died, 'the town knows'); assert.equal(w.story.lives.find(l => l.who === GUS)?.end, 'died');
    const key = w.story.keepsakes.key; assert.ok(key && typeof key.holder === 'number' && key.holder !== GUS, 'somebody has the key');
    for (let i = 1; i < key.trail.length; i++) assert.equal(key.trail[i].from, key.trail[i - 1].to, 'the key was never in two places');
  }
});
test('every door Gus could open gets opened by somebody', () => {
  for (const a of ['gus1/ride=voucher', 'gus1/ride=promise', 'gus1/hands=stay', 'gus1/hands=dell', 'gus1/hands=me', 'gus1/words=yours', 'gus1/words=find', 'gus1/words=no', 'gus1/spinner=dell', 'gus1/spinner=hob', 'gus1/tuner=pim', 'gus1/tuner=me', 'gus2/bay=shut', 'gus2/bay=sell', 'gus3/key=dell', 'gus3/key=linus', 'gus3/key=jo', 'gus3/lantern=dell', 'gus3/lantern=no']) assert.ok(everything.has(a), 'nobody ever chose ' + a);
});
