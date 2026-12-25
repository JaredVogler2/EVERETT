// "The smallest change that would have done it", held up against every history
// there is, by something that shares no code with the search.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import type { Game } from '../../src/core/game.ts';
import { butterfly, timeline } from '../../study/butterfly.mjs';
import { inStudy, KEYS } from '../histories.ts';
import { duel, judge, type Score } from './duel.ts';
import { trial } from './fuzz.ts';
import { besides, engine, odd, short, trapped, type Engine } from './kit.ts';
import { answer, changed, every, standing, stageOf, type Every, type Leaf } from './oracle.ts';

const e: Engine = await engine(), SEEDS = Array.from({ length: 30 }, (_, i) => i + 1), FACTS = ['freight', 'show', 'apprentice', 'child', 'story', 'robotics', 'ari', 'train', 'bus', 'freightReady', 'showReady', 'workshop', 'kitHome', 'joHome'];
const inKeys = (k: string): boolean => (KEYS as readonly string[]).includes(k);
/** The study has six commitments in it. The game has gone on to have more of them, and the study knows nothing about those. */
const studied = (l: Leaf): boolean => l.picks.every(p => inKeys(p.key) || p.to === p.was), WHOLE = 288;
const picked = (l: Leaf): string[] => KEYS.map(k => l.picks.find(p => p.key === k)?.to ?? '');
/** The afternoon in the hangar with a stopwatch: one jig, one inspector, and a minute at a time. No schedule is worked out anywhere in it. */
function stopwatch(before: { ariAboard: boolean; trainMade: number; transfers: number; kitOnTime: boolean; joOnTime: boolean; kitHomeTonight: boolean }, first: string, bench: string, until: string, quick: boolean): Record<string, boolean> {
  const ring = ['freight', 'show', 'workshop'], line = [...ring, ...ring].slice(ring.indexOf(first)).slice(0, 3), van = before.transfers === 6, go = van ? 155 : 140, shut = until === 'home' ? go : 240;
  const work: Record<string, number> = { freight: before.ariAboard ? 60 : 70, show: before.trainMade ? 45 : 60, workshop: before.kitOnTime ? 45 : before.joOnTime ? 50 : before.kitHomeTonight ? 55 : 60 }, look: Record<string, number> = { freight: 25, show: 20, workshop: 15 }, signed: Record<string, number> = {}; work[bench] -= 20; if (quick) for (const k of ring) look[k] -= 5;
  const waiting: string[] = []; let jig = line.shift(), desk: string | undefined;
  for (let minute = 0; minute <= shut; minute++) { if (jig && !work[jig]) { waiting.push(jig); jig = line.shift(); } if (desk && !look[desk]) { signed[desk] = minute; desk = undefined; } desk ??= waiting.shift(); if (jig) work[jig]--; if (desk) look[desk]--; }
  const by = (k: string, t: number): boolean => signed[k] !== undefined && signed[k] <= t; return { freight: by('freight', 120), show: by('show', 135), apprentice: bench === 'workshop' && by('workshop', 240), child: until === 'home', freightReady: by('freight', 240), showReady: by('show', 240), workshop: by('workshop', 240), sound: !quick };
}
const table: string[] = []; after(() => { for (const line of table) console.log(line); });
let score: Score; const habits: string[] = [], hold = new Map<number, { g: Game; all: Every }>();

test('from thirty histories, some of them odd, the search and the oracle say the same thing', () => {
  score = duel(e, SEEDS, { mixed: 9, budgets: true, hold });
  table.push(`# the oracle: ${score.bases} histories to start from, ${score.searches} searches, ${score.same} the same, ${score.wrong.length} different, ${score.strayed.length} that never came back`, `# ${Object.entries(score.tally).map(([k, n]) => `${k}: ${n}`).join(', ')}`);
  assert.deepEqual(score.wrong, []);
});

test('the same from evenings that begin in the next seat along, where Nell and Kit and Ruth make up their own minds', () => {
  // Not one of theirs is an answer in the log. They are changed by telling somebody what they decided, which is another road through the game.
  let minds = 0; for (const [window, seeds, budgets] of [['evening', SEEDS.slice(0, 8), true], ['shift', SEEDS.slice(0, 4), false]] as const) {
    const s = duel(e, seeds, { mixed: 8, budgets, base: seed => besides(e, seed, window) }); for (const seed of seeds) minds += besides(e, seed, window).decisions().filter(d => d.by === 'self').length;
    table.push(`# from the next seat along, ${window}: ${s.bases} histories to start from, ${s.searches} searches, ${s.same} the same, ${s.wrong.length} different, ${s.strayed.length} where a habit was lost; ${Object.entries(s.tally).filter(([k]) => /found|none|ties|kept|alone/.test(k)).map(([k, n]) => `${k}: ${n}`).join(', ')}`); assert.deepEqual(s.wrong, []); habits.push(...s.strayed);
  }
  assert.ok(minds > 20);
});

test('nobody who has got into the way of doing something is made to do what a stranger would do', () => { assert.deepEqual(habits.map(x => x.split('\n')[0]), [], 'DEFECT 1, in the seat beside her: what she did to pass the time is no longer on offer, and the next thing she did is forgotten too'); });

test('nobody who picked something up under the river is sent to live a different life', () => {
  assert.equal(score.strayed.length, 0, `DEFECT 1: ${score.strayed.length} of ${score.searches} searches went off into the town and never answered. The first:\n  ${score.strayed[0]}`);
});

test('all the cases that had to be there were there', () => {
  const t = score.tally; for (const [k, n] of Object.entries({ [`${WHOLE} histories`]: 24, 'found at 1': 50, 'found at 2': 20, 'found at 3': 3, already: 100, none: 50, ties: 30, 'something kept': 50, 'something left alone': 50, budget: 500, 'best found so far': 20, 'called off': 20, 'called off with something in hand': 5 })) assert.ok((t[k] ?? 0) >= n, `${k}: ${t[k] ?? 0} of the ${n} there should be`);
});

test('each of them by name', () => {
  // The bell let go by, the kit given, the gate left, the workshop all day, and staying on. Written out so that what is claimed can be read.
  const base = (must: Record<string, string>, seed = 5) => { const g = odd(e, seed, 'shift', { plain: true, must }); return { g, all: every(e, g, e.QUESTIONS) }; };
  const a = base({ 'nell/bell': 'wait', 'kit/token': 'give', 'ruth/gate': 'leave', 'wren18/first': 'workshop', 'wren18/bench': 'workshop', 'wren18/until': 'stay' }), ask = (want: string[], keep: string[] = [], shut: string[] = []) => { const r = judge(e, a.g, a.all, want, keep, shut); assert.equal(r.what, '', `${want.join('+')}: ${r.what}`); return r; };
  assert.equal(a.all.leaves.length, WHOLE, 'somebody has been given something new to decide: say how many histories there are now'); assert.equal(a.all.leaves.filter(studied).length, 144);
  assert.equal(ask(['apprentice']).a.why, 'already');
  // A changed evening gets the story out, but only by taking something from the club, and nobody who will not give that up can have it.
  const story = ask(['story']); assert.equal(story.a.changes, 1); assert.equal(ask(['story'], ['robotics']).a.why, 'none');
  assert.equal(ask(['story'], [], e.OLD_EVENING.slice()).a.why, 'none', 'nothing done the next day can mend it');
  const two = ask(['child', 'story']); assert.equal(two.a.changes, 2, 'one evening’s change and one morning’s'); assert.equal(two.a.ties.length, 0); assert.equal(ask(['story', 'show']).a.ties.length, 1, 'two ways, the same size');
  // Taking either of the two away again leaves it undone, which is what "needed" promises.
  for (const l of [two.a.best!, ...two.a.ties]) { const mine = l.picks.filter(p => p.to !== p.was); assert.equal(mine.length, 2); for (const p of mine) { const without = a.all.leaves.find(x => x.far === 1 && x.picks.some(y => y.key === mine.find(q => q !== p)!.key && y.to === mine.find(q => q !== p)!.to)); assert.ok(without && !(without.facts.child && without.facts.story), `${p.key} was not needed`); } }
  const tied = e.QUESTIONS.filter(q => !a.all.was[q.id]).map(q => ask([q.id])).filter(r => r.a.ties.length); assert.ok(tied.length, 'something can be had in two equally small ways');
});

test('stopping half way leaves nothing behind, wherever it is stopped', () => {
  for (const seed of [2, 6, 9, 12]) {
    const g = odd(e, seed, 'shift', { plain: true }), before = g.digest(), log = JSON.stringify(g.save()), want = e.QUESTIONS.filter(q => !q.quiet && q.settled(g.world) && !q.met(g.world)).map(q => q.id).slice(0, 3);
    for (const stop of [0, 1, 2, 3, 5, 9, 17, 40, 111, 290]) { const it = e.smallest(g, e.QUESTIONS, { want }); for (let i = 0; i < stop; i++) if (it.next().done) break; it.return(undefined as never); assert.equal(g.digest(), before); assert.equal(JSON.stringify(g.save()), log); assert.equal(g.list().length, 1); }
    // And it can be asked again as if nothing had happened.
    const all = every(e, g, e.QUESTIONS); if (want.length) assert.equal(judge(e, g, all, want, [], []).what, '');
  }
});

test('walked into, a history is the one the oracle lived, and still is when it has been put away and taken out', () => {
  let walked = 0, minds = 0, again = 0; const wrong: string[] = [], until = (g: ReturnType<typeof odd>) => { const end = g.world; return (w: typeof end): boolean => e.QUESTIONS.every(q => !q.settled(end) || q.settled(w)); };
  for (const [name, make] of [['the evening and the shift', (s: number) => odd(e, s, 'shift', { plain: true })], ['the next seat along', (s: number) => besides(e, s, 'shift')]] as const) for (const seed of [2, 7]) {
    const first = make(seed), here = first.here, all = every(e, first, e.QUESTIONS), base = first.digest(), end = until(first), near = all.leaves.filter(l => l.far === 1), d2 = all.leaves.filter(l => l.far === 2), some = [...near, ...d2.filter((_, i) => i % Math.ceil(d2.length / 8) === 0)];
    for (const l of some) {
      const g = first, what = `${name}, town ${seed}, ${changed(l)}`, mine = l.picks.filter(p => p.to !== p.was); let x; for (const p of mine) x = e.quickly(g.imagine({ [p.key]: p.to }, end, x ? { after: x } : {}));
      const id = e.quickly(g.adopt(x!)), chose = (w: { decisions: { key: string; chosen: string }[] }): string => w.decisions.map(d => `${d.key}=${d.chosen}`).join(), theirs = standing(e, g.seed, g.log, stageOf(g, here, e.SCENES, mine)); walked++; if (mine.some(p => g.decisions().find(d => d.key === p.key)?.by === 'self')) minds++;
      if (theirs.digest !== g.digest() || theirs.key !== g.view.key) wrong.push(`${what}: walked into, it is another one`); if (chose(g.world) !== chose(l.world) || JSON.stringify(e.factsOf(e.QUESTIONS, g.world)) !== JSON.stringify(l.facts)) wrong.push(`${what}: something else was decided in it, or came of it`); const doc = JSON.parse(JSON.stringify(g.save())) as ReturnType<typeof g.save>, out = e.quickly(e.Game.open(trapped(e), doc)); if (out.digest() !== g.digest()) wrong.push(`${what}: it does not come out as it went in`);
      // Changing it back, from in there, is what happened in the first place, apart from what they did with their hands on the way.
      const home = e.quickly(g.imagine(Object.fromEntries(mine.map(p => [p.key, p.was])), end)); again++; for (const p of mine) if (home.world.decisions.find(y => y.key === p.key)?.chosen !== p.was && all.leaves.some(y => y.far === 0 && y.picks.some(z => z.key === p.key))) wrong.push(`${what}: it cannot be changed back`);
      if (JSON.stringify(home.world.decisions.map(y => [y.key, y.chosen])) === JSON.stringify(all.base.decisions.map(y => [y.key, y.chosen])) && JSON.stringify(e.factsOf(e.QUESTIONS, home.world)) !== JSON.stringify(all.was)) wrong.push(`${what}: changed back, with every decision the same, it comes to something else`);
      e.quickly(g.visit(here)); assert.ok(g.drop(id)); assert.equal(g.digest(), base, `${what}: the one it came from has changed`);
    }
  }
  table.push(`# walked into: ${walked} histories, ${minds} of them because somebody nobody was playing did otherwise; ${again} changed back again`); assert.deepEqual(wrong, []); assert.ok(minds > 8);
});

test('whether an answer holds when the evening is a minute out is what comes of living it a minute out', () => {
  let asked = 0, broke = 0; const wrong: string[] = [];
  for (const [name, make] of [['the evening and the shift', (s: number) => odd(e, s, 'shift', { plain: true })], ['the next seat along', (s: number) => besides(e, s, 'shift')]] as const) for (const seed of [2, 7]) {
    const g = make(seed), all = every(e, g, e.QUESTIONS), before = g.digest(); for (const q of e.QUESTIONS.filter(q => !all.was[q.id])) {
      const l = answer(e.QUESTIONS, all, [q.id]).best; if (!l) continue; const to = Object.fromEntries(l.picks.filter(p => p.to !== p.was).map(p => [p.key, p.to])), mine = e.SHOCKS.map(x => e.factsOf(e.QUESTIONS, all.plain(l, x.bend))), no = mine.flatMap((f, i) => f[q.id] ? [] : [i]);
      const v = e.quickly(e.shaken(g, e.QUESTIONS, [q.id], to, e.SHOCKS.map(x => x.bend))); asked += e.SHOCKS.length; broke += no.length; if (JSON.stringify(v) !== JSON.stringify({ held: e.SHOCKS.length - no.length, of: e.SHOCKS.length, broke: no })) wrong.push(`${name}, town ${seed}, ${q.id} by ${changed(l)}: it says ${JSON.stringify(v.broke)} and it is ${JSON.stringify(no)}`);
      for (const [i, x] of e.SHOCKS.entries()) { const f = e.quickly(e.attempt(g, e.QUESTIONS, to, { bend: x.bend })); if (JSON.stringify(f.facts) !== JSON.stringify(mine[i])) wrong.push(`${name}, town ${seed}, ${q.id} with ${x.say}: other things come of it`); }
    }
    assert.equal(g.digest(), before);
  }
  table.push(`# a minute out: ${asked} evenings lived again, and in ${broke} of them the answer no longer held`); assert.deepEqual(wrong, []); assert.ok(broke > 3 && asked > broke * 2);
});

test('the study and the oracle count the same 144 histories, and agree what came of them, and a stopwatch agrees about all 288', () => {
  let facts = 0, asked = 0, bases = 0, timed = 0; const differ = new Map<string, number>();
  for (const seed of SEEDS.filter(s => s % 5)) {
    const { g, all } = hold.get(seed) ?? (x => ({ g: x, all: every(e, x, e.QUESTIONS) }))(odd(e, seed, 'shift')), own = all.leaves.find(l => l.far === 0)!, known = all.leaves.filter(studied); assert.equal(known.length, 144); assert.equal(new Set(known.map(l => picked(l).join())).size, 144); bases++;
    for (const l of known) { const theirs = timeline(inStudy(picked(l))).facts as Record<string, boolean>; for (const f of FACTS) { facts++; if (theirs[f] !== l.facts[f]) differ.set(f, (differ.get(f) ?? 0) + 1); } }
    for (const l of all.leaves) { const p = picked(l), mine = stopwatch(timeline(inStudy(p)).crossing as Parameters<typeof stopwatch>[0], p[3], p[4], p[5], l.picks.find(x => x.key === 'wren18/hollis')!.to === 'quick'); for (const [f, was] of Object.entries(mine)) { timed++; if (l.facts[f] !== was) differ.set(`${f}, by the stopwatch`, (differ.get(`${f}, by the stopwatch`) ?? 0) + 1); } }
    for (const q of FACTS) for (const lockPast of [false, true]) {
      const ref = butterfly(inStudy(picked(own)), [q], { lockPast }), mine = answer(e.QUESTIONS, all, [q], [], k => !inKeys(k) || lockPast && e.OLD_EVENING.includes(k)); asked++;
      assert.equal(mine.changes, ref.distance, `town ${seed}, wanting ${q}, after ${short(g.log)}`); assert.equal(mine.ties.length + (mine.best ? 1 : 0), ref.distance ? ref.wins.length : 0);
      if (mine.best) assert.deepEqual([mine.best, ...mine.ties].map(l => inStudy(picked(l)).join()).sort(), ref.wins.map((w: { other: { actions: string[] } }) => w.other.actions.join()).sort());
    }
  }
  table.push(`# the study: ${bases} histories to start from, ${facts} facts and ${asked} answers the same, and ${timed} more facts timed minute by minute`);
  assert.deepEqual([...differ], []);
});

test('the oracle can play: lived again from its own answers a history is the one it was', () => {
  for (const seed of [1, 4, 7, 11]) {
    const g = odd(e, seed, 'shift'), log = g.log, there = standing(e, seed, log, stageOf(g, g.here, e.SCENES)); assert.deepEqual(there, { digest: g.digest(), key: g.view.key, n: log.length + 1 });
  }
});
