import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cases } from '../src/content/cases.ts';
import { newWorld } from '../src/core/world.ts';
import { town } from './town/kit.ts';

test('the story remembers a call differently from hearing it in person', () => {
  const t = town(7, 1), w = newWorld(7, () => t), routes = new Set<string>();
  w.t = t.now;
  for (const p of t.living()) {
    const beliefs = t.beliefs(p).filter(b => b.from && b.via && !routes.has(b.via) && b.sure < 80);
    if (!beliefs.length) continue;
    const offer = cases(w, p, 'free', 100).find(c => c.id === 'rumor');
    if (!offer) continue;
    const by = beliefs.filter(b => t.fact(b.fact)?.subject === offer.who);
    if (by.length !== 1) continue;
    const [b] = by, name = t.person(b.from)!.first;
    if (offer.aside?.startsWith(name + ' ')) {
      const where = b.via === 'phone' ? 'over the phone' : 'in person';
      const sure = b.sure < 45 ? 'I wouldn’t swear to it.' : 'It sounds right to me.';
      assert.equal(offer.aside, name + ' told me ' + where + '. ' + sure);
      routes.add(b.via!);
      if (routes.size === 2) break;
    }
  }
  assert.deepEqual(routes, new Set(['phone', 'room']));
});
