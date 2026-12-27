// Losing one of the afternoons mustn't cost someone their next life.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, quickly, type Cmd } from '../src/core/game.ts';
import type { Ask } from '../src/core/scene.ts';
import { rig } from '../src/content/rig.ts';
import { retrace } from '../src/content/under.ts';
import { told } from '../src/play/pause/say.ts';

function toRiver(g: Game, answers: Record<string, string> = {}) {
  for (let n = 0; g.view.scene !== 'under'; n++) {
    assert.ok(n < 100, g.view.key);
    g.act(answers[g.view.key.split('#')[0]] ?? g.suggest());
  }
}

test('taking the boots is not listening for footsteps, even after reopening the town', () => {
  const g = Game.create(rig(), 3);
  g.act('quay');
  toRiver(g);
  assert.ok(g.view.beats.some(b => b.b === 'see' && /Two pockets.*habit/.test(b.text)));
  const take = g.view.acts.find(a => a.id === 'keep.listen')!;
  assert.match(take.aside!, /^Listen for somebody running\. You leaned out/);
  assert.equal(told(take.say, 'you', take.on), 'You took the boots.');
  g.act(take.id);
  const saved = quickly(Game.open(rig(), JSON.parse(JSON.stringify(g.save()))));
  assert.equal(saved.world.story.habits.find(h => h.id === 'listen')?.tried, 0);
  const put = saved.view.acts.find(a => a.id === 'let.listen')!;
  assert.equal(told(put.say, 'you', put.on), 'You put down the boots.');
  assert.match(put.aside!, /You haven’t tried it since\.$/);
  saved.act(put.id);
  assert.deepEqual(saved.world.story.active, []);
  assert.equal(saved.view.acts.find(a => a.id === take.id)?.aside, take.aside);
});

test('without the afternoon at the shelf, go straight on to the shift that was chosen', () => {
  const g = Game.create(rig(), 3);
  toRiver(g, { 'nell/bell': 'wait', 'kit/token': 'keep', 'ruth/gate': 'hold' });
  g.act('shelf'); g.act('knees'); toRiver(g);
  g.act('wren18'); toRiver(g);
  const original = g.digest('a');
  const stop = (w: Game['world'], s: string) => !!w.story.flags['w18.done'] || s === 'gus1';
  const same = quickly(g.imagine({}, stop));
  assert.deepEqual(same.log, g.log);
  const x = quickly(g.imagine({ 'kit/token': 'give' }, stop));
  assert.deepEqual(x.world.story.seen.slice(4), ['under', 'wren18']);
  assert.deepEqual(x.log.filter(c => c.k.startsWith('under')), [
    { k: 'under/drift', a: 'shelf' }, { k: 'under/shelf', a: 'back', s: 1 },
    { k: 'under/drift#1', a: 'wren18' },
  ]);
  const both = { 'kit/token': 'give', 'ruth/gate': 'leave' };
  const again = quickly(g.imagine({ 'ruth/gate': 'leave' }, stop, { after: x }));
  assert.deepEqual(again.log, quickly(g.imagine(both, stop)).log);
  const id = quickly(g.adopt(x));
  assert.equal(g.view.scene, 'under');
  assert.equal(g.world.story.flags['w18.done'], true);
  const reopened = quickly(Game.open(rig(), JSON.parse(JSON.stringify(g.save()))));
  assert.equal(reopened.digest(id), g.digest(id));
  assert.equal(reopened.digest('a'), original);
});

test('the bell cord leads to an actual answer in this history', () => {
  const g = Game.create(rig(), 3);
  toRiver(g);
  const at = g.view.acts.find(a => a.id === 'cord')!.with!.at;
  assert.equal(at, 'nell/bell');
  const before = g.digest(), old = g.here;
  quickly(g.fork(g.find(String(at))));
  assert.notEqual(g.here, old);
  assert.equal(g.view.key, at);
  assert.equal(g.digest(old), before);
  const here = Game.create(rig(), 3, 'under');
  assert.ok(!here.view.acts.some(a => a.id === 'cord'));
});

test('pages can change, but a missing item cannot take one from a later visit', () => {
  const old: Cmd[] = [
    { k: 'under/drift', a: 'keep.quiet' },
    { k: 'under/drift#1', a: 'shelf' }, { k: 'under/shelf', a: 'knees' },
    { k: 'under~2/drift', a: 'shelf' }, { k: 'under~2/shelf', a: 'along' },
    { k: 'under~2/shelf#1', a: 'jacket', w: 7 }, { k: 'under~3/drift', a: 'wren18' },
  ];
  const follow = retrace(old, 0);
  const ask = (key: string, ...ids: string[]) => follow({
    k: 'ask', who: 0, settles: key, key, self: key.includes('shelf') ? 'back' : ids[0],
    acts: ids.map(id => ({ id, say: id })),
  } as Ask);
  assert.equal(ask('under/drift', 'gus', 'shelf')?.a, 'shelf');
  assert.equal(ask('under/shelf', 'jacket', 'along', 'back')?.a, 'along');
  assert.equal(ask('under/shelf#1', 'cloth', 'along', 'back')?.a, 'along');
  assert.equal(ask('under/shelf#2', 'jacket', 'along', 'back')?.a, 'back');
  assert.equal(ask('under/drift#1', 'gus', 'shelf')?.a, 'shelf');
  assert.deepEqual(ask('under/shelf#3', 'jacket', 'back'), { a: 'jacket', w: 7 });
  assert.equal(ask('under~2/drift', 'gus', 'wren18')?.a, 'wren18');
  assert.equal(ask('under~2/drift#1', 'gus', 'wren18')?.a, 'gus');
  assert.equal(ask('another/drift', 'wren18'), undefined);
});
