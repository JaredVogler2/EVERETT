// The real game, through the keeper and back. If somebody puts something into a
// town that cannot be written down, this is where it shows, and not on a player's
// last evening.
import test from 'node:test';
import assert from 'node:assert/strict';
import { START, YEAR } from '../../src/core/clock.ts';
import type { GameDoc, PackedStop } from '../../src/core/game.ts';
import { Town } from '../../src/core/town/index.ts';
import { Host } from '../../src/play/host.ts';
import { createKeeper, FORMAT, type SaveDoc } from '../../src/save/index.ts';
import { doc, Drawer, same } from './kit.ts';

const round = async (d: SaveDoc): Promise<SaveDoc> => {
  const store = new Drawer(), k = createKeeper({ path: '/', store }), r = await k.save(d); assert.ok(r.ok, r.ok ? '' : r.why);
  const l = await createKeeper({ path: '/', store }).load(d.slot); assert.ok(l.ok, l.ok ? '' : l.why); same(l.doc, d);
  const f = await k.importFile(await k.exportFile(d)); assert.ok(f.ok, f.ok ? '' : f.why); same(f.doc, d); return l.doc;
};

test('a real game comes back the same, with its checkpoints and without them', async () => {
  const host = new Host(); let f = await host.ask({ k: 'start', seed: 7 });
  for (let n = 0; n < 16 && f.view.acts.length; n++) try { f = await host.ask({ k: 'act', a: f.view.acts[n * 7 % f.view.acts.length].id }); } catch { break; }        // some acts want more than a name
  assert.ok(f.length > 3, `${f.length} answers`);
  const { doc: game, shelves } = await host.ask({ k: 'save' }), digest = await host.ask({ k: 'digest' });
  const back = await round(doc(f.length, { stamp: { format: FORMAT, rules: game.rules, content: game.content, build: 'test' }, game, shelves }));
  for (const with_ of [back.shelves as Record<string, PackedStop>, undefined]) { const again = new Host(); await again.ask({ k: 'open', doc: back.game as GameDoc, shelves: with_ }); assert.equal(await again.ask({ k: 'digest' }), digest); }
});

test('a real town that has lived for years comes back the same, and goes on living the same', async () => {
  const town = Town.create(7); town.advance(START + 3 * YEAR); const other = town.clone(); town.advance(START + 4 * YEAR); other.advance(START + 4 * YEAR + 9000);
  const back = await round(doc(2, { shelves: { main: { world: { town: town.pack() } }, b1: { world: { town: other.pack() } } } }));
  const again = Town.unpack((back.shelves as Record<string, { world: { town: object } }>).main.world.town); assert.equal(again.digest(), town.digest());
  for (const t of [again, town]) t.advance(START + 5 * YEAR); assert.equal(again.digest(), town.digest());
});
