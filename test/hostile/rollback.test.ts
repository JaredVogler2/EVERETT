// Stopping an answer must also unwind every scene it entered before the next
// question appeared. The in-memory game and a restored game must agree.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game, quickly } from '../../src/core/game.ts';
import { acts, play } from './tiny.ts';

for (const outcome of ['cancelled', 'failed']) {
  test('a ' + outcome + ' answer cannot leave the next scene on the shelf', () => {
    const rig = play({
      nell: function* (s) {
        const { a } = yield* s.ask('go', acts('walk', 'turn'), { self: 'walk' });
        s.world.story.next = a === 'walk' ? 'middle' : 'end';
      },
      middle: function* (s) {
        s.world.story.flags.other = true;
        s.world.story.next = 'far';
      },
      far: function* (s) {
        yield { k: 'work', done: 0, of: 1 };
        if (outcome === 'failed') throw new Error('Stopped across the river');
        s.world.story.next = 'end';
      },
    });
    const g = Game.create(rig, 1), before = g.digest(), saved = g.save(), shelves = g.shelves();
    const step = g.step('walk');
    assert.equal(step.next().done, false);
    assert.deepEqual(g.save(), saved, 'a save during the wait records the previous question');
    assert.deepEqual(g.shelves(), shelves, 'partial stops must stay out of the save too');
    if (outcome === 'cancelled') step.return(undefined as never);
    else assert.throws(() => step.next(), /Stopped across the river/);
    assert.deepEqual(g.save(), saved);
    assert.deepEqual(g.shelves(), shelves);
    assert.equal(g.view.key, 'nell/go');
    assert.equal(g.digest(), before);
    for (const cache of [g.shelves(), {}]) {
      const again = quickly(Game.open(rig, g.save(), cache));
      assert.equal(again.view.key, g.view.key);
      assert.equal(again.digest(), before);
    }
    g.act('turn');
    assert.equal(g.view.scene, 'end');
    assert.equal(g.world.story.flags.other, undefined);
    assert.equal(quickly(Game.open(rig, g.save(), g.shelves())).digest(), g.digest());
  });
}

for (const kind of ['fork', 'enter', 'adopt']) {
  for (const outcome of ['cancel', 'throw', 'finish']) {
    test(kind + ' only appears in a save when playable, ' + outcome, () => {
      const rig = play({
        nell: function* (s) {
          yield { k: 'work', done: 0, of: 1 };
          yield* s.ask('choice', [
            ...acts('stay'), { id: 'go', say: 'Go', meta: 'fork', with: { door: 'sister' } },
          ], { self: 'stay' });
          s.world.story.next = 'end';
        },
        sister: function* (s) {
          yield* s.ask('choice', acts('go'), { self: 'go' });
          yield { k: 'work', done: 0, of: 1 };
          s.world.story.next = 'end';
        },
      });
      rig.doors = { sister: () => ({}) };
      const g = Game.create(rig, 9), id = g.here, saved = g.save(), shelves = g.shelves(), was = g.digest();
      const x = quickly(g.imagine({}, w => w.story.next === 'end'));
      const job = kind === 'fork' ? g.fork(0) : kind === 'enter' ? g.enter('go') : g.adopt(x);
      assert.equal(job.next().done, false);
      assert.deepEqual(g.save(), saved);
      assert.deepEqual(g.shelves(), shelves);
      if (outcome === 'cancel') job.return(undefined as never);
      else if (outcome === 'throw') assert.throws(() => job.throw(new Error('Closed')), /Closed/);
      else while (!job.next().done) { /* let the new scene open */ }
      assert.equal(g.digest(id), was);
      if (outcome === 'finish') {
        assert.equal(g.list().length, 2);
        assert.notEqual(g.here, id);
        assert.equal(g.view.scene, kind === 'fork' ? 'nell' : 'end');
      } else {
        assert.deepEqual(g.save(), saved);
        assert.deepEqual(g.shelves(), shelves);
        assert.equal(g.here, id);
        assert.equal(quickly(g.fork(0)), 'b', 'the interrupted branch spent no name');
      }
      const again = quickly(Game.open(rig, g.save(), g.shelves()));
      assert.equal(again.digest(), g.digest());
      assert.equal(again.digest(id), was);
    });
  }
}
