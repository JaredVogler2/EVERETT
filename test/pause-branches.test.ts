// A change made by somebody else need not add a single player command.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { App } from '../src/play/app.ts';
import { Host } from '../src/play/host.ts';
import { Others } from '../src/play/pause/others.ts';
import { nameOf, partingLine } from '../src/play/pause/say.ts';
import { straight } from './histories.ts';

function visit(host: Host, id: string) {
  const menu = new Others({ link: host } as unknown as App);
  return menu.visit(() => host.ask({ k: 'visit', id }));
}

test('walking back from a shorter inspection keeps both histories even with identical answers', async () => {
  const g = straight(['sail', 'give', 'leave', 'show', 'show', 'stay'], 3);
  const h = new Host();
  await h.ask({ k: 'open', doc: g.save() });
  const before = await h.ask({ k: 'digest' });
  const choose = (a: string) => h.ask({ k: 'desk', a });
  await h.ask({ k: 'desk', open: { at: 'freight' } });
  await choose('idea');
  await choose('p14');
  let v = await choose('wren18/hollis=quick');
  while (v.view.pair) v = await choose('on');
  const next = await choose('in'), after = await h.ask({ k: 'digest' });
  assert.notEqual(before, after);
  const child = (await h.ask({ k: 'histories' })).find(x => x.here)!;
  assert.equal(child.id, next.here);
  assert.equal(child.length, child.from!.at, 'the log alone cannot distinguish them');
  assert.equal(child.name, '');
  const about = await h.ask({ k: 'about', id: child.id });
  assert.equal(about.change?.first, 'Hollis');
  assert.ok(!about.waiting);
  assert.ok(nameOf(child, about).includes('Hollis'));
  assert.ok(partingLine(about, 'The first one'));
  await visit(h, g.here);
  assert.equal(await h.ask({ k: 'digest' }), before);
  const save = await h.ask({ k: 'save' });
  assert.equal(save.doc.branches.length, 2);
  for (const shelves of [undefined, save.shelves]) {
    const reopened = new Host();
    await reopened.ask({ k: 'open', doc: save.doc, shelves });
    await visit(reopened, child.id);
    assert.equal(await reopened.ask({ k: 'digest' }), after);
    await visit(reopened, g.here);
    assert.equal((await reopened.ask({ k: 'histories' })).length, 2);
  }
});

test('only an untouched, unnamed fork closes on the way out', async () => {
  const h = new Host();
  const a = await h.ask({ k: 'start', seed: 1 });
  for (const name of ['', 'One more']) {
    const b = await h.ask({ k: 'fork', at: 0, name });
    assert.ok((await h.ask({ k: 'about', id: b.here })).waiting);
    await visit(h, a.here);
    assert.equal((await h.ask({ k: 'histories' })).some(x => x.id === b.here), !!name);
  }
});

test('a name given while the history menu is open stops automatic removal', async () => {
  const h = new Host();
  const a = await h.ask({ k: 'start', seed: 1 });
  const b = await h.ask({ k: 'fork', at: 0 });
  const menu = new Others({ link: h } as unknown as App);
  await menu.visit(async () => {
    await h.ask({ k: 'rename', id: b.here, name: 'One more' });
    return h.ask({ k: 'visit', id: a.here });
  });
  assert.equal((await h.ask({ k: 'histories' })).find(x => x.id === b.here)?.name, 'One more');
  assert.equal((await h.ask({ k: 'drop', id: b.here })).length, 1);
});
