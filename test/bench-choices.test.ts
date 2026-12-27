// A pin, a token and a name left off the list mean the same thing by every route.
import assert from 'node:assert/strict';
import test from 'node:test';
import { at } from '../src/core/clock.ts';
import { HOLLIS, WREN } from '../src/core/evening.ts';
import { Game, quickly } from '../src/core/game.ts';
import { Scene } from '../src/core/scene.ts';
import { Desk } from '../src/content/bench.ts';
import { question } from '../src/content/goals.ts';
import { planned, THREE_PM } from '../src/content/hangar.ts';
import { straight } from './histories.ts';
import { runner } from '../src/content/runner.ts';
import { rig } from './wander.ts';

function sit(g: Game) {
  const d = new Desk(g);
  quickly(d.open());
  return d;
}
const free = (d: Desk) => d.view.acts.filter(a => !a.off).map(a => a.id);
function pick(d: Desk, ...ids: string[]) {
  for (const id of ids) {
    assert.ok(free(d).includes(id), [id, d.view.key, ...free(d)].join(' '));
    quickly(d.answer(id));
  }
}
function end(d: Desk) {
  while (d.view.pair) pick(d, free(d).includes('all') ? 'all' : 'on');
  return d.view.stage.note!;
}
const wait = () => straight(['wait', 'keep', 'hold', 'freight', 'freight', 'stay'], 3);

test('running to the fair can cost a finished job even though the plane was late either way', () => {
  const g = straight(['wait', 'give', 'leave', 'workshop', 'show', 'stay'], 3);
  assert.ok(!question('show')!.met(g.world));
  assert.ok(question('showReady')!.met(g.world));
  const d = sit(g);
  pick(d, 'child', 'find');
  pick(d, 'on', 'on');
  const shift = planned(g.world);
  assert.ok(shift.freightAt > shift.leaveBy);
  assert.equal(d.view.pair?.t, THREE_PM + shift.freightAt);
  assert.equal(d.view.stage.you.mark, 'from.island');
  assert.deepEqual(d.view.stage.sets['craft.island'], { out: false, done: true });
  assert.deepEqual(d.view.pair?.stage.sets['craft.island'], { out: false, done: false });
  pick(d, 'on');
  assert.ok(shift.showAt > shift.leaveBy);
  assert.equal(d.view.pair?.t, THREE_PM + shift.showAt, 'when Hollis signed, after the 5:15 deadline');
  assert.equal(d.view.stage.you.mark, 'from.yellow');
  assert.deepEqual(d.view.stage.sets['craft.yellow'], { out: false, done: true });
  assert.deepEqual(d.view.pair?.stage.sets['craft.yellow'], { out: false, done: false });
  const rows = end(d);
  assert.ok(rows.some(r => r.k === 'gain' && r.text === question('child')!.yes));
  assert.ok(rows.some(r => r.k === 'loss' && r.text === question('showReady')!.no));
  assert.ok(!rows.some(r => r.k === 'loss' && /^Nothing/.test(r.text)));
  assert.ok(free(d).includes('not.showReady'), 'can ask for the yellow one to be finished as well');
});

test('a resident of a later year can be named but cannot intervene in the shift', () => {
  let resident = 0;
  const g = Game.create(rig(), 2, 'wren18', w => {
    resident = runner(w, w.t);
    new Scene('life', w).mind('lamp', resident, [{ id: 'no', say: 'No' }, { id: 'yes', say: 'Yes' }],
      () => 'no', { t: at(23, 10) });
  });
  while (g.view.scene !== 'under') g.act(g.suggest());
  const name = g.world.town.person(resident)!.first, d = sit(g);
  pick(d, 'who');
  assert.ok(!free(d).includes('p' + resident));
  const saved = new Desk(g, { at: 'freight', out: [resident, HOLLIS, WREN] });
  quickly(saved.open());
  pick(saved, 'find');
  const proof = end(saved).find(x => x.k === 'proof')!.text;
  assert.ok(proof.includes(name), proof);
  assert.match(proof, /only one way/);
});

test('each way to ask about Jo keeps the question about Kit on the table', () => {
  const g = straight(['sail', 'give', 'leave', 'freight', 'freight', 'stay'], 3);
  for (const path of [['find'], ['idea', 'nobody'], ['push', 'find'], ['thread']]) {
    const d = sit(g);
    pick(d, 'end', 'story', 'push', 'robotics', ...path);
    if (path[0] === 'thread') {
      while (free(d).includes('earlier')) pick(d, 'earlier');
      pick(d, 'if.wait');
      end(d);
      pick(d, 'find');
    }
    const rows = end(d);
    assert.match(d.view.key, /^bench\/none/, path.join(' '));
    assert.deepEqual(rows.filter(r => r.k === 'ask').map(r => r.text), ['story', 'robotics'].map(k => question(k)!.ask));
    assert.ok(rows.some(r => r.k === 'proof' && r.text.includes('eight')));
    for (const id of ['want.story', 'want.robotics']) assert.ok(free(d).includes(id));
    pick(d, 'want.story');
    assert.ok(end(d).some(r => r.k === 'gain' && r.text === question('robotics')!.yes));
  }
});

test('two requests to undo something say which two things', () => {
  const d = sit(wait());
  pick(d, 'end', 'story', 'push', 'ari', 'push');
  const ask = end(d).filter(x => x.k === 'ask');
  assert.equal(ask.length, 2);
  assert.match(ask[0].text, /Kit/);
  assert.match(ask[1].text, /Ari/);
});

test('a token survives looking at its thread and can only be taken back on purpose', () => {
  const d = sit(wait());
  pick(d, 'end', 'story', 'keep');
  for (const a of ['find', 'push', 'idea']) {
    assert.ok(!free(d).includes(a));
    assert.throws(() => quickly(d.answer(a)), /token/i);
  }
  pick(d, 'thread');
  while (free(d).includes('earlier')) pick(d, 'earlier');
  assert.ok(free(d).includes('knew'));
  assert.ok(!free(d).some(x => x.startsWith('if.')));
  pick(d, 'desk', 'keep');
  assert.ok(free(d).includes('find'));
});

test('leaving the old evening alone still allows questions about what people knew', () => {
  const d = sit(wait());
  pick(d, 'who', 'old', 'table', 'end', 'story', 'keep', 'table', 'robotics', 'idea');
  assert.deepEqual(free(d), ['nobody', 'back']);
  pick(d, 'back', 'thread');
  let asked = false;
  while (free(d).includes('earlier')) {
    pick(d, 'earlier');
    assert.ok(!free(d).some(x => x.startsWith('if.')));
    if (free(d).includes('knew')) { pick(d, 'knew'); asked = true; }
  }
  assert.ok(asked);
  pick(d, 'desk', 'find');
  assert.match(d.view.key, /^bench\/none/);
});

test('a player can see a broken promise but must release the token before walking in', () => {
  const g = wait(), d = sit(g);
  pick(d, 'end', 'story', 'keep', 'table', 'robotics', 'idea', 'p3', 'kit/token=give');
  const rows = end(d);
  assert.ok(rows.some(x => x.k === 'loss' && x.text === question('story')!.no));
  assert.ok(rows.some(x => x.k === 'keep' && x.text.includes('Kit')));
  assert.ok(!free(d).includes('in'));
  assert.throws(() => quickly(d.answer('in')), /token/i);
  assert.equal(g.list().length, 1);
  pick(d, 'release.story');
  assert.ok(free(d).includes('in'));
  const go = quickly(d.answer('in'));
  assert.ok('k' in go && go.k === 'in');
  quickly(g.adopt(go.imagined));
  assert.ok(!question('story')!.met(g.world));
  assert.ok(question('robotics')!.met(g.world));
  assert.ok(question('story')!.met(g.lived('a')));
});
