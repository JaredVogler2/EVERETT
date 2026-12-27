// Three days of Gus, any way at all.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game, quickly } from '../src/core/game.ts';
import { hand } from '../src/core/world.ts';
import { TOKEN_TIN } from '../src/content/gus.ts';
import { id, rig, wander } from './wander.ts';

const GUS = id('gus'), everything = new Set<string>();
test('any three days of Gus come to an end, and so does she', () => {
  for (let seed = 1; seed <= 24; seed++) {
    let gone = false;
    const { game, asked } = wander(seed, 'gus1', (g, scenes) => scenes.includes('dell1') || scenes.includes('thea') || (scenes.at(-1) === 'under' && (gone = true)), { check: v => assert.ok(!gone || v.who !== GUS) });
    for (const a of asked) everything.add(a);
    const beats = game.view.beats;
    const last = beats.findIndex(b => b.b === 'see' && b.text.includes('breathe out for the last time'));
    const river = beats.findIndex(b => b.b === 'fade' && b.to === 'under');
    assert.ok(last > 0 && last < river, 'even in silence, the last breath comes before the river');
    assert.ok(beats.slice(last, river).some(b => b.b === 'rest' && b.s >= 3));
    const w = game.world; assert.equal(w.story.flags['g.done'], true); assert.ok(w.town.person(GUS)?.died, 'the town knows'); assert.equal(w.story.lives.find(l => l.who === GUS)?.end, 'died');
    if (w.story.flags['g.flour'] === 'tin') {
      assert.equal(w.story.keepsakes.tin.trail[0].how, TOKEN_TIN);
      assert.doesNotMatch(TOKEN_TIN, /always/);
    }
    const key = w.story.keepsakes.key; assert.ok(key && typeof key.holder === 'number' && key.holder !== GUS, 'somebody has the key');
    for (let i = 1; i < key.trail.length; i++) assert.equal(key.trail[i].from, key.trail[i - 1].to, 'the key was never in two places');
  }
});
test('an older saved label can say who filled the tin without promising who will refill it', () => {
  const old = 'Gus filled it, and after that somebody always did.';
  const game = Game.create({ ...rig(), content: 'evening-7' }, 1, 'nell', w => hand(w, 'tin', 'gate', old, 'The token tin'));
  for (let n = 0; game.view.scene === 'nell'; n++) {
    assert.ok(n < 20);
    game.act(game.suggest());
  }
  const doc = game.save(), shelves = game.shelves(), record = shelves[game.here].world.story.keepsakes.tin.trail[0];
  const open = quickly(Game.open(rig(), doc, shelves)), tin = open.world.story.keepsakes.tin;
  assert.deepEqual(tin.trail, [{ ...record, how: TOKEN_TIN }]);
  assert.match(TOKEN_TIN, /TAKE ONE IF YOU’RE SHORT/);
  assert.equal(record.how, old, 'the original was never rewritten');
  assert.equal(quickly(Game.open(rig(), open.save(), open.shelves())).digest(), open.digest());
});

test('every door Gus could open gets opened by somebody', () => {
  for (const a of ['gus1/ride=voucher', 'gus1/ride=promise', 'gus1/hands=stay', 'gus1/hands=dell', 'gus1/hands=me', 'gus1/words=yours', 'gus1/words=find', 'gus1/words=no', 'gus1/spinner=dell', 'gus1/spinner=hob', 'gus1/tuner=pim', 'gus1/tuner=me', 'gus2/bay=shut', 'gus2/bay=sell', 'gus3/key=dell', 'gus3/key=linus', 'gus3/key=jo', 'gus3/lantern=dell', 'gus3/lantern=no']) assert.ok(everything.has(a), 'nobody ever chose ' + a);
});
test('everybody Linus has an envelope for on Payday still works there, and not one of them is kept on by anything after five o’clock', () => {
  const PAID = ['kit', 'jo', 'dell', 'hollis', 'ferris'].map(id), after = new Set<string>();
  for (let town = 1; town <= 8; town++) {
    const { game: g } = wander(3, 'gus1', v => v.view.key.startsWith('gus2/round'), { fixed: { 'gus1/ride': 'voucher' }, most: 200, town }), t = g.world.town;
    assert.deepEqual(PAID.filter(p => t.person(p)!.job?.firm !== 'works').map(p => t.person(p)!.first), [], `town ${town}: let go months ago, and there they are at the table`);
    for (let n = 0; n < 40 && g.view.scene !== 'gus3'; n++) g.act(g.suggest()!, g.view.acts.find(a => a.id === g.suggest())?.play ? { beats: [0, 30, 160] } : undefined); for (const p of PAID) if (t.person(p)!.job?.firm !== 'works') after.add(t.person(p)!.first);
  }
  assert.ok(after.size > 1, 'the works can let them go like anybody else once the day is over');
});
