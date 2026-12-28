// Shared paths and handovers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/core/game.ts';
import { JO, KIT, TOLLY } from '../src/core/evening.ts';
import { id, rig } from './wander.ts';

test('Hollis comes over from the jig after Wren clears his path', () => {
  const g = Game.create(rig(), 1, 'wren18');
  assert.equal(g.view.key, 'wren18/coat');
  g.act('coat');
  const b = g.view.beats, wren = b.findIndex(x => x.b === 'me' && x.mark === 'floor.board');
  const orders = b.flatMap((x, i) => x.b === 'go' && x.who === id('hollis') && x.to === 'floor.orders' ? [i] : []);
  assert.ok(wren >= 0);
  assert.equal(orders.length, 1);
  assert.ok(wren < orders[0]);
});

for (const pilot of ['sail', 'wait']) test('the two runners meet and part before the signal, ' + pilot, () => {
  const g = Game.create(rig(), 1, 'nell');
  for (let i = 0; i < 22 && g.view.key !== 'kit/run'; i++) {
    g.act(g.view.key === 'nell/bell' ? pilot : g.suggest());
  }
  assert.equal(g.view.key, 'kit/run');
  assert.equal(g.view.who, KIT);
  g.act('run');
  const late = pilot === 'sail', at = late ? 'pier.launchJo' : 'pier.jo';
  assert.equal(g.view.key, 'kit/token');
  assert.ok(g.view.beats.some(x => x.b === 'go' && x.who === JO && x.to === at && x.meanwhile === 'together'));
  g.act('give');
  const b = g.view.beats, ride = late ? 'launch.seat1' : 'ferry.next', signal = late ? 'pier.byBollard' : 'pier.byRail';
  const seat = b.findIndex(x => x.b === 'go' && x.to === ride && x.who === JO && x.meanwhile === 'together');
  assert.ok(seat >= 0 && seat < b.findIndex(x => x.b === 'me' && x.mark === signal));
});

for (const pilot of ['sail', 'wait']) for (const fare of ['keep', 'give']) test('one fare after winding the bird, ' + pilot + ' and ' + fare, () => {
  const g = Game.create(rig(), 1, 'nell');
  for (let i = 0; i < 22 && g.view.key !== 'kit/run'; i++) {
    g.act(g.view.key === 'nell/bell' ? pilot : g.view.key === 'kit/breath' ? 'wait' : g.suggest());
  }
  assert.equal(g.view.key, 'kit/run');
  assert.deepEqual(g.view.stage.things.token, { at: 'me', state: 'pocket' });
  const transfers = () => g.view.beats.flatMap(b => b.b === 'thing' && b.id === 'token' && b.state === 'palm' ? [b.at] : []);
  g.act('run');
  assert.equal(g.view.key, 'kit/token');
  assert.deepEqual(g.view.stage.things.token, { at: 'me', state: 'palm' });
  if (pilot === 'wait') {
    assert.equal(g.view.stage.cast[TOLLY].mark, 'pier.tolly');
    assert.equal(g.view.stage.cast[TOLLY].gaze, 'p:' + KIT);
  }
  const b = g.view.beats;
  assert.ok(b.findIndex(x => x.b === 'thing' && x.id === 'token') > b.findIndex(x => x.b === 'go' && x.who === JO));
  g.act('heron');
  assert.deepEqual(g.view.beats.flatMap(x => x.b === 'thing' ? [[x.id, x.state]] : []),
    [['token', 'pocket'], ['heron', 'wound'], ['heron', 'pocket'], ['token', 'palm']]);
  assert.deepEqual(g.view.stage.things.token, { at: 'me', state: 'palm' });
  assert.equal(g.world.story.keepsakes.token.holder, KIT);
  g.act(fare);
  const seller = pilot === 'wait' ? TOLLY : id('bram'), next = fare === 'give' ? [JO, seller] : [seller];
  assert.deepEqual(g.world.story.keepsakes.token.trail.map(t => t.to), [KIT, ...next]);
  assert.deepEqual(transfers(), next.map(p => 'p:' + p));
  const beats = g.view.beats;
  if (fare === 'give') {
    const ask = beats.findIndex(b => b.b === 'do' && b.who === JO && b.act === 'palm');
    const pass = beats.findIndex(b => b.b === 'thing' && b.id === 'token' && b.at === 'p:' + JO);
    const close = beats.findIndex(b => b.b === 'do' && b.who === JO && b.act === 'accept');
    assert.ok(ask >= 0 && ask < pass && pass < close, 'Kit waits for her open hand');
  }
  const paid = beats.findIndex(b => b.b === 'thing' && b.id === 'token' && b.at === 'p:' + seller && b.state === 'palm');
  const away = beats.findIndex(b => b.b === 'thing' && b.id === 'token' && b.at === 'p:' + seller && b.state === 'pocket');
  const reach = (mark: string) => beats.findIndex(b => fare === 'give'
    ? b.b === 'go' && b.who === JO && b.to === mark
    : b.b === 'me' && b.mark === mark);
  const take = beats.findIndex(b => b.b === 'do' && b.who === seller && b.act === 'accept');
  assert.ok(paid >= 0 && paid < take && take < away, 'Only the collector puts this fare away');
  if (pilot === 'wait') {
    const clear = beats.findIndex(b => b.b === 'go' && b.who === TOLLY && b.to === 'ferry.gate0');
    assert.ok(away < clear && clear < reach('ferry.next'));
    const mark = fare === 'give' ? 'pier.pay' : 'pier.kitPay';
    assert.ok(reach(mark) >= 0 && reach(mark) < paid, 'Step within reach of Tolly before paying');
  } else {
    assert.ok(reach('launch.pay') >= 0 && reach('launch.pay') < paid, 'Walk up to the helm with the token');
    assert.ok(away < reach('launch.seat1'), 'Then sit under the umbrella');
  }
  assert.equal(g.view.beats.filter(x => x.b === 'hear' && x.cue === 'token').length, 1);
});
