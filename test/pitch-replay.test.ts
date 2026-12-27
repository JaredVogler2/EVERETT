// Saturday's pin was left fourteen cents flat. On Sunday it came right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, quickly } from '../src/core/game.ts';
import { rig } from './wander.ts';
import { toyFor, type Bench } from '../src/play/toys.ts';

test('a measured zero survives replay without retuning an older history', () => {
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
  const b: Bench = { still:true, play() {}, ring() {}, show(what, v) { if (what === 'pin') pitch = v; } };
  const toy = toyFor(g.view.acts.find(a => a.id === 'tune')!, b, p => { played = p; })!;
  toy.turn!(0);
  for (let i = 0; Math.abs(pitch) > .4 && i < 500; i++) toy.tick(i * 20, .02);
  assert.equal(toy.now, 'steady');
  toy.press(0);
  g.act('tune', played);
  check(g, 0);
  assert.deepEqual(played, { cents:0, measured:true });
  const current = g.digest();
  assert.notEqual(current, previous);

  // Replay only the actual commands, without the snapshots.
  const reopened = quickly(Game.open(rig(), JSON.parse(JSON.stringify(g.save()))));
  for (const [id, cents, digest] of [[first, -14, previous], [second, 0, current]] as const) {
    quickly(reopened.visit(id));
    check(reopened, cents);
    assert.equal(reopened.digest(), digest);
  }
});
