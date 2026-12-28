// Saves in the wrong hands. Cut short, turned over, blown up, written by another
// version, or edited by somebody who knows how to work out a checksum. Whatever
// comes in, the town that is open and the one that is kept have to be as they were.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import { quickly, Game, type Cmd, type GameDoc, type PackedStop } from '../../src/core/game.ts';
import { Town } from '../../src/core/town/index.ts';
import { rig } from '../../src/content/rig.ts';
import { EARLIER, STUCK, type Offer } from '../../src/play/pause/vault.ts';
import { createKeeper, Crash, WORDS, type Point, type SaveDoc } from '../../src/save/index.ts';
import { blob, Drawer, forge, join, seal, utf8 } from '../save/kit.ts';
import { unpackWorld } from '../../src/core/world.ts';
import { wander } from '../wander.ts';
import { dice } from './kit.ts';
import { copy, fromAnswers, signed, Table, type Shelves } from './table.ts';

const SAID = new Set<string>([...Object.values(WORDS), EARLIER, STUCK]);
type Paper = SaveDoc & { game: GameDoc; shelves: Shelves };
let table: Table, open = '', paper: Paper, file: Uint8Array;
/** Whatever was done, the open town and the kept one are the ones they were. */
const unharmed = async (what: string): Promise<void> => { assert.equal(await table.digest(), open, `the open town after ${what}`); };
const stillKept = async (what: string): Promise<void> => { const r = await table.load(); assert.ok(r.ok && !r.note, `the kept town after ${what}: ${r.ok ? r.note : r.why}`); await unharmed(what); };
/** It was turned away, politely, and there is nothing to take. */
const turnedAway = async (r: Offer, what: string): Promise<string> => { assert.ok(!r.ok, `${what} was let in`); assert.ok(SAID.has(r.why), `${what}: "${r.why}" is not something the game says`); const t = await table.take(); assert.ok(!t.ok); return r.why; };

before(async () => {
  // Fourteen months in, two histories, and in the middle of a scene.
  table = await Table.lay(5); await table.roam(5, f => f.view.t > START + YEAR); table.frame = await table.host.ask({ k: 'fork', at: 3, name: 'the other way' }); await table.roam(6, f => f.view.scene === 'under'); table.frame = await table.host.ask({ k: 'visit', id: 'a' });
  for (let i = 0; i < 2; i++) { const l = table.view.acts.filter(a => !a.off && !a.meta); await table.act(l[0].id); }
  open = await table.digest(); assert.deepEqual(await table.keep().then(r => r.ok), true); paper = await table.paper(); file = new Uint8Array(await (await signed(paper)).arrayBuffer());
  assert.ok(paper.shelves.a.world.town, 'there is a town in it'); const r = await table.bring(blob(file)); assert.ok(r.ok && !r.note); const t = await table.take(); assert.ok(t.ok); await unharmed('bringing in its own copy');
});

test('a file with a piece missing is turned away, wherever it was cut', async () => {
  const d = dice('cut'), at = [...Array.from({ length: 72 }, (_, i) => i), ...Array.from({ length: 60 }, () => d(file.length)), file.length - 1]; const heard = new Set<string>();
  for (const n of at) heard.add(await turnedAway(await table.bring(blob(file.slice(0, n))), `the first ${n} bytes`)); assert.deepEqual([...heard].sort(), [WORDS.empty, WORDS.foreign, WORDS.short].sort());
  for (const more of [1, 64, 5000]) assert.equal(await turnedAway(await table.bring(blob(join(file, new Uint8Array(more)))), `${more} bytes too many`), WORDS.broken); await stillKept('all that');
});

test('a file with one bit turned over is turned away, or was never different', async () => {
  const d = dice('bit'), places = [...Array.from({ length: 64 * 8 }, (_, i) => i), ...Array.from({ length: 260 }, () => 512 + d(file.length * 8 - 512))];
  for (const at of places) { const f = file.slice(); f[at >> 3] ^= 1 << (at & 7); await turnedAway(await table.bring(blob(f)), `bit ${at}`); } await stillKept('all that');
});

test('a file from another version says which way round it is', async () => {
  const say = async (b: Uint8Array): Promise<string> => turnedAway(await table.bring(blob(b)), 'it'), as = (stamp: object, more: object = {}): Uint8Array => forge({ ...paper, shelves: undefined, stamp: { ...paper.stamp, ...stamp }, ...more });
  assert.equal(await say(seal(utf8('anything'), { wrapping: 2 })), WORDS.newerFile); assert.equal(await say(as({ format: 2 })), WORDS.newerFile); assert.equal(await say(as({ format: 99 })), WORDS.newerFile);
  for (const odd of [{ format: -1 }, { format: 1.5 }, { format: '1' }, { format: null }, { rules: 7 }, { content: undefined }]) await say(as(odd));
  for (const odd of [{ stamp: null }, { game: null }, { game: [] }, { reminder: 3 }, { id: '' }, { id: 'x'.repeat(5000) }, { turn: -1 }, { savedAt: NaN }]) await say(as({}, odd)); await stillKept('all that');
});

test('a file far too big, or a small one that would become so, is left alone, and quickly', async t => {
  // Making the samples (in particular, level-nine compression of 290 MiB)
  // is work done by the test, before anyone picks a file to bring in.
  const setup = performance.now(), zeros = new Uint8Array(290 << 20), small = zeros.subarray(0, 9 << 20);
  const bomb = blob(seal(zeros, { raw: new Uint8Array(gzipSync(zeros, { level: 9 })) }));
  const lies = blob(seal(small, { raw: new Uint8Array(gzipSync(small)), full: 4096 }));
  const short = blob(seal(utf8('x'), { full: 0xffffffff }));
  const big = new Blob([zeros.subarray(0, 65 << 20)]);
  const start = performance.now();
  await turnedAway(await table.bring(bomb), 'three hundred thousand bytes that hold three hundred million');
  await turnedAway(await table.bring(lies), 'one that is longer than it says');
  await turnedAway(await table.bring(short), 'one that says it is four thousand million long');
  assert.equal(await turnedAway(await table.bring(big), 'sixty-five million bytes of nothing'), WORDS.huge);
  const elapsed = performance.now() - start;
  t.diagnostic(`Making four samples took ${Math.round(start - setup)} ms. Refusing them took ${Math.round(elapsed)} ms.`);
  assert.ok(elapsed < 20_000);
  await stillKept('all that');
});

test('things that are not towns at all', async () => {
  for (const [what, b] of Object.entries({ nothing: new Uint8Array(), 'a picture': new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Uint8Array(400)]), 'some text': utf8('Dear Nell'), 'an archive': new Uint8Array(gzipSync('hello')), 'the document on its own': utf8(JSON.stringify(paper.game)), 'noise': Uint8Array.from({ length: 3000 }, (_, i) => dice('noise', i)(256)) })) await turnedAway(await table.bring(blob(b)), what);
  // Brackets inside brackets, and a document that is only a very long string.
  await turnedAway(await table.bring(blob(forge(utf8(`{"stamp":${'['.repeat(200000)}${']'.repeat(200000)}}`)))), 'brackets for ever'); await turnedAway(await table.bring(blob(forge(utf8(`"${'x'.repeat(3 << 20)}"`)))), 'one very long word'); await stillKept('all that');
});

/** One thing changed in the answers or in what is written around them, and signed again. */
const EDITS: Record<string, (g: GameDoc) => void> = {
  'no histories': g => { g.branches = []; }, 'somewhere that is not there': g => { g.here = 'zz'; }, 'somewhere called __proto__': g => { g.here = '__proto__'; }, 'the same history twice': g => { g.branches.push(copy(g.branches[0])); }, 'a town that is not a number': g => { g.seed = 'x' as never; }, 'half a town': g => { g.seed = 5.5; },
  'a history with no answers': g => { g.branches[0].log = undefined as never; }, 'answers that are not a list': g => { g.branches[0].log = { length: 3 } as never; }, 'an answer that is nothing': g => { g.branches[0].log[2] = null as never; }, 'an answer to nothing': g => { g.branches[0].log[2].k = ''; }, 'an answer nobody offered': g => { g.branches[0].log[1].a = 'fly'; }, 'an answer called constructor': g => { g.branches[0].log[1].a = 'constructor'; },
  'the first answer taken out': g => { g.branches[0].log.shift(); }, 'an answer said twice': g => { g.branches[0].log.splice(3, 0, copy(g.branches[0].log[3])); }, 'two answers the other way round': g => { const l = g.branches[0].log; [l[4], l[5]] = [l[5], l[4]]; }, 'answers after the last one': g => { g.branches[0].log.push({ k: 'nell/look', a: 'cord' }); },
  'a history that comes from itself': g => { g.branches[0].from = { id: 'a', at: 2 }; }, 'a history that comes from nowhere': g => { g.branches[1].from = { id: 'q', at: 3 }; }, 'a history from after the end': g => { g.branches[1].from = { id: 'a', at: 1e9 }; }, 'a from that is a word': g => { g.branches[1].from = 'a' as never; },
  'an opening in no scene': g => { g.branches[0].start = { scene: 'nowhere', arg: {} }; }, 'an opening in a scene called constructor': g => { g.branches[0].start = { scene: 'constructor', arg: {} }; }, 'an opening that is a number': g => { g.branches[0].start = 5 as never; }, 'an opening half way through': g => { g.branches[0].start = { scene: 'gus1', arg: {} }; }, 'somebody made to do what nobody can': g => { g.branches[0].fixed = { 'nell/bell': 'fly', __proto__: 'x' }; }, 'fixed that is a list': g => { g.branches[0].fixed = [1, 2] as never; },
  'a rhythm that is a word': g => { for (const c of g.branches[0].log) c.p = 'loud'; }, 'a rhythm of ten thousand': g => { for (const c of g.branches[0].log) c.p = { beats: Array.from({ length: 10000 }, (_, i) => i * 7) }; }, 'a wait of a year': g => { for (const c of g.branches[0].log) c.w = 3e7; }, 'a wait that is a word': g => { for (const c of g.branches[0].log) c.w = 'long' as never; }, 'everybody left to themselves': g => { for (const c of g.branches[0].log) c.s = 1; },
};
test('a town whose answers were edited opens as the town its own answers tell, or does not open', async () => {
  const heard: Record<string, number> = {}, lied: string[] = [];
  for (const shelved of [true, false]) for (const [what, edit] of Object.entries(EDITS)) {
    const p = structuredClone(paper); edit(p.game); const r = await table.bring(await signed({ ...p, ...(shelved ? {} : { shelves: undefined }) }));
    if (!r.ok) { assert.ok(SAID.has(r.why), `${what}: ${r.why}`); heard.refused = (heard.refused ?? 0) + 1; await unharmed(what); continue; }
    const t = await table.take(); assert.ok(t.ok, what); heard[r.note ?? 'without a word'] = (heard[r.note ?? 'without a word'] ?? 0) + 1;
    // Whatever it opened as, a save of that has to come to the same thing without its checkpoint.
    const { doc } = await table.host.ask({ k: 'save' }), now = await table.digest(); let told = ''; try { told = fromAnswers(doc); } catch (e) { told = (e as Error).message; } if (told !== now) lied.push(`${what}${shelved ? ', with its checkpoints' : ''}: ${told.slice(0, 90)}`);
    const back = await table.load(); assert.ok(back.ok); await unharmed(what);
  }
  console.log(`# ${Object.keys(EDITS).length} ways to edit the answers, with checkpoints and without: ${Object.entries(heard).map(([k, n]) => `${n} ${k}`).join(', ')}`);
  assert.deepEqual(lied, [], 'DEFECT 3: these opened as something their own answers do not say');
});

const SHELF: Record<string, (s: PackedStop, all: Shelves, g: GameDoc) => void> = {
  'later in the day': s => { s.world.t += 600; }, 'ten years on': s => { s.world.t += 10 * YEAR; }, 'before the town began': s => { s.world.t = -5; }, 'at no time': s => { s.world.t = NaN; }, 'in another town': s => { s.world.seed = 99; }, 'two answers earlier': s => { s.at -= 2; }, 'half an answer': s => { s.at -= 0.5; }, 'before the first answer': s => { s.at = -3; }, 'in another scene': s => { s.scene = 'wren1'; }, 'in no scene': s => { s.scene = 'nowhere'; },
  'with the bell rung otherwise': s => { s.world.story.choices.pilot = s.world.story.choices.pilot === 'sail' ? 'wait' : 'sail'; }, 'with another thing true': s => { s.world.story.flags.made = true; }, 'with a decision nobody made': s => { s.world.decisions[0].chosen = 'other'; }, 'with no story': s => { s.world.story = null as never; }, 'with nobody in the town': s => { s.world.town = {}; }, 'with no town': s => { s.world.town = null; },
  'with a town in ribbons': s => { const w = (v: unknown): void => { if (v && typeof v === 'object') for (const k of Object.keys(v)) { const o = v as Record<string, unknown>; if (ArrayBuffer.isView(o[k])) { o[k] = (o[k] as Uint8Array).slice(0, 3); return; } w(o[k]); } }; w(s.world.town); },
  'that belongs to the other history': (_, all) => { const a = all.a; all.a = { ...all.b, branch: 'a' }; all.b = { ...a, branch: 'b' }; }, 'that belongs to nobody': (_, all) => { all.zz = all.a; },
};
test('a town whose checkpoint was edited opens as the town its answers tell, or does not open', async () => {
  const lied: string[] = [], truth = fromAnswers(paper.game); let refused = 0, fell = 0;
  for (const [what, edit] of Object.entries(SHELF)) {
    const p = structuredClone(paper); edit(p.shelves.a, p.shelves, p.game); let f: Blob; try { f = await signed(p); } catch { refused++; continue; } const r = await table.bring(f); if (!r.ok) { assert.ok(SAID.has(r.why), `${what}: ${r.why}`); refused++; await unharmed(what); continue; } if (r.note) fell++;
    const t = await table.take(); assert.ok(t.ok, what); let now = ''; try { now = await table.digest(); } catch (e) { now = (e as Error).message; } if (now !== truth) lied.push(what); const back = await table.load(); assert.ok(back.ok); await unharmed(what);
  }
  console.log(`# ${Object.keys(SHELF).length} ways to edit a checkpoint: ${refused} refused, ${fell} fell back on the answers and said so, ${lied.length} believed`);
  assert.deepEqual(lied, [], 'DEFECT 3: a checkpoint was believed over the answers');
});

test('a save that is broken off at any point leaves the town before it or the town after it', async () => {
  const before = copy(paper.game), after = copy(paper.game); after.branches[0].log.pop();
  for (const point of ['write', 'written', 'verified', 'pointed', 'swept'] as Point[]) {
    const drawer = new Drawer(), one = createKeeper({ path: '/', store: drawer }); assert.ok((await one.save({ ...paper, game: before, shelves: undefined })).ok);
    const two = createKeeper({ path: '/', store: drawer, fault: at => { if (at === point) throw new Crash('the tab has gone'); } }); await two.load('auto'); await assert.rejects(two.save({ ...paper, turn: 9, game: after, shelves: undefined }), Crash);
    const r = await createKeeper({ path: '/', store: drawer }).load('auto'); assert.ok(r.ok, point); assert.equal(fromAnswers(r.doc.game as GameDoc), fromAnswers(['pointed', 'swept'].includes(point) ? after : before), point);
  }
});

test('kept at every moment of an evening and an afternoon, and opened by another process', async () => {
  const t = await Table.lay(11), files: string[] = [], want: string[] = [], where: string[] = []; let seen = '';
  await t.roam(21, f => { where.push(f.view.key); return f.view.t > START + YEAR && f.length > 30; }); const { doc } = await t.host.ask({ k: 'save' }), all = doc.branches[0].log;
  // Again from the start, stopping after each answer. The keeper is given what the page would give it, in the middle of whatever scene that is.
  const again = await Table.lay(11); for (let i = 0; i <= all.length; i++) { if (i % 3 === 0 || i === all.length || again.view.scene !== seen) { files.push(Buffer.from(await (await signed(await again.paper())).arrayBuffer()).toString('base64')); want.push(await again.digest()); } seen = again.view.scene; if (i < all.length) await again.act(all[i].a, all[i].p); }
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./reopen.ts', import.meta.url))], { input: files.join('\n') + '\n', encoding: 'utf8', maxBuffer: 1 << 24 }); assert.equal(r.status, 0, r.stderr); const got = r.stdout.trim().split('\n'); assert.equal(got.length, want.length);
  got.forEach((g, i) => assert.equal(g, `${want[i]} ${want[i]}`, `the ${i}th of them`)); console.log(`# ${want.length} saves of one life, ${new Set(where.map(k => k.split('/')[0])).size} scenes, ${((again.view.t - START) / DAY).toFixed()} days, opened in another process from the checkpoint and from the answers`);
});

test('ten histories, looked into in any order, stay the ten they were', async () => {
  const t = await Table.lay(5); await t.roam(5, f => f.view.t > START + YEAR); const d = dice('ten'), n = t.frame.length;
  for (let i = 0; i < 9; i++) { t.frame = await t.host.ask({ k: 'fork', at: d(n), from: 'a', name: `the ${i}th` }); await t.roam(50 + i, f => f.view.scene === 'under' || f.length > n); }
  const ids = (await t.host.ask({ k: 'histories' })).map(h => h.id), was = new Map<string, string>(); assert.equal(ids.length, 10); for (const id of ids) { await t.host.ask({ k: 'visit', id }); was.set(id, await t.digest()); } assert.ok(new Set(was.values()).size > 5, 'they are not all the same');
  for (let i = 0; i < 120; i++) { const id: string = ids[d(ids.length)]; await t.host.ask({ k: 'visit', id }); assert.equal(await t.digest(), was.get(id), `${id}, the ${i}th time`); }
  const { doc, shelves } = await t.host.ask({ k: 'save' }), g = quickly(Game.open(rig(), copy(doc))), h = quickly(Game.open(rig(), doc, shelves)); for (const id of ids) { assert.equal(g.digest(id), was.get(id)); assert.equal(h.digest(id), was.get(id)); }
});

test('the same town with every key of its file in another place, and what it lived kept in another order', () => {
  let state = 99; const roll = (n: number): number => { state = (Math.imul(state, 1103515245) + 12345) >>> 0; return Math.floor(state / 4294967296 * n); }, mixed = <T>(l: readonly T[]): T[] => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = roll(i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  const deep = (v: unknown): unknown => Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(mixed(Object.entries(v)).map(([k, x]) => [k, deep(x)])) : v;
  for (const seed of [1, 7]) { const g = Game.create(rig(), seed); for (let n = 0; n < 24; n++) g.act(g.suggest()!); const d = g.digest(), doc = copy(g.save()); for (let i = 0; i < 6; i++) { const h = quickly(Game.open(rig(), deep(doc) as typeof doc)); assert.equal(h.digest(), d); assert.equal(h.view.key, g.view.key); } }
});
test('looking at a town that has been built changes nothing, whoever looks and whenever they look at', async () => {
  const t = await Table.lay(5); await t.roam(5, f => f.view.t > START + YEAR); const was = await t.digest(), before = JSON.stringify((await t.host.ask({ k: 'save' })).doc), now = t.view.t;
  for (const at of [now, now + 1, now + DAY, now - 40 * DAY, now + 10 * YEAR, START, 0, -1, 1.5]) { let r; try { r = await t.host.ask({ k: 'crowd', spots: ['landing', 'ferry', 'hall'], t: at, most: 50 }); } catch { /* not a time anybody could look at */ } void r; assert.equal(await t.digest(), was, `somebody looked at ${at}`); }
  await t.host.ask({ k: 'histories' }); await t.host.ask({ k: 'habit' }); await t.host.ask({ k: 'about', id: 'a' }); await t.host.ask({ k: 'keepsakes' }); await t.keep(); assert.equal(await t.digest(), was); assert.equal(JSON.stringify((await t.host.ask({ k: 'save' })).doc), before);
});

test('the same years in pieces of any size are the same years', () => {
  const to = START + 420 * DAY + 611, whole = Town.create(9, { residents: 600 }); whole.advance(to); const was = whole.digest();
  for (const n of [1, 2, 3, 17, 999, 6000]) { const t = Town.create(9, { residents: 600 }); while (!t.advance(to, n)); assert.equal(t.digest(), was, `${n} at a time`); }
  const d = dice('pieces'), t = Town.create(9, { residents: 600 }); for (let at = START; at < to;) { at = Math.min(to, at + 1 + d(d(2) ? 90 : 9 * DAY)); while (!t.advance(at, 1 + d(400))); while (!t.advance(at)); } assert.equal(t.digest(), was, 'in pieces of no particular size');
});

test('the page and the engine, given the same answers, live the same life', async () => {
  // The host lets go of the thread whenever it has worked for a moment, and here something else happens in between.
  let waits = 0; const t = await Table.lay(5, undefined, async () => { waits++; await new Promise(r => setImmediate(r)); }); await t.roam(5, f => f.view.t > START + 12 * YEAR, 900); const { doc } = await t.host.ask({ k: 'save' }), was = await t.digest();
  assert.equal(fromAnswers(doc), was); const g = Game.create(rig(), 5); for (const c of doc.branches[0].log as Cmd[]) g.act(c.a, c.p, c.w); assert.equal(g.digest(), was); console.log(`# ${((t.view.t - START) / YEAR).toFixed(1)} years, and the host let go ${waits} times on the way`);
});
test('DEFECT 29, core/game.ts open(): the rules have changed since it was saved, and a town that is all there is refused', () => {
  // Every town has the number of the rules in its sum. With new rules the years that were put away no longer added up, so they were thrown out and everything was lived again from the first evening.
  // That stops at the first question that is asked differently now. Nobody could have opened any town they had.
  const g = wander(4, 'nell', (_g, sc) => sc.at(-1) === 'ruth', { most: 200, town: 5 }).game; g.act(g.suggest()!); const doc = { ...g.save(), rules: 'long ago' }, shelves = g.shelves(), here = shelves[doc.here], now = rig(), at = g.world.t;
  shelves[doc.here] = { ...here, sum: unpackWorld(here.world, now.town, now.open).digest('long ago') };
  const since = { ...now, scenes: { ...now.scenes, nell: function* () { throw new Error('the first evening is being lived again'); } as unknown as (typeof now.scenes)[string] } };
  const again = quickly(Game.open(since, JSON.parse(JSON.stringify(doc)), shelves)); assert.equal(again.view.key, g.view.key); assert.equal(again.world.t, at); assert.deepEqual(again.log, g.log); assert.equal(again.digest(), g.digest(), 'from here on it goes by the new ones'); again.act(again.suggest()!); assert.equal(again.log.length, g.log.length + 1);
  // One that does not add up under its own rules either is still not taken at its word.
  const bent = structuredClone(shelves); bent[doc.here] = { ...bent[doc.here], sum: 'something else' }; assert.throws(() => quickly(Game.open(since, JSON.parse(JSON.stringify(doc)), bent)), /lived again/);
});
