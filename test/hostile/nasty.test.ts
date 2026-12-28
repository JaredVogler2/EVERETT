// A player with bad intentions. Presses what cannot be pressed, hands over what
// nobody asked for, walks out half way through an answer, forks everything, and
// throws histories away while others still lean on them. Next to all of it runs a
// plain list of what ought to be there.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { START, YEAR } from '../../src/core/clock.ts';
import { quickly, Game, type Cmd, type GameDoc } from '../../src/core/game.ts';
import type { World } from '../../src/core/world.ts';
import { createKeeper } from '../../src/save/index.ts';
import { doc as paper, Drawer } from '../save/kit.ts';
import { fiddle, rig, wander, words } from '../wander.ts';
import { dice, free } from './kit.ts';
import { copy, fromAnswers } from './table.ts';

const WRONG = /undefined|NaN|\[object|null|Infinity/;
interface Still { digest: string; log: string; view: string; list: string }
const still = (g: Game): Still => ({ digest: g.digest(), log: JSON.stringify(g.log), view: JSON.stringify(g.view), list: JSON.stringify(g.list()) });
/** The same, for a history that has been left and come back to. The last of the scene before it, a fade or a ferry tying up, is not shown twice. */
const back = (g: Game): Still => { const { beats: _, ...v } = g.view; return { ...still(g), view: JSON.stringify(v) }; };
/** Refused in a sentence of the game's own, and nothing has moved. */
function refused(g: Game, was: Still, what: string, f: () => unknown): void {
  let e: unknown; try { f(); } catch (x) { e = x; } assert.ok(e instanceof RangeError, `${what}: ${e ? `${(e as Error).constructor.name}: ${(e as Error).message.slice(0, 160)}` : 'nobody minded'}`); assert.ok(e.message.length > 3 && e.message.length < 200 + what.length + (what.includes('xxxx') ? 100000 : 0), what); assert.deepEqual(still(g), was, `${what} left something behind`);
}
const NOT_ACTS: unknown[] = ['', ' ', 'nope', '__proto__', 'constructor', 'toString', 'x'.repeat(100000), 'cord\u0000', null, undefined, 3, NaN, {}, ['cord'], Symbol.iterator.description];

test('nothing that is not on offer can be done, at any moment of six lives', () => {
  let views = 0, meta = 0, off = 0;
  for (const [seed, town] of [[2, 3], [5, 5], [8, 1], [3, 2], [11, 4], [14, 6]]) wander(seed, 'nell', g => g.world.t > START + 3 * YEAR || views > 400, { town, check: (v, g) => {
    if (views++ % 9 && !v.acts.some(a => a.meta || a.off)) return; const was = still(g); for (const a of NOT_ACTS) refused(g, was, `${v.key}, doing ${String(a).slice(0, 20)}`, () => g.act(a as string));
    for (const a of v.acts) if (a.meta || a.off) { if (a.meta) meta++; else off++; refused(g, was, `${v.key}, doing ${a.id}, which is ${a.meta ?? a.off}`, () => g.act(a.id)); }
  } });
  console.log(`# ${views} moments, ${off} things that could not be done just then and ${meta} that are not things people do`); assert.ok(off > 5 && meta > 5);
});

test('histories that are not there, and moments that are not in them', () => {
  const g = wander(2, 'nell', (_, s) => s.length >= 3, { town: 3 }).game, was = still(g), good = free(g.view)[0].id;
  for (const at of [-1, 1.5, NaN, Infinity, 9999, g.log.length + 1, '2', null, undefined, {}]) refused(g, was, `fork at ${String(at)}`, () => quickly(g.fork(at as number)));
  for (const id of ['', 'zz', '__proto__', 'constructor', null, 7]) { refused(g, was, `fork from ${id}`, () => quickly(g.fork(0, '', id as string))); refused(g, was, `visit ${id}`, () => quickly(g.visit(id as string))); assert.equal(g.drop(id as string), false); assert.deepEqual(still(g), was); }
  assert.equal(g.drop(g.here), false, 'the one that is open'); refused(g, was, 'far too much in one hand', () => g.act(good, 'x'.repeat(5000))); refused(g, was, 'going in where there is no door', () => quickly(g.enter(good))); assert.deepEqual(still(g), was);
  // How long somebody waited is only ever a small whole number, whatever they say it was.
  for (const w of [NaN, -5, 1e300, '9', {}, null, 0.4]) { const h = quickly(Game.open(rig(), copy(g.save()))); h.act(good, undefined, w as number); const x = h.log.at(-1)!.w; assert.ok(x === undefined || Number.isInteger(x) && x > 0 && x <= 36000, `${String(w)} became ${String(x)}`); }
});

test('DEFECT 19: asking about a history that is not there gets a sentence, not a stack', () => {
  const g = Game.create(rig(), 3), was = still(g), out: string[] = [];
  for (const [what, f] of Object.entries({ digest: () => g.digest('zz'), lived: () => g.lived('zz'), decisions: () => g.decisions('zz'), find: () => g.find('nell/bell', 'zz'), imagine: () => quickly(g.imagine({}, () => true, { id: 'zz' })), 'rename to nothing': () => g.rename('a', undefined as never), 'rename to a number': () => g.rename('a', 5 as never) })) try { f(); } catch (e) { if (!(e instanceof RangeError)) out.push(`${what}: ${(e as Error).message}`); }
  g.rename('a', ''); assert.deepEqual(still(g), was, 'and nothing else has moved'); assert.deepEqual(out, []);
});

/** Hands full of the wrong thing. All of it can be written down. */
const HANDS: Record<string, unknown> = { 'numbers that are not': { beats: [NaN, -5, 1e308], cents: NaN }, 'words for numbers': { beats: 'abc', cents: 'high', by: {} }, 'strikes before the first': { beats: [-3, -2, -1], cents: -1e308 }, nothing: { beats: [], cents: null }, 'a thing with a length': { beats: { length: 3 }, cents: {} }, 'lists in lists': { beats: [[1], [2]], cents: [5] }, 'a number': 7, yes: true, 'a word': 'hello', 'seven hundred strikes': { beats: Array.from({ length: 700 }, (_, i) => i), cents: 1e9 }, 'a list': [1, 2, 3], null: null, fractions: { beats: [0, 0.4, 0.41], cents: 0.5 } };
const unsound = (x: unknown): boolean => typeof x === 'number' ? !Number.isFinite(x) : !!x && typeof x === 'object' && Object.values(x).some(unsound);
test('whatever somebody has in their hands, the town makes sense and can be put away', async () => {
  const wrong: string[] = [], keeper = createKeeper({ path: '/', store: new Drawer() });
  for (const [what, p] of Object.entries(HANDS)) {
    const g = Game.create(rig(), 1), d = dice('hands', 5);
    for (let n = 0; n < 90 && g.world.t < START + 3 * YEAR; n++) {
      const l = free(g.view), a = l[d(l.length)], k = g.view.key, v = g.act(a.id, p);
      for (const t of words(v)) if (WRONG.test(t)) wrong.push(`${what} at ${k}: "${t}"`); if (unsound(v.beats) || unsound(v.stage)) wrong.push(`${what} at ${k}: a number that is not one, on the stage`); if (unsound(g.world.story)) { wrong.push(`${what} at ${k}=${a.id}: a number that is not one, in the story`); break; }
    }
    if (fromAnswers(g.save()) !== g.digest()) wrong.push(`${what}: opens again as another history`); const file = await keeper.importFile(await keeper.exportFile(paper(1, { game: g.save() }))); assert.ok(file.ok, what); if (quickly(Game.open(rig(), file.doc.game as GameDoc)).digest() !== g.digest()) wrong.push(`${what}: comes out of a file as another history`);
  }
  assert.deepEqual(wrong, [], 'DEFECT 9: something in somebody’s hands got into the town');
});

test('half way through an answer everything else can still be asked, and nothing comes of asking', () => {
  // A town of two thousand takes a moment to live a year. This is somebody who does not wait. Looks for such moments along a life, and asks at each.
  let slow = 0, asked = 0; const heard = new Set<string>(), g = Game.create(rig(), 5), d = dice('does not wait', 5);
  for (let n = 0; n < 400 && slow < 5; n++) {
    const l = free(g.view), a = l[d(l.length)].id, save = g.save(), it = g.step(a); let r = it.next(); if (r.done) continue; slow++; const other = quickly(Game.open(rig(), save));
    for (let i = 0; !r.done; r = it.next(), i++) {
      if (i > 12) continue; const at = g.log.length;
      for (const [what, f] of Object.entries({ list: () => g.list(), save: () => g.save(), view: () => g.view, decisions: () => g.decisions(), find: () => g.find('nell/bell'), suggest: () => g.suggest(), lived: () => g.lived().story.seen.length, imagine: () => quickly(g.imagine({ [g.decisions()[0].key]: g.decisions()[0].chosen }, (_: World, s: string) => s === 'under')).log.length, refuse: () => { try { g.act('nope'); } catch { /* as it should */ } } })) { f(); heard.add(what); asked++; } assert.equal(g.log.length, at);
    }
    other.act(a); assert.equal(g.digest(), other.digest(), `after ${g.log.at(-1)!.k}`); assert.equal(JSON.stringify(g.log), JSON.stringify(other.log)); assert.equal(fromAnswers(g.save()), g.digest());
  }
  assert.equal(slow, 5, 'there were answers that had to be waited for'); assert.equal(heard.size, 9); console.log(`# asked ${asked} things in the middle of ${slow} answers`);
});

test('a history can be left at every one of its answers, and what was left stays as it was', () => {
  const g = wander(5, 'nell', g => g.world.t > START + 2 * YEAR, { town: 5 }).game, was = back(g), n = g.log.length, full = copy(g.save()).branches[0], ids = new Set(['a']); assert.ok(n > 25);
  for (let at = 0; at <= n; at++) {
    const id = quickly(g.fork(at, `${at}`, 'a')); assert.ok(!ids.has(id), `${id} again`); ids.add(id); assert.equal(g.log.length, at); assert.equal(g.digest(), fromAnswers({ ...copy(g.save()), here: 'z', branches: [{ ...full, id: 'z', log: full.log.slice(0, at) }] }), `left at ${at}`);
    assert.equal(g.drop('a'), false, 'somebody else came from there'); if (at < n) assert.equal(g.view.key, full.log[at].k);
  }
  for (const id of [...ids].slice(1)) { quickly(g.visit('a')); assert.equal(g.drop(id), true, id); assert.equal(g.drop(id), false); } assert.equal(g.list().length, 1); quickly(g.visit('a')); assert.deepEqual(back(g), { ...was, list: JSON.stringify(g.list()) }); console.log(`# ${n + 1} forks of one history of ${n} answers`);
});

test('a history can be called anything', () => {
  const g = Game.create(rig(), 3), broken: string[] = []; g.act(free(g.view)[0].id); quickly(g.fork(1)); const digest = g.digest();
  for (const name of ['', ' ', '__proto__', '<img src=x onerror=1>', '\u0000\u0007', 'א\u202eabc', 'x'.repeat(100000), 'e\u0301'.repeat(40), '👩‍👩‍👧‍👦'.repeat(9), `${'x'.repeat(59)}😀`, '{"$":["nothing"]}']) {
    g.rename('b', name); const kept = g.list()[1].name; assert.ok([...kept].length <= 60 && name.startsWith(kept)); assert.equal(g.digest(), digest); const h = quickly(Game.open(rig(), copy(g.save()))); assert.equal(h.list()[1].name, kept); assert.equal(h.digest(), digest); if (/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(kept)) broken.push(JSON.stringify(kept.slice(-4)));
  }
  assert.deepEqual(broken, [], 'DEFECT 19: a name was cut through the middle of a letter');
});

test('through a door and back', () => {
  let doors = 0; for (const seed of [2, 4, 12]) {
    // Take the seat beside Nell when it opens. Sampling a growing shelf
    // of stories at random can miss it altogether, testing neither door.
    const g = wander(seed, 'nell', g => g.view.acts.some(a => a.meta === 'fork' && a.with?.door), {
      most: 200, fixed: { 'under/drift': 'beside' },
    }).game, was = back(g);
    const ways = g.view.acts.filter(a => a.meta === 'fork');
    assert.deepEqual(ways.map(a => a.id), ['say', 'fore']);
    for (const a of ways) {
      refused(g, still(g), 'going in with far too much', () => quickly(g.enter(a.id, 'x'.repeat(9000)))); quickly(g.enter(a.id)); doors++; const id = g.here; assert.notEqual(id, 'a'); assert.equal(g.list().find(b => b.id === id)!.opens, a.with!.door);
      wander(seed, '', (_, s) => s.length > 3, { game: g, from: 500 }); const now = g.digest(); assert.equal(fromAnswers(g.save()), now); assert.equal(quickly(Game.open(rig(), g.save(), g.shelves())).digest(), now); const mid = quickly(g.fork(1)); assert.equal(g.list().find(b => b.id === mid)!.opens, a.with!.door); assert.equal(fromAnswers(g.save()), g.digest());
      quickly(g.visit('a')); assert.equal(g.drop(id), false); assert.equal(g.drop(mid), true); assert.equal(g.drop(id), true); assert.deepEqual(back(g), was);
    }
  }
  assert.equal(doors, 6);
});

test('a very bad evening: five hundred things in no sort of order, with a list beside it of what there ought to be', () => {
  const tally: Record<string, number> = {}; let deepest = 0;
  for (const seed of [1, 2, 3, 4]) {
    let g = Game.create(rig(), seed); const d = dice('bad evening', seed), any = <T>(l: readonly T[]): T => l[d(l.length)], logs = new Map([['a', '[]']]), digests = new Map<string, string>(), from = new Map<string, string>(), text = (l: readonly Cmd[]): string => JSON.stringify(l.map(c => [c.k, c.a, c.p ?? null]));
    for (let n = 0; n < 125; n++) {
      const ids = [...logs.keys()], id = any(ids), what = any(['act', 'act', 'act', 'act', 'act', 'act', 'fork', 'visit', 'visit', 'drop', 'drop', 'rename', 'imagine', 'adopt', 'open', 'shelf', 'look', 'nonsense']); tally[what] = (tally[what] ?? 0) + 1; const here = g.here;
      if (what === 'act') { const a = any(free(g.view)), k = g.view.key, p = a.play ? fiddle(seed, n) : undefined; if (g.world.t > START + 2 * YEAR) continue; g.act(a.id, p); logs.set(here, text([...g.log.slice(0, -1), { k, a: a.id, p }])); digests.delete(here); }
      else if (what === 'fork' && ids.length < 9) { const l = JSON.parse(logs.get(id)!) as unknown[], at = d(l.length + 1), made = quickly(g.fork(at, '', id)); assert.ok(!logs.has(made)); logs.set(made, JSON.stringify(l.slice(0, at))); from.set(made, id); }
      else if (what === 'visit') { quickly(g.visit(id)); assert.equal(g.here, id); }
      else if (what === 'drop') { const can = id !== here && ![...from].some(([k, v]) => v === id && logs.has(k)); assert.equal(g.drop(id), can); if (can) { logs.delete(id); digests.delete(id); } }
      else if (what === 'rename') g.rename(id, any(['', '__proto__', '😀'.repeat(40), 'the other one']));
      else if ((what === 'imagine' || what === 'adopt') && g.decisions(id).length) { const x = any(g.decisions(id)), o = any(x.options), im = quickly(g.imagine({ [x.key]: o.id }, (_, s) => s === 'under' || s === 'end', { id })); if (what === 'adopt' && ids.length < 9) { const l = text(im.log), made = quickly(g.adopt(im)); logs.set(made, l); from.set(made, id); } }
      else if (what === 'open') g = quickly(Game.open(rig(), copy(g.save()))); else if (what === 'shelf') g = quickly(Game.open(rig(), g.save(), g.shelves()));
      else if (what === 'look') { g.save(); g.shelves(); g.decisions(id); g.find('nell/bell', id); g.list(); const w = g.lived(id); if ((w.town as unknown as { built: boolean }).built) { w.town.present('landing', w.t, 9); w.town.census(); w.town.events({ limit: 5 }); } }                  // one that has not been built is DEFECT 5
      else if (what === 'nonsense') { try { g.act(any(['', 'nope', '__proto__'])); assert.fail('that went through'); } catch (e) { assert.ok(e instanceof RangeError); } }
      const saved = g.save(); assert.deepEqual(saved.branches.map(b => b.id).sort(), [...logs.keys()].sort(), `${seed}, ${n}, after ${what}`); for (const b of saved.branches) assert.equal(text(b.log), logs.get(b.id), `${b.id} after ${what}, ${seed}/${n}`); assert.ok(logs.has(g.here)); deepest = Math.max(deepest, ...saved.branches.map(b => b.log.length));
      const now = g.digest(id in Object.fromEntries(logs) ? id : g.here), of = logs.has(id) ? id : g.here; if (digests.has(of)) assert.equal(now, digests.get(of), `${of} is not what it was, after ${what}, ${seed}/${n}`); digests.set(of, now);
    }
    for (const id of logs.keys()) assert.equal(g.digest(id), fromAnswers({ ...copy(g.save()), here: id }), `${id} at the end of ${seed}`);
  }
  console.log(`# ${Object.entries(tally).map(([k, n]) => `${n} ${k}`).join(', ')}; the longest history had ${deepest} answers`);
});
