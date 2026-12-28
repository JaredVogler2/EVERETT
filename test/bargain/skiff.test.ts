import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { MARCH, ringDrummer } from '../../src/content/march.ts';
import { usual } from '../../src/core/bargain/ride.ts';
import { DAY } from '../../src/core/clock.ts';
import { DELL, GUS, HOLLIS, JO, KIT } from '../../src/core/evening.ts';
import { Game, quickly } from '../../src/core/game.ts';
import { Eye } from '../../src/play/eye.ts';
import { Body, type TownSet } from '../../src/play/set.ts';
import { PIECES } from '../../src/render/pieces/index.ts';
import { Theatre } from '../theatre.ts';
import { rig, wander, words } from '../wander.ts';

const night = (seed: number) => Game.create(rig(), seed, 'gus2', w => { w.story.flags['g.ride'] = 'promise'; });
const gas = (g: Game) => g.world.town.events({ since: MARCH, kinds: ['gave'], limit: Infinity })
  .filter(e => e.note === 'gas for the drummer’s skiff');
const cover = (g: Game) => {
  g.act('n' + DELL);
  assert.equal(g.view.key, 'gus2/cover');
  assert.equal(g.view.acts.find(a => a.id === 'call')?.cost, 3);
  return g.view.acts;
};

test('both answers at the foot of the stairs lead to reachable choices', async () => {
  const t = new Theatre(PIECES);
  for (const seed of [1, 4]) {
    const g = night(seed);
    await t.watch(g.view);
    for (const a of seed === 1 ? ['n12', 'call'] : ['n12', 'call', 'mine']) {
      g.act(a);
      await t.watch(g.view);
    }
  }
  assert.deepEqual(t.slips, []);
});

test('Dell stays in sight as he sets off, and the player can turn away or look elsewhere', () => {
  const land = new Body('land'), set = { land } as TownSet;
  for (const aspect of [390/844, 1440/900]) {
    const camera = new PerspectiveCamera(58, aspect, .03, 600);
    const eye = new Eye(camera, set), dell = new Vector3(-300.6, 3.61, 4.7);
    eye.settle({ body: land, at: new Vector3(-299,2.1,3.9), stand: true, pose: 'stand', face: 0, h: 0 }, 'stand', dell);
    const turn = eye.watch(() => dell);
    const step = (n: number) => { eye.update(1 / 30, n / 30); camera.updateMatrixWorld(); };
    for (let i = 1; i <= 95; i++) {
      dell.z -= 2.1 / 30;
      step(i);
      const {x,y,z} = dell.clone().project(camera);
      assert.ok(Math.abs(x) < .86 && Math.abs(y) < .84 && Math.abs(z) < 1, [i,x,y,z].join());
    }
    eye.drag(.3, .2);
    const mine = [eye.yaw, eye.pitch];
    eye.watch(() => dell);
    for (let i = 96; i <= 140; i++) step(i);
    assert.deepEqual([eye.yaw, eye.pitch], mine);
    const late = eye.watch(() => dell);
    eye.attend(() => new Vector3(-300, 3.62, 4.3), {force:true});
    turn(); late();
    for (let i = 141; i <= 230; i++) step(i);
    assert.ok(Math.abs(eye.yaw - Math.atan2(-1,.4)) < .02);
  }
});

test('knowing where to meet shortens the same ride, and only Dell knows this drummer', () => {
  const way = usual(DELL, MARCH / DAY).ways![0];
  assert.deepEqual(ringDrummer(1, 600), { ...way, minutes: 18, sure: 1000 });
  assert.equal(ringDrummer(1, 599), 'short');
  assert.equal(ringDrummer(4, 600), 'out');
  assert.equal(ringDrummer(4, 599), 'out');
  assert.equal(way.minutes, 45);
  for (const who of [KIT, JO]) {
    const g = night(1); g.act('n' + who);
    assert.ok(!g.view.acts.some(a => a.id === 'call'));
  }
});

test('arranging the skiff leaves both tokens alone and pays one fare at seven, including on replay', () => {
  const g = wander(8, 'nell', v => v.view.key === 'gus2/late', { fixed: { 'nell/bell': 'sail', 'kit/token': 'keep', 'gus1/ride': 'promise', 'gus1/hands': 'dell' }, most: 200, town: 1 }).game;
  cover(g);
  const at = g.log.length;
  g.act('call');
  assert.deepEqual(g.view.beats.flatMap(b => b.b === 'go' && b.watch ? [[b.who,b.to]] : []),
    [[DELL,'office.stairs'],[DELL,'floor.stores']]);
  assert.equal(g.world.story.flags['g.asked'], 'other');
  assert.equal(g.world.story.flags['g.march'], 'home');
  assert.match(words(g.view).join(' '), /Quarter past seven.*Leave Hollis’s in the tin.*six singles/);
  assert.ok(!g.view.beats.some(b => b.b === 'thing' && b.id === 'token' && b.at));
  const fee = (x: Game) => gas(x).map(e => [e.t,e.who,e.n]);
  assert.deepEqual(fee(g), [[MARCH + 19*60 + 7, [DELL], -600]]);
  for (const who of [DELL, GUS, HOLLIS]) assert.notEqual(g.world.town.whereabouts(who, MARCH + DAY + 180).spot, 'floor');
  const h = quickly(Game.open(rig(), g.save()));
  assert.equal(h.digest(), g.digest()); assert.deepEqual(fee(h), fee(g));
  const a = h.here;
  quickly(h.fork(at, 'No call'));
  h.act('plain'); assert.match(h.view.key, /^gus2\/first/);
  h.act('mine');
  assert.equal(h.world.story.flags['g.march'], 'coats');
  assert.deepEqual(gas(h), []);
  quickly(h.visit(a)); assert.deepEqual(fee(h), fee(g));
});

test('no answer and not enough money both leave the worker free to ask first', () => {
  const g = night(4), h = night(1);
  const wallet = h.world.town.person(DELL)!.cash;
  assert.ok(wallet > 599);
  assert.ok(h.world.town.tell({ k:'cash', who:DELL, cents:599-wallet, note:'already spent' }).ok);
  assert.deepEqual(cover(g), cover(h), 'the choices do not tell Gus the answer');
  for (const [town, reason] of [[g, /No answer/], [h, /I haven’t got it/]] as const) {
    const before = town.world.t;
    town.act('call');
    assert.equal(town.world.t, before + 3);
    assert.match(town.view.key, /^gus2\/first/);
    assert.match(words(town.view).join(' '), reason);
    assert.match(words(town.view).join(' '), /Could I have the token first/);
    assert.deepEqual(gas(town), []);
    town.act('word');
    assert.match(town.view.key, /^gus2\/late/);
    assert.ok(!town.view.acts.some(a => a.id === 'n' + DELL));
    assert.deepEqual(gas(town), []);
  }
});
