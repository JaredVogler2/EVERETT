// The next one down the hill, after any Gus.
import assert from 'node:assert/strict';
import test from 'node:test';
import { id, wander } from './wander.ts';

const GUS = id('gus'), DELL = id('dell');
test('Dell and Thea can follow any Gus', () => {
  const seen = new Set<string>();
  for (let seed = 101; seed <= 124; seed++) {
    let over = Infinity; const { game } = wander(seed, 'gus1', (g, scenes) => g.world.story.flags['d.done'] === true && scenes.at(-1) === 'under', { check: (v, g) => {
      // An afternoon goes back to its own day (content/afternoons), and she may well be about in it, so long as it's one she had.
      const at = g.view.stage.cast[GUS]; if (g.world.story.flags['g.done'] && over === Infinity) over = v.t; if (g.world.story.flags['g.done'] && at) assert.ok(v.scene === 'dell1' && at.act === 'sleep' || v.t < over, 'she is not walking about in ' + v.scene);
      if (v.scene === 'dell3') {
        seen.add(g.world.story.keepsakes.key!.holder === DELL ? 'his' : 'not his');
        assert.equal(v.stage.sets.hangarInside.four, g.world.story.flags['g.four']);
      }
    } });
    const w = game.world; seen.add('deal ' + w.story.flags['d.deal']).add('linus ' + w.story.flags['d.linus']).add('light ' + (w.story.flags['g.lantern'] === 'dell')).add('drum ' + (w.story.keepsakes.spinner.holder === DELL));
    assert.equal(w.story.lives.filter(l => l.who === DELL).length, 1);
  }
  for (const x of ['his', 'not his', 'deal share', 'deal hold', 'deal give', 'linus tin', 'linus nothing', 'light true', 'light false', 'drum true', 'drum false']) assert.ok(seen.has(x), 'never saw ' + x + ' in ' + [...seen].join(', '));
});
