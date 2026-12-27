import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cases } from '../src/content/cases.ts';
import { Game } from '../src/core/game.ts';
import { Scene } from '../src/core/scene.ts';
import { id, rig } from './wander.ts';

for (const [driver, place, handle, step] of [
  ['bram', 'launch', 'launch.line', 'launch.step'],
  ['nell', 'ferry', 'ferry.cord', 'ferry.gang'],
  ['ruth', 'bus', 'bus.doors', 'bus.step'],
]) test(`${driver} can wait at the right stop or leave without the runner`, () => {
  for (const a of ['wait', 'go']) {
    const w = Game.create(rig(), 1, 'nell').world, me = id(driver);
    const c = cases(w, me, 'work', 100).find(c => c.id === 'stop')!;
    assert.ok(c);
    const s = new Scene('life', w), part = c.play(s), q = part.next();
    assert.ok(!q.done && q.value.k === 'ask');
    assert.equal(s.stage.place, place);
    assert.deepEqual(q.value.acts.map(x => x.on), [handle, handle]);
    if (place === 'launch') {
      assert.equal(s.stage.you.mark, 'launch.helm');
      assert.equal(q.value.acts[1].say, 'Cast off');
      assert.doesNotMatch(JSON.stringify(q.value.acts), /people are looking/);
    }
    assert.deepEqual(part.next({ a }), { done: true, value: c.who });
    assert.equal(s.stage.cast[c.who].mark === step, a === 'wait');
    assert.equal(w.decisions.at(-1)?.chosen, a);
  }
});
