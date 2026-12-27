// Everything that has been found wrong, one thing to a test, each as small as
// it would go. A test in here fails until its fault is mended, says so in its
// message, and names the place. None of them is weakened or skipped to look
// better than it is. When one goes green, leave it here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, test } from 'node:test';
import { smallest, attempt } from '../../src/core/butterfly.ts';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import { SPOTS, walkMinutes, type SpotId } from '../../src/core/places.ts';
import { Game, quickly, type Cmd, type GameDoc, type PackedStop } from '../../src/core/game.ts';
import { Town } from '../../src/core/town/index.ts';
import type { Whereabouts } from '../../src/core/town/types.ts';
import { QUESTIONS, SHOCKS } from '../../src/content/goals.ts';
import { rig } from '../../src/content/rig.ts';
import { Host } from '../../src/play/host.ts';
import { Vault } from '../../src/play/pause/vault.ts';
import { createKeeper } from '../../src/save/index.ts';
import { doc as saved, Drawer } from '../save/kit.ts';
import { faults } from '../town/kit.ts';
import { wander } from '../wander.ts';
import { damaged, sweep } from './damage.ts';
import { engine, SHIFT_DONE, trapped, TRAP } from './kit.ts';
import { hm } from './laws.ts';
import { acts, flag, over, play } from './tiny.ts';

after(sweep);
const fixture = <T>(name: string): T => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')) as T;
/** Lives a list of answers. */
const relive = (g: Game, log: readonly Cmd[]): Game => { for (const c of log) g.act(c.a, c.p, c.w); return g; };
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/** Whether this throws a sentence somebody meant, and not whatever the machine says. */
const refuses = (f: () => unknown): string => { try { f(); return 'nothing was refused'; } catch (e) { return e instanceof RangeError ? '' : `${(e as Error).constructor.name}: ${(e as Error).message.split('\n')[0]}`; } };

// ---- what if
test('DEFECT 1, game.ts imagine() and under.ts: a habit picked up under the river sends every what-if off to live other lives', async () => {
  // Down there somebody takes "keep quiet" with them and goes on to Wren. In a history where the bell went differently that
  // habit is not lying there. The answer no longer fits, so they are left to themselves, and what anybody does down there
  // when left to themselves is go to the works and live Gus's life. And then Dell's, and Pim's. After half a minute it gives up.
  const e = await engine(), f = fixture<{ seed: number; log: Cmd[] }>('river'), g = relive(e.Game.create(trapped(e), f.seed), f.log); assert.ok(SHIFT_DONE(g));
  let where = ''; try { const x = e.quickly(g.imagine({ 'nell/bell': 'wait' }, w => w.story.flags['w18.done'] === true)); where = x.log.filter(c => c.k.startsWith('under/')).map(c => c.a).join(); } catch (x) { where = (x as Error).message; }
  assert.equal(where, 'wren18', `waiting for the bell instead, they still go on to Wren. What came of it was: ${where === TRAP ? 'somebody else’s life' : where}`);
});

test('DEFECT 6, butterfly.ts smallest(): an answer about a history that has moved on comes back as if it were about this one', () => {
  const g = Game.create(rig(), 3); for (const a of ['cord', 'sail', 'run', 'token'].slice(0, 2)) g.act(a); while (g.view.scene !== 'under') { const l = g.view.acts.filter(a => !a.off && !a.meta); g.act((l.find(a => a.weigh) ?? l[0]).id); }
  const want = QUESTIONS.filter(q => q.settled(g.world) && !q.met(g.world)).slice(0, 1).map(q => q.id), it = smallest(g, QUESTIONS, { want }); it.next(); const asked = g.log.length;
  while (!SHIFT_DONE(g)) { const l = g.view.acts.filter(a => !a.off && !a.meta), a = l.find(x => x.id === 'wren18') ?? l.find(x => x.weigh) ?? l[0]; g.act(a.id); }
  let r = it.next(), turned = ''; try { while (!r.done) r = it.next(); } catch (e) { turned = (e as Error).message; }
  if (turned) return; const v = r.value as { why: string; exact: boolean; stale?: boolean };
  assert.ok(!v.exact || v.stale || !['found', 'none', 'already'].includes(v.why), `asked after ${asked} answers and told after ${g.log.length}: "${v.why}", proved, with nothing to say that it is about ${asked}`);
});

test('DEFECT 7, butterfly.ts smallest(): what has not been decided yet is called impossible, and proved', () => {
  const g = Game.create(rig(), 3), q = QUESTIONS.find(x => x.id === 'show')!; assert.ok(!q.settled(g.world), 'nobody can say yet');
  let v; try { v = quickly(smallest(g, QUESTIONS, { want: ['show'] })); } catch { return; }
  assert.ok(v.why !== 'none' || !v.exact, `nobody has done anything yet, and the answer is "${v.why}", exact: ${v.exact}`);
});

test('DEFECT 16, scene.ts mind(): somebody whose changed mind no longer fits does the first thing on the list and not what they would do', () => {
  // Her sister would stay in. In one history she goes dancing. In that history, if the door had been shut, she would have stayed in.
  const r = play({
    nell: function* (s) { const { a } = yield* s.ask('door', acts('open!', 'shut!'), { self: 'open' }); s.world.story.flags.open = a === 'open'; s.world.story.next = 'late'; },
    late: function* (s) { s.world.story.flags.sister = s.mind('sister', 2, [{ id: 'bed', say: 'Go to bed' }, { id: 'stay', say: 'Stay in' }, { id: 'dance', say: 'Go dancing', ...(s.world.story.flags.open ? {} : { off: 'The door is shut' }) }], () => 'stay'); s.world.story.next = 'end'; yield* s.ask('wait', acts('wait'), { self: 'wait' }); },
  }), g = Game.create(r, 1); g.act('open'); g.act('wait'); assert.equal(g.world.story.flags.sister, 'stay');
  quickly(g.adopt(quickly(g.imagine({ 'late/sister': 'dance' }, over)))); assert.equal(g.world.story.flags.sister, 'dance');
  const x = quickly(g.imagine({ 'nell/door': 'shut' }, over)); assert.equal(x.world.story.flags.sister, 'stay', 'with the door shut she does what she would have done');
});

test('DEFECT 17, game.ts imagine() answer: a change is dropped without a word when they had looked round first and now would not', () => {
  // Out all night, then what if they had come home with the door open: left to themselves they look out, and go to bed. That is
  // walked into. Now from there: home with the door shut, and up all night instead. With it shut nobody looks out first.
  const r = play({
    nell: function* (s) { const { a } = yield* s.ask('door', acts('away!', 'open!', 'shut!'), { self: 'away' }); s.world.story.flags.door = a; s.world.story.next = a === 'away' ? 'end' : 'late'; },
    late: function* (s) { let looked = false; for (;;) { const { a } = yield* s.ask('night', acts('look', 'bed!', 'up!'), { self: s.world.story.flags.door === 'open' && !looked ? 'look' : 'bed' }); if (a === 'look') { looked = true; continue; } s.world.story.flags.night = a; s.world.story.next = 'end'; return; } },
  }), goals = [{ ...flag('both', 'night', 'up'), met: (w: Game['world']) => w.story.flags.night === 'up' && w.story.flags.door === 'shut' }], g = Game.create(r, 1); g.act('away');
  quickly(g.adopt(quickly(g.imagine({ 'nell/door': 'open' }, over)))); assert.deepEqual(g.log.map(c => c.a + (c.s ? '*' : '')), ['open', 'look*', 'bed*']);
  const x = quickly(g.imagine({ 'nell/door': 'shut', 'late/night': 'up' }, over)), v = quickly(smallest(g, goals, { want: ['both'] }));
  assert.equal(x.world.story.flags.night, 'up', `asked for "up" and got "${String(x.world.story.flags.night)}", and the search says "${v.why}", exact: ${v.exact}`); assert.equal(v.why, 'found');
});

test('DEFECT 18, game.ts adopt(): walking into an evening that was bent a little keeps the bend, and the save of it does not', () => {
  const g = Game.create(rig(), 5); while (g.view.scene !== 'under') { const l = g.view.acts.filter(a => !a.off && !a.meta); g.act((l.find(a => a.weigh) ?? l[0]).id); }
  const d = g.decisions().find(x => x.key === 'ruth/gate')!, other = d.options.find(o => !o.off && o.id !== d.chosen)!.id;
  for (const { say, bend } of SHOCKS) {
    const f = quickly(attempt(g, QUESTIONS, { 'ruth/gate': other }, { bend })); let id = ''; try { id = quickly(g.adopt(f.imagined)); } catch { continue; }
    const now = g.digest(), again = quickly(Game.open(rig(), copy(g.save()))); assert.equal(again.digest(), now, `history ${id}, walked into after ${say}, opens again as another one, and nothing in it says so`); quickly(g.visit('a'));
  }
});

// ---- the one door through which anything happens
test('DEFECT 8, game.ts step(): a second answer before the first is finished spoils the history for good', () => {
  // The town is a year behind and catching up, and somebody presses the button again.
  const r = play({ nell: function* (s) { yield* s.ask('go', acts('on', 'off'), { self: 'on' }); yield { k: 'work', done: 0, of: 1 }; s.world.story.next = 'end'; } }), g = Game.create(r, 1), first = g.step('on'); first.next();
  const said = refuses(() => g.act('on')); try { while (!first.next().done); } catch { /* it had its answer taken from under it */ }
  assert.deepEqual(g.log.map(c => c.k), ['nell/go'], `one question, answered ${g.log.length} times (${said || 'and it was refused'})`); quickly(Game.open(r, copy(g.save())));
});

test('DEFECT 8, game.ts Run.go(): an answer that breaks a scene stays in the book, and the town never opens again', () => {
  const r = play({ nell: function* (s) { const { a } = yield* s.ask('go', acts('break', 'mend'), { self: 'mend' }); if (a === 'break') throw new Error('A fault in a scene'); s.world.story.next = 'end'; } }), g = Game.create(r, 1); assert.throws(() => g.act('break'), /A fault in a scene/);
  assert.deepEqual(g.log, [], 'it did not happen, and it is in the log'); g.act('mend'); assert.equal(quickly(Game.open(r, copy(g.save()))).view.scene, 'end');
});

test('DEFECT 9, game.ts step(): a payload that cannot be written down gets past the door, or falls over in it', () => {
  const g = Game.create(rig(), 3), a = g.view.acts.find(x => !x.off && !x.meta)!.id, round: Record<string, unknown> = {}; round.self = round;
  for (const [what, p] of Object.entries({ 'a function': () => 1, 'a symbol': Symbol('x'), 'a very large whole number': 10n, 'something with itself inside it': round })) assert.equal(refuses(() => g.act(a, p)), '', what);
});

test('DEFECT 9, game.ts step(): a date in somebody’s hand, or a box in a box in a box, and the town can never be kept again', async () => {
  const g = Game.create(rig(), 3), a = g.view.acts.find(x => !x.off && !x.meta)!.id, store = new Drawer(), k = createKeeper({ path: '/', store }), keep = () => k.save(saved(g.log.length, { game: g.save() })); assert.ok((await keep()).ok);
  let deep: unknown = 1; for (let i = 0; i < 200; i++) deep = [deep]; if ([{ beats: [0, 20], at: new Date(0) }, deep].every(p => refuses(() => g.act(a, p)) === '')) return; const e = console.error; console.error = () => {}; try { const r = await keep(); assert.ok(r.ok, 'it was let in, and after that nothing could be saved'); } finally { console.error = e; }
});

test('DEFECT 9, game.ts step(): the log holds on to somebody else’s object, and changes when they do', () => {
  const g = Game.create(rig(), 3), p = { beats: [0, 34, 176] }, a = g.view.acts.find(x => !x.off && !x.meta)!.id; g.act(a, p); const was = JSON.stringify(g.log); p.beats.push(400); assert.equal(JSON.stringify(g.log), was);
});

test('DEFECT 4, game.ts fresh(): a new history can be given a name that is taken, and what was there is gone', () => {
  const g = Game.create(rig(), 3); g.act(g.view.acts[0].id); quickly(g.fork(0)); quickly(g.visit('a')); const d = { ...g.save(), count: 1 }, h = quickly(Game.open(rig(), copy(d))), had = h.list().map(b => b.id), id = quickly(h.fork(1));
  assert.ok(!had.includes(id), `there was already a history called ${id}, and now there are ${h.list().length} and not ${had.length + 1}`);
});

// ---- looking
test('DEFECT 5, world.ts digest(): a town that has only been looked at is no longer the same town', () => {
  const g = Game.create(rig(), 7), before = g.digest(); g.world.town.person(70); assert.equal(g.digest(), before, 'somebody asked how old a neighbor was');
});

// ---- putting it away and taking it out again
test('DEFECT 2, vault.ts raise() and game.ts open(): a town kept under other rules opens as a different town, and nobody is told', async () => {
  // The same answers, read by a build in which painters earn a dollar a month more. Every answer still fits, so nothing complains.
  const g = wander(1, 'nell', g => g.world.t > START + YEAR, { town: 2 }).game, mine = copy(g.save()), root = damaged([['core/works/index.ts', 'paint: 300000', 'paint: 300100']]);
  const [other, theirs, town] = await Promise.all([engine(root), import(root + 'content/rig.ts') as Promise<typeof import('../../src/content/rig.ts')>, import(root + 'core/town/index.ts') as Promise<typeof import('../../src/core/town/index.ts')>]);
  theirs.settleTown(seed => town.Town.create(seed), p => town.Town.unpack(p)); assert.notEqual(other.quickly(other.Game.open(theirs.rig(), mine)).digest(), g.digest(), 'it is another town by now');
  // So whoever opens one that says it was made under other rules has to say something.
  const doc = { ...mine, rules: 'the ones before', content: 'the ones before' }, file = await createKeeper({ path: '/', store: new Drawer() }).exportFile(saved(3, { game: doc, stamp: { format: 1, rules: doc.rules, content: doc.content, build: 'before' } }));
  Vault.store = new Drawer(); const host = new Host(); await host.ask({ k: 'start', seed: 1 }); await host.ask({ k: 'keep', ask: { do: 'open', path: '/' } }); const offer = await host.ask({ k: 'keep', ask: { do: 'bring', file } }) as { ok: boolean; note?: string }; Vault.store = undefined;
  assert.ok(!offer.ok || offer.note, 'it was written under other rules, it has been worked out again under these, and the player is told nothing');
});

test('DEFECT 2, content/index.ts CONTENT: a town kept this morning is two different towns now, and says it is neither', async () => {
  // Written by the game as it was before Hollis had a mind of his own. The stamp was not changed when he got one, so this
  // opens without a word: from its checkpoint with six decisions in it, and from its answers with seven.
  const f = fixture<{ was: string; game: GameDoc; shelves: Record<string, PackedStop> }>('before'), writer = createKeeper({ path: '/', store: new Drawer() }), opened: { digest: string; answers: number; note?: string }[] = [];
  for (const shelves of [f.shelves, {}]) {
    Vault.store = new Drawer(); const host = new Host(); await host.ask({ k: 'start', seed: 1 }); await host.ask({ k: 'keep', ask: { do: 'open', path: '/' } }); Vault.store = undefined;
    const offer = await host.ask({ k: 'keep', ask: { do: 'bring', file: await writer.exportFile(saved(3, { game: f.game, shelves, stamp: { format: 1, rules: f.game.rules, content: f.game.content, build: 'before' } })) } }) as { ok: boolean; note?: string; why?: string }; if (!offer.ok) return; await host.ask({ k: 'keep', ask: { do: 'take' } });
    opened.push({ digest: await host.ask({ k: 'digest' }), answers: (await host.ask({ k: 'save' })).doc.branches[0].log.length, ...(offer.note ? { note: offer.note } : {}) });
  }
  assert.ok(opened.every(o => o.digest === f.was || o.note), `it was ${f.was} when it was put away, and is ${opened[0].digest} with its checkpoint and ${opened[1].digest} without, from the same ${opened[0].answers} answers, and nobody is told that the game has changed`);
});

test('DEFECT 3, game.ts open(): a checkpoint is believed even when it belongs to another history', () => {
  // Two evenings, the same length, that went differently. The checkpoint of one is put with the answers of the other.
  const live = (bell: string): Game => { const g = Game.create(rig(), 5); while (g.view.scene !== 'under') { const l = g.view.acts.filter(a => !a.off && !a.meta), w = l.filter(a => a.weigh); g.act((w.find(a => a.id === bell) ?? w[0] ?? l[0]).id); } return g; };
  const a = live('sail'), b = live('wait'), mine = b.shelves().a as PackedStop, doc = copy(a.save()) as GameDoc; const last = doc.branches[0].log.length; if (mine.at > last) mine.at = last;
  let h: Game; try { h = quickly(Game.open(rig(), doc, { a: mine })); } catch { return; } assert.notEqual(a.digest(), b.digest());
  assert.equal(h.digest(), a.digest(), `the answers say the bell was "sail" and the town says "${h.world.story.choices.pilot}"`);
});

// ---- the town
test('DEFECT 12, town/index.ts advance(): a town asked to go a step at a time says it has arrived when it has not', () => {
  const f = fixture<{ seed: number; days: number }>('minute'), to = START + Math.floor(f.days) * DAY + 480, whole = Town.create(f.seed); whole.advance(to); const bits = Town.create(f.seed); bits.advance(to - 1); while (!bits.advance(to, 1));
  assert.equal(bits.digest(), whole.digest(), `eight in the morning on day ${Math.floor(f.days)}: it stopped with somebody’s birthday still to come`);
});

test('DEFECT 11, town/money.ts repay(): somebody who has died breaks their promise', () => {
  const f = fixture<{ seed: number; residents: number; until: number }>('promise'), t = Town.create(f.seed, { residents: f.residents }); t.advance(f.until * DAY);
  const died = new Map(t.events({ kinds: ['died'] }).map(e => [e.who[0], e.t])), broke = t.events({ kinds: ['broken'] }).filter(e => (died.get(e.who[0]) ?? Infinity) < e.t); assert.deepEqual(broke.map(e => `${t.person(e.who[0])!.first} died on day ${Math.floor(died.get(e.who[0])! / DAY)} and broke a promise ${e.note} on day ${Math.floor(e.t / DAY)}`), []);
});

test('DEFECT 13, town/ties.ts feel(): hearing that somebody has died counts as having met them', () => {
  const f = fixture<{ seed: number; residents: number; years: number }>('met'), t = Town.create(f.seed, { residents: f.residents }); t.advance(START + f.years * YEAR); const out: string[] = [];
  for (const p of t.living()) for (const x of t.person(p)!.ties) { const o = t.person(x.to)!; if (o.died !== undefined && x.met > o.died) out.push(`${t.person(p)!.first} last met ${o.first} ${((x.met - o.died) / DAY).toFixed(1)} days after ${o.first} died`); } assert.deepEqual(out, []);
});

test('DEFECT 14, town/work.ts worksNews(): two men who have died are paid for the works', () => {
  const t = Town.create(101); t.advance(3862 * DAY); const died = new Map(t.events({ kinds: ['died'] }).map(e => [e.who[0], e.t])), paid = t.events({ kinds: ['gave'] }).filter(e => e.note === 'for the works' && e.who.some(p => (died.get(p) ?? Infinity) < e.t));
  assert.deepEqual(paid.map(e => `${e.who.map(p => t.person(p)!.first).join(' and ')}, $${e.n! / 100}, on day ${Math.floor(e.t / DAY)}, and they died on ${e.who.map(p => Math.floor((died.get(p) ?? 0) / DAY)).join(' and ')}`), []);
});

/** The nights in these days when somebody missed the last boat and slept where they were, and who. The towns take another course whenever anything else in them is mended, so nobody is named here. */
function stranded(t: Town, from: number, to: number, most = Infinity, least = 5): { d: number; who: number[]; where: string[] }[] {
  const out: { d: number; who: number[]; where: string[] }[] = []; for (let d = from; d < to && out.length < most; d++) { t.advance((d + 1) * DAY); const l = (['office', 'shelter'] as const).flatMap(spot => t.present(spot, d * DAY + 180, Infinity).filter(w => w.doing === 'sleeping').map(w => [w.pid, spot, w.note ?? ''] as const)); if (l.length) out.push({ d, who: l.map(x => x[0]), where: l.map(x => `${x[1]}: ${x[2]}`) }); }
  assert.ok(out.length >= least, `only ${out.length} such nights, so this says nothing. Try other days`); return out;
}
/** Such nights in one town after another until there are enough of them. How many a town has depends on everything else in it. */
function lodgers(least = 40): { t: Town; seed: number; d: number; who: number[]; where: string[] }[] {
  for (let seed = 4; seed < 24 && lodged.length < least; seed++) { const t = Town.create(seed); for (const x of stranded(t, 900, 2600, 15, 0)) lodged.push({ t, seed, ...x }); } assert.ok(lodged.length >= least, `only ${lodged.length} such nights in twenty towns, so this says nothing`); return lodged;
}
const lodged: { t: Town; seed: number; d: number; who: number[]; where: string[] }[] = [];
test('DEFECT 10, town/day.ts Day(): asleep in the yard office, and booked on the morning boat from the other side', () => {
  // Dell misses the last boat, sleeps under the coats, and is still given a seat on the ferry from home. When that boat goes
  // without somebody who was never there, she is on her own porch at one o'clock, and no boat brought her.
  const out: string[] = []; for (const { t, seed, d, who } of lodgers()) for (const p of who) {
    const l = t.day(p, d * DAY); for (const [i, b] of l.entries()) { const a = l[i - 1]; if (a && ![a, b].some(x => ['ferry', 'launch', 'bus'].includes(x.spot)) && walkMinutes(a.spot, b.spot) === Infinity) out.push(`town ${seed}: ${t.person(p)!.first} is at ${a.spot} until ${hm(a.until)} and at ${b.spot} from ${hm(b.from)}, on day ${d}`); }
  }
  assert.deepEqual(out, []);
});

test('DEFECT 10, town/day.ts leave(): what a boat says it carried is not who was on it', () => {
  const out: string[] = []; let boats = 0; for (const { t, seed, d } of lodgers()) for (const r of t.runs(d * DAY).filter(r => r.id < 16)) {
    const l = t.present(r.seats === 12 ? 'launch' : 'ferry', d * DAY + r.at, Infinity), crew = l.filter(w => w.doing === 'working').length;
    // The boats are counted at dawn. Whoever is taken ill at work, or moves over the river that morning or after the last boat the night before, goes by one that did not expect them, and those boats are another matter.
    if (l.some(w => t.day(w.pid, d * DAY).some(s => /ill in bed|at the clinic/.test(s.note ?? '')) || t.events({ who: w.pid, since: (d - 1) * DAY, until: d * DAY + r.at, kinds: ['moved', 'evicted', 'arrived', 'left', 'partnered', 'parted'] }).length)) continue;
    boats++; if (r.riders < l.length - crew || r.riders > l.length) out.push(`town ${seed}: the ${hm(r.at)} on day ${d} says ${r.riders}, and ${l.length - crew} are on it`);
  }
  assert.ok(boats > 200, `${boats} boats looked into`); assert.deepEqual(out, []);
});

test('DEFECT 10, town/day.ts Day(): people are left on the landing for want of a seat, and one is kept for somebody asleep on the other bank', () => {
  const t = Town.create(17), out: string[] = []; for (const { d } of stranded(t, 8200, 9400, 50)) for (const r of t.runs(d * DAY).filter(r => r.id < 16 && r.left > 0 && r.riders === r.seats)) {
    const at = d * DAY + r.at, aboard = t.present(r.seats === 12 ? 'launch' : 'ferry', at, Infinity).filter(w => w.doing !== 'working').length, still = new Set(t.present(r.from, at + 1, Infinity).filter(w => w.doing === 'waiting').map(w => w.pid)), left = t.present(r.from, at - 1, Infinity).filter(w => w.doing === 'waiting' && still.has(w.pid) && /missed/.test(t.day(w.pid, d * DAY).find(s => s.until > at + 10)?.note ?? '')).map(w => t.person(w.pid)!.first);
    if (aboard < r.seats && left.length) out.push(`the ${hm(r.at)} on day ${d} went with ${aboard} aboard and ${r.seats} seats, said it was full, and left ${left.join(' and ')} standing there`);
  }
  assert.deepEqual(out, []);
});

test('DEFECT 10, town/day.ts SAYS: asleep in the bus shelter, and it says the yard office', () => {
  assert.deepEqual([...new Set(lodgers().flatMap(x => x.where))].filter(x => x.startsWith('shelter') && x.includes('yard office')), []);
});

/** Everybody at one minute to twelve and at one minute past, and whoever is further away than anybody walks in two minutes. Boats and buses are under way, and are left out. */
function midnight(t: Town, d: number): { p: number; was: string; now: string; far: number; did: string; note: string }[] {
  const at = (m: number): Map<number, Whereabouts> => new Map((Object.keys(SPOTS) as SpotId[]).flatMap(s => t.present(s, m, Infinity)).map(w => [w.pid, w])), a = at((d + 1) * DAY - 1), b = at((d + 1) * DAY + 1), wet = ['ferry', 'launch', 'bus'];
  return [...a].flatMap(([p, x]) => { const y = b.get(p); if (!y || x.spot === y.spot || wet.includes(x.spot) || wet.includes(y.spot)) return []; const far = walkMinutes(x.spot, y.spot); if (x.doing === 'commuting' && y.doing === 'commuting' && far < Infinity) return []; return far > 3 ? [{ p, was: x.spot, now: y.spot, far, did: x.doing, note: y.note ?? '' }] : []; });
}
test('DEFECT 22, town/day.ts lay(): they turned round, went home and went to bed, and at midnight they are asleep on the other side of the water', () => {
  // A journey home that was called off because there was nobody to bring is taken for one that nobody ever finished.
  const t = Town.create(1), out: string[] = []; for (let d = 900; d < 930; d++) { t.advance((d + 1) * DAY + 400); for (const x of midnight(t, d)) if (x.did === 'sleeping' && x.far === Infinity) out.push(`${t.person(x.p)!.first} goes to sleep at ${x.was} on day ${d}, and at one minute past midnight is at ${x.now}, ${x.note}`); }
  assert.deepEqual(out, []);
});

test('DEFECT 22, town/day.ts lay(): they missed the boat to a night shift and went to bed, and at midnight they are at work on the other side', () => {
  const out: string[] = []; for (const [seed, d] of [[3, 850], [10, 1003]]) { const t = Town.create(seed); t.advance((d + 1) * DAY + 400); for (const x of midnight(t, d)) { const now = t.whereabouts(x.p, (d + 1) * DAY + 1).doing; if (x.did === 'sleeping' && now === 'working') out.push(`town ${seed}: ${t.person(x.p)!.first} is asleep at ${x.was} at 23:59 on day ${d}, and at 0:01 is at work at ${x.now}`); } }
  assert.deepEqual(out, []);
});

test('DEFECT 23, town/day.ts lay(): whoever sweeps out the buses until twelve is in bed at home as the clock strikes', () => {
  // Shifts that end after midnight are walked home from the day after, and ones that end before it the same day. This one ends on it, and is not walked home from at all.
  const t = Town.create(17), out: string[] = []; for (let d = 8200; d < 8214; d++) { t.advance((d + 1) * DAY + 400); for (const x of midnight(t, d)) if (x.did === 'working') out.push(`${t.person(x.p)!.first} is at work at ${x.was} at 23:59 on day ${d}, and at 0:01 at ${x.now}, ${x.far} minutes’ walk away`); }
  assert.deepEqual(out, []);
});

test('DEFECT 23, town/day.ts lay(): whatever anybody is in the middle of at midnight is over: the walk home, a child’s wait at the hall, a night on a bench with no boat', () => {
  // Every day is laid out by itself, and nothing says how the one before it ended.
  const out: string[] = []; for (const [seed, d] of [[25, 1111], [25, 2341], [2, 1051]]) { const t = Town.create(seed); t.advance((d + 1) * DAY + 400); for (const x of midnight(t, d)) if (x.did !== 'working' && x.did !== 'sleeping') { const p = t.person(x.p)!; out.push(`town ${seed}, day ${d}: ${p.first}, ${p.age}, is ${x.did} at ${x.was} at 23:59 and ${t.whereabouts(x.p, (d + 1) * DAY + 1).doing} at ${x.now} at 0:01, ${x.far === Infinity ? 'over the water' : `${x.far} minutes’ walk away`}`); } }
  assert.deepEqual(out, []);
});

test('DEFECT 24, town/day.ts fetched(): children of four are at the after-school club until ten at night, every school night, and nobody says a word', () => {
  // The club is meant to be over by half past six (cross.ts). Somebody who works until ten comes for them after that, whoever else is at home, and it is only ever remarked on when a boat was missed.
  const t = Town.create(1), out: string[] = []; for (let d = 900; d < 907; d++) { t.advance((d + 1) * DAY + 400); for (const w of t.present('hall', d * DAY + 21 * 60, Infinity)) { const p = t.person(w.pid)!; if (p.age <= 10 && w.note === 'the after-school club' && !out.some(x => x.startsWith(`${p.first}, `))) out.push(`${p.first}, ${p.age}, is at the after-school club at nine at night on day ${d}, until ${hm(w.until)}`); } }
  assert.deepEqual(out, []);
});

test('DEFECT 20, town/life.ts birthday(): thirteen people in five rooms for years, where the town’s own check says eleven is enough', () => {
  // Two families under one roof. A mother is less likely to have another the more she has, but nobody counts whose the others are, or the rooms.
  const t = Town.create(99), out = new Set<string>(); for (let y = 1; y <= 4; y++) { t.advance(START + y * YEAR); for (const f of faults(t)) out.add(f); } assert.deepEqual([...out], []);
});

/** Two places with water between them and nothing that floats, or nothing at all. */
const dry = (l: readonly { from: number; until: number; spot: string; doing: string; note?: string }[]): string => {
  let last: (typeof l)[number] | null = null, wet = false;
  for (const x of l) { if (['ferry', 'launch', 'bus'].includes(x.spot) || (x.note ?? '').includes('long way around')) { wet = true; continue; } if (x.doing === 'commuting') continue; if (last && !wet && walkMinutes(last.spot as SpotId, x.spot as SpotId) === Infinity) return `${last.doing} at ${last.spot} from ${hm(last.from)} to ${hm(last.until)}, and ${x.doing} at ${x.spot} at ${hm(x.from)}`; last = x; wet = false; } return '';
};
test('DEFECT 25, town/day.ts Day(): somebody comes off a night shift, and is still at work when they are at their own gate over the water', () => {
  // The way home from the night and the way home from the shopping were both kept as "the way home", and the second one was taken for both.
  // So they sorted parcels from midnight till eight in the morning, went out by their own front door, and got home from the night at a quarter to one, with the shopping. Every Saturday.
  const t = Town.create(31), out: string[] = []; let nights = 0; for (const [a, b] of [[1082, 1097], [2215, 2245]]) {
    t.advance(a * DAY); const late = t.living().filter(p => (t.person(p)!.job?.end ?? 0) >= DAY);
    for (let d = a; d < b; d++) { t.advance((d + 1) * DAY); for (const p of late) { const l = t.day(p, d * DAY); if (l[0]?.doing === 'working') nights++; const x = dry(l); if (x) out.push(`${t.person(p)!.first} on day ${d}: ${x}`); } }
  }
  assert.ok(nights > 200, `${nights} nights looked at`); assert.deepEqual(out, []);
});

test('DEFECT 26, town/life.ts fallIll(): twelve days in the clinic with a bad back, and a cold sends them home for the evening and back again before breakfast', () => {
  const out: string[] = []; let stays = 0; for (const [seed, d1] of [[36, 3046], [61, 7876]]) {
    const t = Town.create(seed); t.advance((d1 + 1) * DAY); for (const e of t.events({ since: (d1 - 60) * DAY, kinds: ['ill'], limit: Infinity })) {
      if (e.spot !== 'station') continue; const p = e.who[0]; stays++; let home = '';
      for (let d = Math.floor(e.t / DAY); d <= d1; d++) for (const x of t.day(p, d * DAY)) { if (x.until <= e.t) continue; if (x.note === 'ill in bed') home ||= `day ${d} at ${hm(x.from)}`; else if (x.note === 'at the clinic' && home) { out.push(`town ${seed}: ${t.person(p)!.first} is ill in bed at home on ${home}, and at the clinic on day ${d} at ${hm(x.from)}`); d = d1; break; } }
    }
  }
  assert.ok(stays > 8, `${stays} times somebody was kept at the clinic`); assert.deepEqual(out, []);
});

test('DEFECT 27, town/talk.ts hold(): who told them is one person, and when is when somebody else did', () => {
  // The second teller made them surer and moved the hour, and the name stayed. In town 24 somebody has it from a neighbor who had left on the evening boat, an hour and a half after it went.
  const t = Town.create(7), [a, b, c] = [2, 3, 5], tell = (k: Parameters<Town['tell']>[0]): void => { const r = t.tell(k); assert.ok(r.ok, r.ok ? '' : r.why); }; tell({ k: 'fact', subject: 1, what: 'means to sell', value: 1, seenBy: [a, b] }); const fact = t.beliefs(a).find(x => x.t === t.now)!.fact, it = (): { from: number; t: number; sure: number } => t.beliefs(c).find(x => x.fact === fact)!;
  tell({ k: 'tell', from: a, to: c, fact }); const first = { from: a, t: t.now }, sure = it().sure; assert.deepEqual([it().from, it().t], [first.from, first.t]); t.advance(t.now + 90); tell({ k: 'tell', from: b, to: c, fact }); assert.ok(it().sure > sure, 'two people saw it');
  assert.deepEqual([it().from, it().t], [b, t.now], `they have it from ${it().from}, ${(t.now - it().t) / 60} hours ago, and nobody by that number said anything then`);
});

test('DEFECT 15, town/commands.ts cash and promise: a number too large to keep is taken, and the books are ruined', () => {
  const t = Town.create(1, { residents: 240 }), p = t.living()[5], was = t.money().all, paid = t.tell({ k: 'cash', who: p, cents: 1e308, note: 'a windfall' }); assert.ok(!paid.ok || t.money().all === was, `there was $${was / 100} in the world, and now there is $${t.money().all / 100}`);
  const u = Town.create(1, { residents: 240 }), due = 2 ** 31, r = u.tell({ k: 'promise', from: 1, to: 2, what: 'to be there', due }); assert.ok(!r.ok || u.promise(r.id!)!.due === due, `due in minute ${due}, and kept as ${r.ok && u.promise(r.id!)!.due}`);
});

test('DEFECT 28, town/ties.ts season() and feel(): two friends each have a different day for the last time they met', () => {
  const t = Town.create(7); t.advance(START + 3 * YEAR); let pairs = 0; const out: string[] = [];
  for (const p of t.living()) for (const x of t.person(p)!.ties) { const back = x.to > p ? t.person(x.to)!.ties.find(y => y.to === p) : undefined; if (!back) continue; pairs++; if (back.met !== x.met) out.push(`${p} and ${x.to}, ${Math.round(Math.abs(back.met - x.met) / DAY)} days apart`); }
  assert.ok(pairs > 5000, String(pairs)); assert.deepEqual(out.slice(0, 5), [], `${out.length} of ${pairs} pairs`);
});
