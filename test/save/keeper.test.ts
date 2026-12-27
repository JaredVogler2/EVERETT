// The keeper's own reasoning, over a drawer that keeps the disk's promises.
// What real browsers do is in tools/save-check.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Crash, createKeeper, WORDS, type Fault, type KeeperOptions, type Point } from '../../src/save/index.ts';
import { pack } from '../../src/save/pack.ts';
import type { SaveDoc } from '../../src/save/types.ts';
import { doc, Drawer, events, later, no, same, stamp } from './kit.ts';

const on = (store: Drawer, more: KeeperOptions = {}) => createKeeper({ path: '/t/', store, ...more });
/** Opening a town takes the pen, so a fresh keeper is a new visit and not a glance. */
const loaded = async (k: ReturnType<typeof on>, slot = 'auto') => { const r = await k.load(slot); assert.ok(r.ok, r.ok ? '' : r.why); return r; };
const spoil = (b: Uint8Array | undefined) => { b![b!.length >> 1] ^= 1; };
/** Swallows the message meant for whoever writes the game, and returns it. */
const hush = async <T>(job: () => Promise<T>): Promise<[T, string]> => { const real = console.error, said: string[] = []; console.error = (...a: unknown[]) => { said.push(a.join(' ')); }; try { return [await job(), said.join('\n')]; } finally { console.error = real; } };
const POINTS: Point[] = ['write', 'written', 'verified', 'pointed', 'swept'];

test('save, list, load, copy, remove', async () => {
  const store = new Drawer(), k = on(store), town = doc(4, { shelves: { a: new Int32Array([1, 2]) } });
  assert.equal(await k.open(), 'none'); assert.deepEqual(await k.list(), []); assert.equal(no(await k.load('auto')), WORDS.nothing);
  const r = await k.save(town); assert.ok(r.ok && r.wrote! > 100 && !r.note);
  await k.save(doc(2, { slot: 'Tuesday, before the storm' }));
  assert.deepEqual((await k.list()).map(x => [x.slot, x.turn, x.good, x.reminder.who, x.stamp.rules]), [['auto', 4, true, 'Wren', 'r1'], ['Tuesday, before the storm', 2, true, 'Wren', 'r1']]);
  const back = await loaded(on(store)); same(back, { ok: true, doc: town, recovered: false });
  await k.open(); const size = store.used(); assert.equal(await k.copy('auto', 'before'), true); assert.equal(store.used(), size, 'a second name costs nothing');
  await k.remove('auto'); assert.equal((await k.load('auto')).ok, false); same((await loaded(k, 'before')).doc, { ...town, slot: 'before' });
  assert.equal(await k.copy('nowhere', 'before'), false); await k.remove('before'); await k.remove('Tuesday, before the storm');
  assert.deepEqual([store.gens.size, store.bodies.size, store.chunks.size, store.slots.size], [0, 0, 0, 0], 'and nothing is left lying about');
});

test('the copy is taken before save returns, so the game may go on', async () => {
  const store = new Drawer(), k = on(store), town = doc(1, { shelves: { a: new Uint8Array([1, 2, 3]) } }), before = structuredClone(town), saving = k.save(town);
  (town.game as { seed: number }).seed = 99; (town.shelves!.a as Uint8Array)[0] = 99; town.reminder.who = 'Gus'; town.turn = 9;
  await saving; same((await loaded(on(store))).doc, before);
});

test('of several saves waiting in a row only the last is written, but never across anything else', async () => {
  const store = new Drawer(), k = on(store), all = await Promise.all([1, 2, 3, 4, 5].map(n => k.save(doc(n))));
  assert.ok(all.every(r => r.ok)); assert.equal(store.writes, 1); assert.equal((await loaded(k)).doc.turn, 5);
  // The end of one town, a copy of it, and the start of another, all without waiting.
  k.save(doc(80)); const copied = k.copy('auto', 'kept'); k.save(doc(0, { id: 'town-b' })); await k.save(doc(1, { id: 'town-b' }));
  assert.equal(await copied, true); assert.equal((await loaded(k, 'kept')).doc.turn, 80); assert.equal((await loaded(k)).doc.id, 'town-b');
});

test('stopped anywhere, a town still opens, and the next save clears up', async () => {
  for (const point of POINTS) for (const how of ['the first save', 'a later one']) {
    const store = new Drawer(), shelf = events(1, null, 0, 20_000);
    if (how === 'a later one') await on(store).save(doc(1, { shelves: { year: shelf } }));
    const fault: Fault = p => { if (p === point) throw new Crash(point); };
    await assert.rejects(on(store, { fault }).save(doc(2, { shelves: { year: events(2, shelf, 15_000, 21_000) } })), Crash);
    const k = on(store), landed = point === 'pointed' || point === 'swept', r = await k.load('auto');
    if (landed || how === 'a later one') { assert.ok(r.ok); assert.equal(r.doc.turn, landed ? 2 : 1, `${how}, stopped at ${point}`); assert.equal(r.recovered, false); same(r.doc.shelves!.year, landed ? events(2, shelf, 15_000, 21_000) : shelf); }
    else assert.equal(no(r), WORDS.nothing);
    assert.ok((await k.save(doc(3))).ok); assert.ok((await k.save(doc(4))).ok);
    assert.deepEqual([store.gens.size, store.chunks.size], [2, 0], `${how}, stopped at ${point}`);
  }
});

test('a copy that does not read back the same never takes the place of a good one', async () => {
  for (const [what, break_] of [['the document', c => spoil(c.body)], ['a checkpoint', c => spoil([...c.blocks.values()][1])]] as [string, (c: Parameters<Fault>[1]) => void][]) {
    const store = new Drawer(), shelves = { year: events(1, null, 0, 40_000) }; await on(store).save(doc(1));
    const k = on(store, { fault: (p, c) => { if (p === 'write') break_(c); } }), r = await k.save(doc(2, { shelves }));
    assert.deepEqual(r, { ok: false, trouble: 'blocked', why: WORDS.readback, held: true }, what);
    assert.equal(store.gens.size, 1); assert.equal(store.chunks.size, 0);
    assert.equal((await loaded(on(store))).doc.turn, 1, 'the next visit opens the last good one');
    const mine = await loaded(k); assert.equal(mine.doc.turn, 2, 'this tab still has the newest'); assert.equal(mine.note, WORDS.held);
  }
});

test('damage that comes later: the one before is used, and then protected', async () => {
  const store = new Drawer(); for (const n of [1, 2, 3]) await on(store).save(doc(n));
  assert.equal(store.gens.size, 2); const { active, previous } = store.slots.get('auto')!;
  spoil(store.bodies.get(active));
  const k = on(store), list = await k.list(), r = await loaded(k);
  assert.deepEqual(list.map(x => [x.turn, x.good]), [[2, true]], 'the list shows what would open'); assert.deepEqual([r.doc.turn, r.recovered, r.note], [2, true, WORDS.earlier]);
  await k.save(doc(4)); assert.equal(store.slots.get('auto')!.previous, previous, 'the damaged one is let go, not the good one');
  spoil(store.bodies.get(store.slots.get('auto')!.active)); assert.equal((await loaded(on(store))).doc.turn, 2);
  spoil(store.bodies.get(previous)); const kept = [...store.bodies.keys()];
  assert.equal(no(await on(store).load('auto')), WORDS.damaged); assert.deepEqual((await on(store).list()).map(x => [x.good, x.why]), [[false, WORDS.damaged]]); assert.deepEqual([...store.bodies.keys()], kept);
});

test('a damaged checkpoint costs time and not history, and heals', async () => {
  const store = new Drawer(), year = events(1, null, 0, 40_000), town = doc(5, { shelves: { year, small: { n: new Int16Array([1]) } } }); await on(store).save(town);
  const refs = [...store.gens.values()][0].refs; spoil(store.chunks.get(refs[1][0]));
  const k = on(store), r = await loaded(k); assert.deepEqual([r.doc.turn, r.recovered, r.note, Object.keys(r.doc.shelves!)], [5, true, WORDS.slower, ['small']]); same(r.doc.game, town.game);
  await k.save({ ...town, turn: 6 }); const back = await loaded(on(store)); assert.equal(back.recovered, false); same(back.doc.shelves, town.shelves);
});

test('a file under the database is gone: that one save is lost, and not the ones beside it or the ones to come', async () => {
  for (const what of ['body', 'row']) {
    const store = new Drawer(), shelves = { year: events(1, null, 0, 40_000) }; for (const n of [1, 2]) await on(store).save(doc(n, { shelves })); await on(store).save(doc(5, { slot: 'mine', id: 'town-b' }));
    store.lost.add(`${what} 2`); const k = on(store), r = await loaded(k);
    assert.deepEqual((await k.list()).map(x => [x.slot, x.turn, x.good]).sort(), [['auto', 1, true], ['mine', 5, true]], what); assert.deepEqual([r.doc.turn, r.recovered, r.note], [1, true, WORDS.earlier]); same(r.doc.shelves, shelves);
    for (const n of [6, 7]) assert.ok((await k.save(doc(n, { shelves }))).ok); assert.equal(k.trouble, 'none');
    assert.equal(store.gens.size, 3, 'and the lost one is cleared away'); assert.equal((await loaded(on(store))).doc.turn, 7);
  }
});

test('if every copy a name points at is damaged, one that was written and never pointed at will do', async () => {
  const store = new Drawer(); for (const n of [1, 2]) await on(store).save(doc(n));
  await assert.rejects(on(store, { fault: p => { if (p === 'verified') throw new Crash(); } }).save(doc(3)), Crash);
  const { active, previous } = store.slots.get('auto')!; for (const g of [active, previous]) spoil(store.bodies.get(g));
  const r = await loaded(on(store)); assert.deepEqual([r.doc.turn, r.recovered], [3, true]);
});

test('numbers start again in an emptied database, and an old number vouches for nothing', async () => {
  const store = new Drawer(), a = on(store), b = on(store); for (const n of [1, 2]) await a.save(doc(n)); store.empty();
  for (const n of [5, 6]) await b.save(doc(n)); assert.deepEqual([...store.gens.keys()], [1, 2]); spoil(store.bodies.get(2));
  assert.deepEqual((await a.list()).map(x => [x.turn, x.good]), [[5, true]]);
});

test('ten branches with one past keep that past once', async () => {
  const store = new Drawer(), k = on(store), trunk = events(1, null, 0, 120_000), shelves = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`branch ${i}`, events(50 + i, trunk, 110_000, 120_000)]));
  await k.save(doc(1, { shelves })); const { kept, whole, saves } = await k.sizes(); assert.equal(saves, 1); assert.equal(kept, store.used());
  assert.ok(whole > 8_000_000 && kept < whole * .3, `${whole} bytes kept in ${kept}`);
  const more = await k.save(doc(2, { shelves })); assert.ok(more.ok && more.wrote! < 200_000, `the next save wrote ${more.ok && more.wrote} bytes`);
  same((await loaded(on(store))).doc.shelves, shelves);
});

test('a town that outgrows a limit is never written as a save that cannot be opened', async () => {
  const year = events(1, null, 0, 40_000), town = doc(2, { shelves: { year, other: year } }), size = 2 * pack(year).length;
  for (const [whole, there] of [[size, true], [size - 1, false]] as const) {
    const store = new Drawer(), k = on(store, { limits: { whole } }), r = await k.save(town); assert.ok(r.ok); assert.equal(r.note, there ? undefined : WORDS.lean);
    const back = await loaded(on(store, { limits: { whole } })); assert.equal(back.recovered, false); same(back.doc, there ? town : doc(2));
    // The story itself has nothing to leave out, so the save before it stays and the game hears why.
    const [no_, said] = await hush(() => on(store, { limits: { body: 100 } }).save(doc(3))); assert.deepEqual(no_, { ok: false, trouble: 'none', why: WORDS.unsaveable }); assert.match(said, /the document is \d+ bytes/);
    assert.equal((await loaded(on(store))).doc.turn, 2);
  }
});

test('when there is no room, the checkpoints go before the story does, and the last good save stays', async () => {
  const store = new Drawer(), k = on(store), year = events(1, null, 0, 40_000); store.room = 60_000;
  assert.deepEqual(await k.save(doc(1, { shelves: { year } })).then(r => r.ok && r.note), WORDS.lean); assert.equal((await loaded(k)).doc.shelves, undefined);
  store.room = store.used() + 10;
  const r = await k.save(doc(2)); assert.deepEqual(r, { ok: false, trouble: 'full', why: WORDS.full, held: true }); assert.equal(k.trouble, 'full');
  await k.save(doc(7, { slot: 'mine' }));
  assert.deepEqual((await k.list()).map(x => [x.slot, x.turn, x.held]), [['mine', 7, true], ['auto', 2, true]]); assert.deepEqual((await on(store).list()).map(x => [x.slot, x.turn]), [['auto', 1]]);
  store.room = Infinity; assert.ok((await k.save(doc(3))).ok); assert.equal(k.trouble, 'none');
  assert.deepEqual((await on(store).list()).map(x => [x.slot, x.turn]).sort(), [['auto', 3], ['mine', 7]], 'what was only in the tab is written as soon as it can be');
});

test('what this tab could not write does not overwrite what another tab wrote since', async () => {
  const store = new Drawer(), a = on(store), b = on(store); await a.save(doc(1)); store.room = store.used() + 10;
  await a.save(doc(2)); await a.save(doc(7, { slot: 'mine' })); store.room = Infinity;
  assert.equal((await loaded(b)).doc.turn, 1); await b.save(doc(20)); assert.equal((await a.save(doc(3))).ok, false);
  await a.open(); assert.deepEqual((await a.list()).map(x => [x.slot, x.turn, !!x.held]), [['auto', 20, false], ['mine', 7, true]]); assert.equal((await loaded(a)).doc.turn, 20);
  await a.save(doc(1, { slot: 'other', id: 'town-c' })); assert.deepEqual((await on(store).list()).map(x => [x.slot, x.turn]).sort(), [['auto', 20], ['mine', 7], ['other', 1]]);
});

test('a disk too full to write a word can still be read', async () => {
  const store = new Drawer(); await on(store).save(doc(1)); store.claim = async () => { throw new DOMException('full', 'QuotaExceededError'); };
  const k = on(store); assert.equal((await loaded(k)).doc.turn, 1); assert.equal(k.trouble, 'full');
});

test('a slow write is identified and the next answer can be kept', async () => {
  const store = new Drawer(), k = on(store), write = store.write;
  assert.ok((await k.save(doc(1))).ok);
  store.write = async () => { throw new DOMException('No answer.', 'TimeoutError'); };
  const failed = await k.save(doc(2));
  assert.deepEqual(failed, { ok: false, trouble: 'blocked', why: WORDS.timedOut, held: true });
  assert.match(no(failed)!, /took too long/);
  assert.equal((await loaded(k)).doc.turn, 2);
  store.write = write;
  assert.ok((await k.save(doc(3))).ok);
  assert.equal((await loaded(on(store))).doc.turn, 3);
});

test('no storage at all: the game goes on, and says so every time', async () => {
  const store = new Drawer(); store.broken = true; const k = on(store);
  assert.equal(await k.open(), 'blocked'); assert.deepEqual(await k.list(), []); assert.equal(no(await k.load('auto')), WORDS.blocked);
  for (const n of [1, 2]) assert.deepEqual(await k.save(doc(n, { shelves: { a: new Uint8Array(9) } })), { ok: false, trouble: 'blocked', why: WORDS.blocked, held: true });
  assert.equal(await k.copy('auto', 'before'), true); assert.deepEqual((await k.list()).map(x => [x.slot, x.turn, x.held]), [['auto', 2, true], ['before', 2, true]]);
  same(await k.load('before'), { ok: true, doc: doc(2, { slot: 'before', shelves: { a: new Uint8Array(9) } }), recovered: false, note: WORDS.held });
  const back = await k.importFile(await k.exportFile(doc(2))); assert.ok(back.ok, 'and a copy can be taken away');
  await k.remove('auto'); assert.deepEqual((await k.list()).map(x => x.slot), ['before']); assert.equal(k.trouble, 'blocked');
});

test('two tabs: whoever last opened a town writes, and the other is told and keeps its own', async () => {
  const store = new Drawer(), a = on(store), b = on(store); let told = 0; a.onElsewhere(() => { told++; });
  await a.save(doc(1)); await b.open(); await b.list(); assert.ok((await a.save(doc(2))).ok, 'looking at the title page takes nothing from anybody');
  assert.equal(told, 0); assert.equal((await loaded(b)).doc.turn, 2);
  assert.deepEqual(await a.save(doc(3)), { ok: false, trouble: 'elsewhere', why: WORDS.elsewhere }); assert.deepEqual([told, a.trouble], [1, 'elsewhere']);
  assert.ok((await b.save(doc(10))).ok); await a.save(doc(4)); await a.remove('auto'); assert.equal(await a.copy('auto', 'x'), false); assert.equal(told, 1, 'told once');
  assert.ok((await a.importFile(await a.exportFile(doc(3)))).ok, 'its town can still be taken away'); assert.equal((await loaded(a)).doc.turn, 10, 'or read');
  let late = 0; a.onElsewhere(() => { late++; }); await Promise.resolve(); assert.equal(late, 1, 'a late listener is told as well');
  assert.equal(await a.open(), 'none'); assert.equal((await loaded(a)).doc.turn, 10); assert.ok((await a.save(doc(11))).ok); assert.equal((await b.save(doc(12))).ok, false);
});

test('an answer that comes late does not stop a tab that has taken the town back since', async () => {
  const store = new Drawer(), holds = store.holds.bind(store), a = on(store), b = on(store); let told = 0, slow: ReturnType<typeof later> | null = null, asked = later(); a.onElsewhere(() => { told++; });
  store.holds = async pen => { const now = await holds(pen); if (slow) { asked.done(); await slow.promise; } return now; };          // it looks, and then takes its time to say
  await a.save(doc(1)); await b.open(); slow = later(); await b.save(doc(2)); await asked.promise; const wait = slow; slow = null; assert.equal((await a.save(doc(3))).ok, false); assert.equal(told, 1);
  await a.open(); assert.equal((await loaded(a)).doc.turn, 2); wait.done(); await new Promise(r => setTimeout(r, 20)); assert.equal(told, 1); assert.ok((await a.save(doc(4))).ok);
});

test('a tab that wakes in the middle of a save cannot undo what happened meanwhile', async () => {
  for (const point of ['write', 'written', 'verified'] as Point[]) {
    const store = new Drawer(), sleep = later(), asleep = later();
    await on(store).save(doc(1));
    const a = on(store, { fault: p => { if (p !== point) return; asleep.done(); return sleep.promise; } }), b = on(store), late = a.save(doc(2)); await asleep.promise;
    await loaded(b); await b.save(doc(20)); await b.save(doc(21)); sleep.done();
    assert.deepEqual(await late, { ok: false, trouble: 'elsewhere', why: WORDS.elsewhere }, point); assert.equal((await loaded(on(store))).doc.turn, 21);
  }
});

test('the database disappears: between saves, and in the middle of one', async () => {
  const store = new Drawer(), k = on(store), shelves = { year: events(1, null, 0, 40_000) }; await k.save(doc(1, { shelves })); store.empty();
  assert.ok((await k.save(doc(2, { shelves }))).ok); same((await loaded(on(store))).doc.shelves, shelves);
  for (const point of ['written', 'verified'] as Point[]) { let once = true; const j = on(store, { fault: p => { if (p === point && once) { once = false; store.empty(); } } }); assert.ok((await j.save(doc(3, { shelves }))).ok, point); same((await loaded(on(store))).doc.shelves, shelves); }
});

test('a town from a newer version is shown, refused, never replaced and never swept', async () => {
  const store = new Drawer(), newer = (n: number, more: Partial<SaveDoc> = {}) => doc(n, { stamp: stamp(2), ...more }), v2 = on(store, { format: 2 });
  await v2.save(newer(90)); await v2.save(newer(91)); await v2.save(newer(5, { id: 'town-c', slot: 'before' }));
  await assert.rejects(on(store, { format: 2, fault: p => { if (p === 'written') throw new Crash(); } }).save(newer(92)), Crash);      // and one that nothing points at
  const kept = () => [...store.gens.values()].filter(g => g.format === 2).map(g => [g.gen, Buffer.from(store.bodies.get(g.gen)!).toString('base64')]), before = kept(), k = on(store);
  assert.deepEqual((await k.list()).map(x => [x.slot, x.turn, x.good, x.why]), [['auto', 91, false, WORDS.newer], ['before', 5, false, WORDS.newer]]); assert.equal(no(await k.load('auto')), WORDS.newer);
  for (let n = 1; n < 5; n++) assert.ok((await k.save(doc(n, { id: 'town-b' }))).ok); assert.ok((await k.save(doc(1, { id: 'town-d' }))).ok);
  assert.deepEqual(kept(), before); assert.equal((await loaded(k)).doc.id, 'town-d');
  const again = on(store, { format: 2, steps: { 1: d => d } }); assert.equal((await loaded(again, 'before 2')).doc.turn, 91, 'the newer version finds it again'); assert.equal((await loaded(again, 'before')).doc.id, 'town-c');
});

test('a tab left open in the old version cannot write over what the new version made of the same town', async () => {
  const store = new Drawer(), old = on(store), v2 = on(store, { format: 2, steps: { 1: d => d } }); await old.save(doc(50)); await v2.save({ ...(await loaded(v2)).doc, turn: 60 });
  assert.equal((await old.save(doc(51))).ok, false); await old.open(); for (const n of [51, 52, 53]) assert.ok((await old.save(doc(n))).ok);
  assert.deepEqual((await old.list()).map(x => [x.slot, x.turn, x.good]).sort(), [['auto', 53, true], ['before', 60, false]]); assert.equal((await loaded(v2, 'before')).doc.turn, 60);
});

test('when another town moves into a name, the one that lived there is kept as "before"', async () => {
  const store = new Drawer(), k = on(store); await k.save(doc(80)); await k.save(doc(0, { id: 'town-b' })); await k.save(doc(1, { id: 'town-b' })); await k.save(doc(2, { id: 'town-b' }));
  assert.deepEqual([(await loaded(k, 'before')).doc.turn, (await loaded(k, 'before')).doc.id, (await loaded(k)).doc.id], [80, 'town-a', 'town-b']);
  // The game made its own copy, a little later than the last autosave. That one is not replaced by an older one.
  await k.save(doc(3, { id: 'town-b', slot: 'before' })); await k.save(doc(0, { id: 'town-c' })); assert.deepEqual([(await loaded(k, 'before')).doc.id, (await loaded(k, 'before')).doc.turn], ['town-b', 3]);
  // The player walked into a shorter branch after that, so the turn fell. What was played last still counts.
  await k.save(doc(9, { id: 'town-d' })); await k.copy('auto', 'before'); await k.save(doc(4, { id: 'town-d', savedAt: doc(10).savedAt })); await k.save(doc(0, { id: 'town-e' })); assert.deepEqual([(await loaded(k, 'before')).doc.id, (await loaded(k, 'before')).doc.turn], ['town-d', 4]);
});

test('an old town is brought forward on a copy, and the original stays as it was', async () => {
  // Format 0, an artificial past: the turn was called a step, and there was no one to remind you.
  const store = new Drawer(), old = createKeeper({ path: '/t/', store, format: 0 }); await old.save(doc(6, { stamp: stamp(0), game: { seed: 7, steps: ['a', 'b'] }, shelves: { map: new Uint16Array([1, 2]) } }));
  const [gen, bytes] = [...store.bodies][0], original = Buffer.from(bytes).toString('hex'), steps = { 0: (d: { game: { steps?: string[]; log?: object[] }; turn: number }) => { d.game.log = d.game.steps!.map(k => ({ k })); delete d.game.steps; return d; } };
  assert.deepEqual((await on(store).list()).map(x => [x.good, x.why]), [[false, WORDS.older]]); assert.equal(no(await on(store).load('auto')), WORDS.older);
  const k = on(store, { steps }); assert.equal((await k.list())[0].good, true);
  const r = await loaded(k); same(r.doc, doc(6, { game: { seed: 7, log: [{ k: 'a' }, { k: 'b' }] }, shelves: { map: new Uint16Array([1, 2]) } })); assert.equal(r.recovered, false);
  for (let n = 7; n < 12; n++) await k.save({ ...r.doc, turn: n });
  assert.equal(Buffer.from(store.bodies.get(gen)!).toString('hex'), original, 'five saves later it is still there, byte for byte'); assert.equal(store.gens.size, 3); assert.equal(no(await old.load('auto')), WORDS.newer, 'and the old build keeps its hands off the new one');
});

test('what could not be opened again is never written, and the reason is said where we will see it', async () => {
  const store = new Drawer(), k = on(store, { validateGame: g => (g as { seed: number }).seed === 7 ? null : 'This town has lost its seed.' }); await k.save(doc(1));
  const [a, said] = await hush(() => k.save(doc(2, { game: { seed: 7, view: () => 1 } }))); assert.deepEqual(a, { ok: false, trouble: 'none', why: WORDS.unsaveable }); assert.match(said, /game\.view is a function/);
  const [b] = await hush(() => k.save(doc(2, { game: { seed: 8 } }))); assert.deepEqual(b, { ok: false, trouble: 'none', why: 'This town has lost its seed.' });
  const [c, why] = await hush(() => k.save(doc(2, { stamp: stamp(3) }))); assert.equal(c.ok, false); assert.match(why, /format is 3 and this build writes 1/);
  const [d] = await hush(() => k.save(doc(2, { turn: -1 }))); assert.equal(d.ok, false); assert.equal((await loaded(k)).doc.turn, 1); assert.equal(store.writes, 1);
});

test('put away, it says so', async () => { const k = on(new Drawer()); await k.save(doc(1)); k.close(); assert.deepEqual(await k.save(doc(2)), { ok: false, trouble: 'blocked', why: WORDS.closed }); await k.open(); assert.ok((await k.save(doc(2))).ok); });
