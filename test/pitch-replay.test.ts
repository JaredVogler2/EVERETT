// Saturday's pin was left fourteen cents flat. On Sunday it came right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, quickly, type GameDoc } from '../src/core/game.ts';
import { rig } from './wander.ts';
import { createKeeper, FORMAT } from '../src/save/index.ts';
import { validateGame } from '../src/play/pause/vault.ts';
import { doc, Drawer } from './save/kit.ts';
import { toyFor, type Bench } from '../src/play/toys.ts';

test('a measured zero survives replay without retuning an older history', async () => {
  const g = Game.create(rig(), 1);
  const path = 'cord sail wait run keep leave open go still gus breathe up ask kettle promise take stay tap on hob find water me left answer bed n8 word mine crew n21 n3 n8 give desk crew go true in left bed dell finch thea hall';
  for (const id of path.split(' ')) g.act(id, g.view.key === 'gus1/tuner' ? { cents: -14 } : undefined);
  assert.equal(g.view.key, 'gus3/note');
  assert.equal(g.world.story.flags['g.cents'], -14);
  const first = g.here, at = g.log.length;
  const check = (game: Game, cents: number) => {
    assert.equal(game.world.story.flags['g.cents'], cents);
    const heard = cents ? 'One note. It’s nearly standing up.' : 'One note. It stands up straight.';
    assert.ok(game.view.beats.some(b => b.b === 'hear' && b.text === heard));
    assert.ok(game.view.beats.some(b => b.b === 'thing' && b.id === 'glass' && b.state === (cents ? 'ripple' : 'still')));
  };

  // The old log used zero to keep the previous adjustment.
  g.act('tune', { cents: 0 });
  check(g, -14);
  const previous = g.digest(), second = quickly(g.fork(at));
  let pitch = -14, played: unknown;
  const b: Bench = { still: true, play() {}, ring() {}, show(what, v) { if (what === 'pin') pitch = v; } };
  const toy = toyFor(g.view.acts.find(a => a.id === 'tune')!, b, p => { played = p; })!;
  toy.turn!(0);
  for (let i = 0; Math.abs(pitch) > .4 && i < 500; i++) toy.tick(i * 20, .02);
  assert.equal(toy.now, 'steady');
  toy.press(0);
  g.act('tune', played);
  check(g, 0);
  assert.deepEqual(played, { cents: 0, measured: true });
  const current = g.digest();
  assert.notEqual(current, previous);

  // Take both histories through the ordinary file format. Leave the snapshots
  // out so that each pitch has to be read back from the actual commands.
  const game = g.save(), keeper = createKeeper({ path: '/', validateGame, store: new Drawer() });
  const stamp = { format: FORMAT, rules: game.rules, content: game.content, build: 'test' };
  const read = await keeper.importFile(await keeper.exportFile(doc(g.log.length, { game, stamp })));
  assert.ok(read.ok, read.ok ? '' : read.why);
  const reopened = quickly(Game.open(rig(), read.doc.game as GameDoc));
  for (const [id, cents, digest] of [[first, -14, previous], [second, 0, current]] as const) {
    quickly(reopened.visit(id));
    check(reopened, cents);
    assert.equal(reopened.digest(), digest);
  }
});
