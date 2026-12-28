// Four weeks. The only witness to Walt's work is whatever he forgets
// to reset, if the neighbours bothered to fit it in the first place.
import assert from 'node:assert/strict';
import test from 'node:test';
import { HOUSES, pump, step, think, view, type Act } from '../src/core/bargain/pump.ts';
import { at, DAY } from '../src/core/clock.ts';
import { Game, quickly } from '../src/core/game.ts';
import type { View } from '../src/core/scene.ts';
import { MARCH, onTheRise } from '../src/content/afternoons/strainer.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { pumpHouse } from '../src/render/pieces/rise/pump.ts';
import { Theatre } from './theatre.ts';
import { rig, words } from './wander.ts';

const start = (seed = 1, walt?: Act) => Game.create(rig(), seed, 'strainer', w => {
  if (walt) w.changes['strainer/walt0'] = walt;
});
const cuts = (v: View) => v.beats.flatMap(b => b.b === 'cut' && b.place === 'rise' ? [b] : []);
const sets = (v: View) => v.beats.flatMap(b => b.b === 'set' && b.piece === 'pumpHouse' ? [b.opt] : []);
const can = (g: Game, a: string) => g.view.acts.some(x => x.id === a && !x.off);

test('both rules, two Mondays, both borders — every Sunday comes from the shared pump', () => {
  const turn = ['keep', 'skip'] as const;
  let n = 0;
  for (const gauge of [false, true]) for (const tin of [0, 4000])
  for (const one of turn) for (const two of turn) for (const across of [false, true]) {
    const g = start(), before = g.world.town.now;
    assert.equal(g.view.stage.you.pid, HOUSES[0].pid);
    assert.equal(g.view.stage.sets.pumpHouse.dial, -1);
    g.act(gauge ? 'fit' : 'trust');
    assert.equal(g.view.stage.sets.pumpHouse.dial, gauge ? 0 : -1);
    g.act(tin ? 'pay' : 'word');
    const did = [one, two];
    let p = pump(1, { gauge, tin }), due = 0, trays = 0;
    for (let i = 0; i < 2; i++) {
      assert.equal(g.view.key, i ? 'strainer/monday#1' : 'strainer/monday');
      assert.equal(g.view.stage.sets.pumpHouse.trays, trays);
      assert.equal(g.view.stage.sets.pumpHouse.tin, !!tin);
      assert.deepEqual(g.view.acts.map(a => [a.id, a.cost]), [['keep', 90], ['skip', 90]]);
      const me = view(p, 0);
      g.act(did[i]);
      if (did[i] === 'skip') trays++;
      const mine = g.world.decisions.at(-2)!, his = g.world.decisions.at(-1)!;
      assert.equal(mine.who, 35); assert.equal(mine.chosen, did[i]);
      assert.deepEqual(mine.knew, onTheRise(me));
      p = step(p, did[i]);
      const walt = view(p, 1), expected = think(HOUSES[1], walt).act;
      assert.deepEqual([his.key, his.who, his.by, his.chosen, his.t], ['strainer/walt' + i, 36, 'self', expected, MARCH + p.week * 7 * DAY]);
      assert.deepEqual(his.knew, onTheRise(walt));
      p = step(p, expected);
      assert.deepEqual(cuts(g.view).filter(x => x.mark === 'pump.draw').map(x => x.t),
        [2 * i, 2 * i + 1].map(j => MARCH + (7 * j + 6) * DAY + 600));
      const buckets = sets(g.view);
      for (const [j, w] of p.weeks.slice(-2).entries()) {
        assert.deepEqual(buckets[j], { rota: true, tap: w.tap, dial: w.dial ?? -1, tin: !!tin, trays });
        due += w.who ? -w.fined : w.fined;
      }
      assert.equal(words(g.view).filter(x => x.includes('lid comes off')).length, p.weeks.slice(-2).filter(w => w.fined).length);
    }
    assert.equal(g.view.acts.find(x => x.id === 'across')?.cost, 30 + (2 - trays) * 90);
    g.act(across ? 'across' : 'line');
    assert.equal(g.view.scene, 'under'); assert.ok(!can(g, 'strainer'));
    assert.equal(cuts(g.view).at(-1)!.t, at(1,187,18 * 60 + 15));
    assert.deepEqual(sets(g.view)[0], { rota: false, flower: across ? 'across' : 'six' });
    assert.equal(g.view.stage.sets.pumpHouse.flower, '');
    assert.equal(g.world.town.now, before);
    const f = g.world.story.flags;
    assert.deepEqual(['done','across','dry','dial','paid'].map(k => f['a.strainer.' + k]), [true,across,p.dry,gauge,due]);
    assert.equal(g.world.decisions.length, 7);
    assert.equal(g.log.length, 5);
    n++;
  }
  assert.equal(n, 32);
});

test('on a clear Sunday Emeline can see the clock, never Walt’s unobserved Monday', () => {
  const first = (work: Act, dial: boolean) => {
    const g = start(1, work);
    for (const a of [dial ? 'fit' : 'trust','pay','skip']) g.act(a);
    assert.equal(g.world.decisions.at(-1)!.chosen, work);
    return g.view;
  };
  const a = first('keep', false), b = first('skip', false);
  assert.deepEqual(a.stage, b.stage);
  assert.deepEqual(a.beats, b.beats);
  assert.deepEqual(a.acts, b.acts);
  const c = first('keep', true), d = first('skip', true);
  assert.equal(sets(c)[1].tap, 'clear'); assert.equal(sets(d)[1].tap, 'clear');
  assert.equal(sets(c)[1].dial, 0); assert.equal(sets(d)[1].dial, 2);
  assert.match(words(d).join(' '), /Forty dollars of Walt/);
  assert.doesNotMatch(words(c).join(' '), /Forty dollars of Walt/);
});

test('the brush, the hands of both clocks and the lip of the pail are in a real yard in every state', () => {
  const base = pumpHouse();
  for (const id of ['line','walt','work','draw','curb','read']) assert.ok(base.marks['pump.' + id], id);
  for (const id of ['gauge','bucket','starts','sieve','tin','dial','stripe','bench']) assert.ok(base.anchors['pump.' + id], id);
  const water = new Set<string>();
  for (const tap of ['clear','brown','dry']) {
    const m = pumpHouse({ rota: true, tin: true, trays: 1, dial: 1, tap });
    assert.ok(m.position.every(Number.isFinite)); assert.deepEqual(m.marks, base.marks);
    water.add(JSON.stringify([m.position,m.color]));
  }
  assert.equal(water.size, 3);
  const gauge = (dial: number) => pumpHouse({ rota: true, dial }).position;
  const whole = gauge(0);
  assert.notDeepEqual(whole, gauge(-1));
  assert.notDeepEqual(whole, gauge(1));
  assert.notDeepEqual(gauge(1), gauge(2));
  assert.notDeepEqual(pumpHouse({ flower: 'across' }).position, pumpHouse({ flower: 'six' }).position);
});

test('a storm after an honest turn can cost forty. The same weather with a clock costs nothing', () => {
  for (const dial of ['trust', 'fit']) {
    const g = start(10);
    for (const a of [dial, 'pay', 'keep']) g.act(a);
    const t = words(g.view).join(' ');
    assert.match(t, /A storm. Water the color of strong tea/);
    assert.equal(t.includes('My forty goes next door'), dial === 'trust');
    assert.equal(sets(g.view)[0].tap, 'brown');
    assert.equal(sets(g.view)[0].dial, dial === 'trust' ? -1 : 0);
  }
});

test('a breakdown costs each house half the bill and the repairman resets the dial after Sunday', () => {
  const g = start(10);
  for (const a of ['fit', 'pay', 'skip']) g.act(a);
  assert.equal(sets(g.view)[0].tap, 'dry');
  assert.equal(sets(g.view)[0].dial, 1);
  assert.match(words(g.view).join(' '), /Seventy dollars apiece/);
  g.act('keep'); g.act('line');
  const flags = g.world.story.flags;
  assert.ok(Number(flags['a.strainer.dry']) > 0);
  assert.equal(flags['a.strainer.repairs'], Number(flags['a.strainer.dry']) * 7000);

  const end = start(1);
  for (const a of ['fit', 'word', 'skip', 'skip']) end.act(a);
  const sunday = sets(end.view).at(-2)!;
  assert.deepEqual([sunday.tap, sunday.dial], ['dry', 2]);
  const monday = end.view.stage.sets.pumpHouse;
  assert.deepEqual([monday.tap, monday.dial], ['clear', 0]);
});

test('the tin, the brush and both gardens are in reach from where Emeline stands', async () => {
  const t = new Theatre(PIECES);
  for (const path of [['fit','pay','skip','keep','line'], ['trust','word','skip','skip','across']]) {
    const g = start();
    await t.watch(g.view);
    for (const a of path) {
      g.act(a);
      await t.watch(g.view);
    }
  }
  assert.deepEqual(t.slips, []);
});

test('twenty-three years later, only neighbours still in town can speak from the back of the hall', () => {
  const g = Game.create(rig(), 1, 'pim2');
  for (let i = 0; i < 60 && g.view.key !== 'pim2/start'; i++) g.act(g.suggest()!);
  assert.equal(g.view.key, 'pim2/start');
  const atMeeting = g.log.length;
  for (const [i, absent] of [[], [35], [36], [35,36]].entries()) {
    if (i) quickly(g.fork(atMeeting, 'The hall ' + i));
    g.world.story.flags['a.strainer.done'] = true;
    g.world.story.flags['a.strainer.across'] = i === 0;
    for (const who of absent) assert.ok(g.world.town.tell({ k: 'leave', who }).ok);
    g.act('cards');
    const first = g.view.beats;
    g.act('knock');
    const lines = [...first, ...g.view.beats].filter(b => b.b === 'say');
    for (const who of [35,36]) assert.equal(lines.some(b => b.who === who), !absent.includes(who));
    const heard = lines.map(b => b.text).join(' ');
    assert.equal(heard.includes('Is she all right?'), !absent.includes(36));
    assert.equal(heard.includes('We planted over it.'), !i);
    assert.equal(heard.includes('six marigolds'), absent.length === 1);
  }
});

test('one can leave the stranded pail alone, come back on a Monday, then follow both July gardens', () => {
  const g = Game.create(rig(), 1, 'count');
  for (let i = 0; i < 80 && g.view.scene !== 'under'; i++) g.act(g.suggest());
  const now = g.world.t, facts = structuredClone(g.world.story.choices);
  assert.ok(can(g, 'strainer'));
  g.act('shelf'); assert.ok(!can(g, 'strainer')); g.act('back');
  g.act('strainer');
  for (const a of ['trust','word','skip','skip','across']) {
    const again = quickly(Game.open(rig(), g.save()));
    assert.equal(again.digest(), g.digest());
    assert.deepEqual(again.view.stage, g.view.stage); assert.deepEqual(again.view.acts, g.view.acts);
    g.act(a);
  }
  assert.equal(g.world.t, now);
  assert.deepEqual(g.world.story.choices, facts);
  assert.equal(g.world.story.flags['a.strainer.dry'], 1);
  const a = g.here;
  quickly(g.fork(g.log.length - 1, 'Six'));
  g.act('line');
  const both = quickly(Game.open(rig(), g.save()));
  assert.equal(both.world.story.flags['a.strainer.across'], false);
  quickly(both.visit(a));
  assert.equal(both.world.story.flags['a.strainer.across'], true);
  assert.equal(both.world.t, now);
});
