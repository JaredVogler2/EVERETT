// Two shared aisles that used to let the camera walk through somebody.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/core/game.ts';
import { JO, KIT } from '../src/core/evening.ts';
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
