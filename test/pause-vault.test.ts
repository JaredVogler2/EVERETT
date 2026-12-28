// The town goes to the keeper and comes back without ever crossing to the page.
// Everything here is the real game and the real keeper. Only the disk is not one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import type { GameDoc } from '../src/core/game.ts';
import { Host } from '../src/play/host.ts';
import { CHANGED, EARLIER, Vault, validateGame, type KeepAsk, type Keeps, type Label } from '../src/play/pause/vault.ts';
import { nameOf, partingLine, reminderOf } from '../src/play/pause/say.ts';
import { WORDS } from '../src/save/index.ts';
import { Drawer } from './save/kit.ts';

const LABEL: Label = { id: 'town-a', turn: 1, build: 'test', reminder: { who: 'Nell', when: 'Friday, October 14, 6:07 pm', did: '', where: 'on the ferry' } };
const ask = <K extends KeepAsk>(h: Host, a: K) => h.ask({ k: 'keep', ask: a }) as Promise<Keeps[K['do']]>;
/** A tab with the game in it. Tabs that share a drawer share a disk. */
async function tab(disk: Drawer) { Vault.store = disk; const h = new Host(); assert.equal(await ask(h, { do: 'open', path: '/' }), 'none'); return h; }
async function play(h: Host, n: number, seed = 1) { let f = await h.ask({ k: 'start', seed }); for (let i = 0; i < n; i++) f = await h.ask({ k: 'act', a: await h.ask({ k: 'habit' }) }); return f; }

test('a town that was put away is opened again by the next tab, at the same question', async () => {
  const disk = new Drawer(), one = await tab(disk), f = await play(one, 9), was = await one.ask({ k: 'digest' }), s = await ask(one, { do: 'save', as: { ...LABEL, turn: 9 } });
  assert.ok(s.ok); assert.equal(s.note, undefined);
  const two = await tab(disk), list = await ask(two, { do: 'list' }); assert.deepEqual(list.map(e => [e.slot, e.id, e.turn, e.good]), [['auto', 'town-a', 9, true]]);
  const r = await ask(two, { do: 'load', slot: 'auto' }); assert.ok(r.ok); assert.equal(r.frame.view.key, f.view.key); assert.deepEqual([r.id, r.turn, r.reminder.who, r.short], ['town-a', 9, 'Nell', undefined]); assert.equal(await two.ask({ k: 'digest' }), was);
  await two.ask({ k: 'act', a: await two.ask({ k: 'habit' }) });
});

test('nobody waits for the disk, and what is kept is the town as it was when that was asked', async () => {
  const disk = new Drawer(), one = await tab(disk); await play(one, 4); const was = await one.ask({ k: 'digest' }), order: string[] = [];
  const kept = ask(one, { do: 'save', as: LABEL }).then(r => { order.push('kept'); return r; }), next = one.ask({ k: 'act', a: await one.ask({ k: 'habit' }) }).then(() => { order.push('answered'); });
  assert.ok((await kept).ok); await next; assert.deepEqual(order, ['answered', 'kept']);
  const two = await tab(disk); assert.ok((await ask(two, { do: 'load', slot: 'auto' })).ok); assert.equal(await two.ask({ k: 'digest' }), was);
});

test('the first tab hears when a second one takes the town, and stops writing over it', async () => {
  const disk = new Drawer(), one = await tab(disk); await play(one, 3); await ask(one, { do: 'save', as: LABEL }); const gone = ask(one, { do: 'elsewhere' });
  const two = await tab(disk); assert.ok((await ask(two, { do: 'load', slot: 'auto' })).ok);
  const s = await ask(one, { do: 'save', as: { ...LABEL, turn: 2 } }); assert.ok(!s.ok); assert.deepEqual([s.trouble, s.why], ['elsewhere', WORDS.elsewhere]); await gone; await ask(one, { do: 'elsewhere' });
  // "Play here": whoever asks last has it, and the other is told in turn.
  const lost = ask(two, { do: 'elsewhere' }); assert.equal(await ask(one, { do: 'open', path: '/' }), 'none'); assert.ok((await ask(one, { do: 'load', slot: 'auto' })).ok); assert.ok(!(await ask(two, { do: 'save', as: LABEL })).ok); await lost;
});

test('a file is looked at before anything changes, and opens as the same town', async () => {
  const disk = new Drawer(), one = await tab(disk); await play(one, 7); const was = await one.ask({ k: 'digest' }), out = await ask(one, { do: 'file', as: { ...LABEL, turn: 7 } }); assert.ok(out.ok); assert.match(out.name, /^everett-nell-\d{4}-\d\d-\d\d\.everett$/);
  const two = await tab(new Drawer()); await play(two, 2, 5); const here = await two.ask({ k: 'digest' }), offer = await ask(two, { do: 'bring', file: out.file });
  assert.ok(offer.ok); assert.deepEqual([offer.id, offer.turn], ['town-a', 7]); assert.equal(await two.ask({ k: 'digest' }), here, 'looking at a file changed the town');
  const r = await ask(two, { do: 'take' }); assert.ok(r.ok); assert.equal(await two.ask({ k: 'digest' }), was); assert.ok(!(await ask(two, { do: 'take' })).ok);
  for (const [bad, why] of [[new Blob(['a holiday photo, more or less, and some more of it']), WORDS.foreign], [new Blob([]), WORDS.empty], [out.file.slice(0, out.file.size - 60), WORDS.short]] as const) { const no = await ask(two, { do: 'bring', file: bad }); assert.ok(!no.ok); assert.equal(no.why, why); }
});

for (const [version, seed, sum] of [
  [6, 7, '34c56b653b431ae4'],
  [8, 22, 'ddc0e7b8e77e2953'],
  [9, 132, '5a19559f69f415f4'],
  [10, 48, '94c3023afc0ca4a2'],
  [11, 69, '2a019ab883da3be5'],
  [12, 73, 'd46e7f474f55c164'],
] as const)
test(`a rules ${version} export keeps the old crossing, forks on rules 13 and opens in a fresh drawer`, async () => {
  // Produced by the old Game and Keeper, not a current-world fixture with
  // its number changed. See test/save/gus6.md for the exact export.
  const old = new Blob([new Uint8Array(await readFile(new URL(`./save/gus${version}.everett`, import.meta.url)))]);
  const first = await tab(new Drawer()), offer = await ask(first, { do: 'bring', file: old });
  assert.ok(offer.ok);
  assert.deepEqual([offer.note, offer.turn], [CHANGED, 16]);
  const r = await ask(first, { do: 'take' });
  assert.ok(r.ok);
  assert.deepEqual([r.frame.view.key, r.frame.length, r.short], ['gus2/round', 16, undefined]);
  const saved = await first.ask({ k: 'save' }), original = r.frame.here;
  assert.equal(saved.doc.rules, '13');
  assert.equal(saved.doc.seed, seed);
  // Replay can reach the same question with a different past. Inspect
  // the checkpoint we actually kept, including the old town and people.
  assert.equal(saved.shelves[original].world.t, 414365);
  assert.equal(saved.shelves[original].sum, sum);
  const before = await first.ask({ k: 'digest' });
  const fork = await first.ask({ k: 'fork', at: 16, name: 'One more shift' });
  assert.notEqual(fork.here, original);
  const next = await first.ask({ k: 'act', a: 'crew' });
  assert.equal(next.view.key, 'gus2/names');
  const after = await first.ask({ k: 'digest' });
  assert.notEqual(after, before);
  const out = await ask(first, { do: 'file', as: { ...LABEL, turn: 17, reminder: r.reminder } });
  assert.ok(out.ok);
  const fresh = await tab(new Drawer()), second = await ask(fresh, { do: 'bring', file: out.file });
  assert.ok(second.ok);
  assert.equal(second.note, undefined);
  const open = await ask(fresh, { do: 'take' });
  assert.ok(open.ok);
  assert.deepEqual([open.frame.here, open.frame.length, open.frame.view.key], [fork.here, 17, next.view.key]);
  assert.equal(await fresh.ask({ k: 'digest' }), after);
  const back = await fresh.ask({ k: 'visit', id: original });
  assert.equal(back.view.key, r.frame.view.key);
  assert.equal(await fresh.ask({ k: 'digest' }), before);
});

test('a town from before the scenes changed goes on from the last answer that still fits', async () => {
  const disk = new Drawer(), one = await tab(disk); await play(one, 24); const { doc } = await one.ask({ k: 'save' }), log = doc.branches[0].log;
  // Somebody rewrote a scene: the twentieth answer is to a question nobody asks any more.
  const old: GameDoc = { ...doc, branches: [{ ...doc.branches[0], log: log.map((c, i) => i === 20 ? { ...c, k: 'ruth/gone' } : c) }] }, vault = new Vault({ now: () => ({ doc: old, shelves: {} }), raise: async () => { throw new Error('not here'); }, seat: () => { throw new Error('not here'); } });
  await (vault.do({ do: 'open', path: '/' }) as { rest: Promise<unknown> }).rest; const s = await (vault.do({ do: 'save', as: LABEL }) as { rest: Promise<Keeps['save']> }).rest; assert.ok(s.ok);
  const two = await tab(disk), warn = console.warn; console.warn = () => {}; const r = await ask(two, { do: 'load', slot: 'auto' }); console.warn = warn; assert.ok(r.ok); assert.deepEqual([r.note, r.short, r.frame.length, r.frame.view.key], [EARLIER, true, 20, log[20].k]);
  await two.ask({ k: 'act', a: await two.ask({ k: 'habit' }) });
});

test('a town kept under other rules says so when it is opened, and only until it is kept again', async () => {
  const disk = new Drawer(), one = await tab(disk); await play(one, 12); const was = await one.ask({ k: 'digest' }), { doc, shelves } = await one.ask({ k: 'save' }); assert.ok(Object.keys(shelves).length);
  // The same answers, written down by a version of the game that called its story something else. With its checkpoint and without.
  for (const [n, kept] of [shelves, {}].entries()) {
    const own = new Drawer(); Vault.store = own; const old = new Vault({ now: () => ({ doc: { ...doc, content: 'an evening before this one' }, shelves: kept }), raise: async () => { throw new Error('not here'); }, seat: () => { throw new Error('not here'); } }), wait = <T>(r: unknown) => (r as { rest: Promise<T> }).rest;
    await wait(old.do({ do: 'open', path: '/' })); assert.ok((await wait<Keeps['save']>(old.do({ do: 'save', as: LABEL }))).ok); const file = await wait<Keeps['file']>(old.do({ do: 'file', as: LABEL })); assert.ok(file.ok);
    const two = await tab(own), r = await ask(two, { do: 'load', slot: 'auto' }); assert.ok(r.ok); assert.deepEqual([r.note, r.short, await two.ask({ k: 'digest' })], [CHANGED, undefined, was], `${n}`);
    assert.ok((await ask(two, { do: 'save', as: { ...LABEL, turn: 2 } })).ok); const again = await ask(await tab(own), { do: 'load', slot: 'auto' }); assert.ok(again.ok); assert.equal(again.note, undefined);
    const three = await tab(new Drawer()); await play(three, 1); const offer = await ask(three, { do: 'bring', file: file.file }); assert.ok(offer.ok); assert.equal(offer.note, CHANGED);
  }
});

test('what is not a game is not let in', async () => {
  const { doc } = await (async () => { const h = new Host(); await h.ask({ k: 'start', seed: 1 }); return h.ask({ k: 'save' }); })(); assert.equal(validateGame(doc), null);
  for (const bad of [null, 3, {}, { ...doc, seed: 'x' }, { ...doc, here: 'q' }, { ...doc, branches: [] }, { ...doc, branches: [{ id: 'a', name: '', log: [{ k: 1 }] }] }, { ...doc, branches: [...doc.branches, ...doc.branches] }]) assert.equal(validateGame(bad), WORDS.odd);
});

test('each history says whose life it is and what was done differently', async () => {
  const h = new Host(); await h.ask({ k: 'start', seed: 1 }); let f = await h.ask({ k: 'act', a: await h.ask({ k: 'habit' }) }); while (f.view.scene === 'nell') f = await h.ask({ k: 'act', a: await h.ask({ k: 'habit' }) });
  const first = await h.ask({ k: 'about', id: 'a' }); assert.equal(first.change, undefined); assert.equal(first.grew, undefined);
  f = await h.ask({ k: 'fork', at: 'nell/bell' }); const b = f.here, fresh = await h.ask({ k: 'about', id: b }); assert.equal(fresh.grew?.first, 'Nell'); assert.ok(fresh.waiting);
  const was = (await h.ask({ k: 'save' })).doc.branches[0].log.find(c => c.k.startsWith('nell/bell'))!.a, other = f.view.acts.find(a => a.weigh && !a.off && a.id !== was)!; await h.ask({ k: 'act', a: other.id });
  const now = await h.ask({ k: 'about', id: b }); assert.equal(now.change?.first, 'Nell'); assert.equal(now.change?.did, other.say); assert.ok(now.change?.other && now.change.other !== other.say);
  assert.equal((await h.ask({ k: 'histories' })).find(x => x.here)?.id, b, 'looking at the others moved us');
  // Looking somewhere else first is a difference too, only not one that anybody weighed.
  f = await h.ask({ k: 'fork', at: 0, from: 'a' }); const c = f.here, look = (await h.ask({ k: 'save' })).doc.branches[0].log[0].a; await h.ask({ k: 'act', a: look }); assert.equal((await h.ask({ k: 'about', id: c })).small, undefined); f = await h.ask({ k: 'fork', at: 0, from: 'a' }); await h.ask({ k: 'act', a: f.view.acts.find(a => !a.weigh && !a.meta && !a.off && a.id !== look && a.id !== 'cord')!.id }); const d = await h.ask({ k: 'about', id: f.here }); assert.deepEqual([d.small, d.change], [true, undefined]); assert.ok(reminderOf(f, other).did.startsWith('You '));
});

test('a history that began in the next seat along is called after what was done in it', async () => {
  const h = new Host(); let f = await h.ask({ k: 'start', seed: 8, scene: 'beside' }); f = await h.ask({ k: 'act', a: 'watch' }); const act = f.view.acts.find(a => a.meta === 'fork' && a.id === 'fore')!; f = await h.ask({ k: 'enter', a: act.id }); const id = f.here; assert.notEqual(id, 'a');
  for (let i = 0; i < 2; i++) {
    const a = await h.ask({ k: 'about', id }), l = await h.ask({ k: 'histories' }); assert.deepEqual([a.change?.first, a.change?.did], ['Dell', act.say]); assert.equal(nameOf(l.find(x => x.id === id)!, a), 'Dell got up and went to the front'); assert.equal(partingLine(a, 'The first one'), 'In the first one, he didn’t.'); assert.equal(l.find(x => x.here)?.id, id);
    // Whatever comes of it, for however long, that is still where it began.
    for (let n = 0; n < 20; n++) f = await h.ask({ k: 'act', a: await h.ask({ k: 'habit' }) });
  }
});

test('a thing says whose hands it has been in', async () => {
  const h = new Host(); await play(h, 60); const kept = await h.ask({ k: 'keepsakes' }), token = kept.find(k => k.id === 'token')!; assert.equal(token.trail[0].who, 'Kit'); assert.ok(token.trail.length > 1);
  for (const k of kept) { assert.ok(k.name); for (const x of k.trail) { assert.ok(x.who && !/^[a-z]+[A-Z]/.test(x.who), x.who); assert.ok(x.how); assert.doesNotMatch(x.who + x.how + k.name, /'/); } }
});
