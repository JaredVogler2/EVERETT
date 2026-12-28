import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { deck, Ground } from '../src/play/ground.ts';
import { LAND } from '../src/core/places.ts';
import { Kit, M } from '../src/render/kit.ts';
import { cutlery } from '../src/render/pieces/crockery.ts';
import { Game, quickly } from '../src/core/game.ts';
import { type Options, PIECES } from '../src/render/pieces/index.ts';
import { staged } from '../src/render/props/staged.ts';
import { PROPS } from '../src/render/props/index.ts';
import { rig } from './wander.ts';
import { small } from './town/kit.ts';

const town = { ...rig(), town: (seed: number) => small(seed) };

test('each name goes on the right piece of tape and survives reopening the kitchen', () => {
  const sunday = Game.create(town, 1, 'gus3');
  const choices = [['jo', 'finch'], ['linus', 'pim'], ['dell', 'dell']];
  for (const [key, hammer] of choices) {
    const g = quickly(Game.open(town, sunday.save()));
    assert.equal(g.view.key, 'gus3/key');
    assert.equal(g.view.stage.things.key.state, 'tag');
    g.act(key);
    assert.equal(g.view.stage.things.key.state, 'tag:' + key.toUpperCase());
    assert.equal(g.view.stage.things.hammer.state, 'tag');
    g.act(hammer);
    assert.equal(g.view.key, 'gus3/flour');
    const old = quickly(Game.open(town, g.save()));
    assert.deepEqual(old.view.stage.things, g.view.stage.things);
    assert.equal(old.view.stage.things.hammer.state, 'tag:' + hammer.toUpperCase());
    assert.equal(old.view.stage.things.key.state, 'tag:' + key.toUpperCase());
    assert.equal(old.world.story.flags['g.key'], key);
    assert.equal(old.world.story.flags['g.hammer'], hammer);
  }
});

test('the pen, tape, key, hammer and flour fit on the kitchen table at each question', () => {
  const g = Game.create(town, 1, 'gus3');
  const house = PIECES.gusHouse(g.view.stage.sets.gusHouse);
  for (const answer of ['dell', 'finch', 'tin']) {
    const laid: [string, Box3][] = [];
    for (const id of ['tape', 'key', 'hammer', 'flour']) {
      const t = g.view.stage.things[id];
      if (!t?.at) continue;
      const at = house.anchors[t.at];
      assert.ok(at, t.at);
      const { piece, opt } = staged(id, t.at, t.state)!;
      // An explicit angle keeps it in this position when the eye turns.
      assert.ok(opt.turn, id + ' is turning with the player');
      const m = PROPS[piece](opt), box = new Box3(), point = new Vector3();
      for (const i of new Set(m.index)) box.expandByPoint(point.fromArray(m.position, 3 * i));
      box.translate(new Vector3(...at));
      assert.ok(box.min.x > 280.46 && box.max.x < 281.44 && box.min.z > -14.8 && box.max.z < -14.04,
        id + ' is off the table');
      assert.ok(box.min.y >= 8.3699 && box.min.y < 8.376, id + ' is in the air or under the wood');
      for (const [other, there] of laid) assert.ok(!there.intersectsBox(box), other + ' cuts through ' + id);
      laid.push([id, box]);
    }
    assert.equal(laid.length, ['dell', 'finch', 'tin'].indexOf(answer) + 2);
    g.act(answer);
  }
});

test('only the gate that got the money offers a tin, and Thea brings the named key', () => {
  const g = Game.create(town, 1, 'gus3');
  g.act('dell'); g.act('finch');
  for (const gift of ['tin', 'thea']) {
    const branch = quickly(Game.open(town, g.save()));
    branch.act(gift);
    for (let i = 0; i < 45 && !['dell1/tin', 'dell1/key'].includes(branch.view.key); i++) {
      const q = branch.view.key;
      branch.act(q === 'under/drift' ? 'dell' : q === 'gus3/day' ? 'home' : branch.suggest());
    }
    if (gift === 'tin') {
      assert.equal(branch.view.key, 'dell1/tin');
      assert.equal(branch.view.stage.things.tin.at, 'yard.latch');
      assert.equal(branch.view.stage.you.look, 'yard.latch');
      assert.equal(branch.view.stage.you.mark, 'yard.tin');
      for (const answer of ['take', 'in', 'by']) {
        const next = quickly(Game.open(town, branch.save()));
        next.act(answer);
        assert.equal(next.world.story.flags['d.tin'], answer);
        const state = next.view.stage.things.tin.state;
        assert.equal(state, answer === 'by' ? 'full' : answer);
        const { piece, opt } = staged('tin', 'yard.latch', state)!;
        const count = answer === 'in' ? 27 : answer === 'take' ? 25 : 26;
        assert.deepEqual(PROPS[piece](opt).index, PROPS.tin({ ...opt, count }).index);
        const hand = next.view.beats.find(b => b.b === 'me' && b.at === 'yard.latch');
        assert.equal(hand?.b === 'me' ? hand.act : undefined,
          answer === 'in' ? 'put' : answer === 'take' ? 'take' : undefined);
        const held = next.view.beats.flatMap(b => b.b === 'thing' && b.id === 'token' ? [b.state] : []);
        assert.deepEqual(held, answer === 'take' ? ['palm', 'pocket'] : []);
        const reopened = quickly(Game.open(town, next.save()));
        assert.equal(reopened.digest(), next.digest());
        assert.equal(reopened.view.stage.things.tin.state, state);
      }
      branch.act('take');
    } else assert.equal(branch.view.stage.things.tin, undefined);
    assert.equal(branch.view.key, 'dell1/key');
    assert.equal(branch.view.stage.things.key.state, 'tag:DELL');
    branch.act('take');
    assert.equal(branch.view.key, 'dell1/lock');
    assert.ok(branch.view.beats.some(b => b.b === 'thing' && b.id === 'key' && b.at === 'me' && b.state === 'tag:DELL'));
  }
});

test('the wire rests on the fixed hook by the small gate with room to approach', () => {
  const { piece, opt } = staged('tin', 'yard.latch', 'full')!;
  const tin = PROPS[piece](opt), q = new Vector3();
  const points = [...new Set(tin.index)].map(i => new Vector3().fromArray(tin.position, i * 3));
  const wire = points.filter(p => p.y > -.008 && Math.abs(p.z) < .015 && p.x < .01);
  assert.ok(wire.length > 2);
  const poses: Options[] = [{}, { sign: 'astley', boards: true, shut: true }, { open: .34 }];
  for (const options of poses) {
    const gate = PIECES.yardGate(options);
    const mount = new Vector3(...gate.anchors['yard.latch']);
    // Look for the supporting metal under the TOP of the wire.
    let gap = Infinity;
    for (const i of new Set(gate.index)) {
      if (gate.aux[4 * i] % 16 !== M.metal) continue;
      q.fromArray(gate.position, 3 * i).sub(mount);
      if (Math.abs(q.y) > .006 || Math.abs(q.x) > .015 || Math.abs(q.z) > .01) continue;
      for (const p of wire) gap = Math.min(gap, q.distanceTo(p));
    }
    assert.ok(gap < .004, 'wire is unsupported, nearest metal ' + gap);
    const basket = points.filter(p => p.y < -.03);
    assert.ok(basket.every(p => mount.x + p.x > LAND.gate + .15), 'tin goes through post');
    const g = new Ground(), d = deck('land');
    d.solids.push(...gate.solids);
    d.floors.push({ x: LAND.gate, y: LAND.bankTop, z: 0, w: 8, d: 14, ry: 0 });
    g.add(d);
    const [x, y, z] = gate.marks['yard.tin'].at;
    assert.ok(g.open(x, z, y), 'standing inside the gate or its brace');
    assert.ok(Math.hypot(x - mount.x, z - mount.z) < .85, 'out of reach');
  }
});

test('the spoon rests on both its handle and bowl without cutting a hole in the mat', () => {
  const k = new Kit(299);
  cutlery(k, 'spoon', 0, 0, 0);
  const { position: p } = k.build();
  let handle = Infinity, bowl = Infinity;
  for (let i = 0; i < p.length; i += 3) {
    if (p[i + 2] < .1) handle = Math.min(handle, p[i + 1]);
    else bowl = Math.min(bowl, p[i + 1]);
  }
  assert.ok(Math.abs(handle) < .0001, 'handle height ' + handle);
  assert.ok(Math.abs(bowl) < .0001, 'bowl height ' + bowl);
});

test('Pim at the piano can change the name on the tape, but only once', () => {
  // An injected habit would disappear on replay. Learn it as Wren and
  // carry the pencil rings through both of Gus's earlier days.
  const first = Game.create(town, 1, 'wren18');
  const path = 'coat rings job freight freight bird home crank keep.hands gus ' +
    'breathe up ask kettle none take stay tap on hob find water me left answer bed ' +
    'crew n21 n3 give n8 give desk crew go true in left bed';
  for (const a of path.split(' ')) first.act(a, first.view.key === 'gus1/tuner' ? { cents: -14 } : undefined);
  assert.equal(first.view.key, 'gus3/key');
  for (const name of ['finch','dell','pim']) {
    const g = quickly(Game.open(town, first.save()));
    for (const a of ['dell', name, 'thea', 'hall']) g.act(a);
    assert.equal(g.view.key, 'gus3/note');
    g.act('pim', { cents: 0 });
    const names = g.view.beats.flatMap(b => b.b === 'thing' && b.id === 'hammer' ? [b.state] : []);
    assert.deepEqual(names, name === 'pim' ? [] : ['tag:' + name.toUpperCase(), 'tag:PIM']);
    assert.equal(g.world.story.flags['g.hammer'], 'pim');
    const replay = quickly(Game.open(town, g.save()));
    assert.equal(replay.world.story.flags['g.hammer'], 'pim');
    assert.equal(g.digest(), replay.digest());
  }
});
