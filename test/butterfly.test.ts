// The exact search, checked against real replays and against the study's own
// separate engine, for every one of the 144 histories.
import test from 'node:test';
import assert from 'node:assert/strict';
import { quickly } from '../src/core/game.ts';
import { attempt, factsOf, smallest } from '../src/core/butterfly.ts';
import { OLD_EVENING, question, QUESTIONS, SHOCKS } from '../src/content/goals.ts';
import { shaken } from '../src/core/butterfly.ts';
import { butterfly, timeline } from '../study/butterfly.mjs';
import type { World } from '../src/core/world.ts';
import { EVERY, inStudy, KEYS, straight } from './histories.ts';

const GAMES = EVERY.map((c, i) => straight(c, i + 1)), MAIN = ['freight', 'show', 'apprentice', 'child'];
const study = (id: string) => id;
/** Everything but which scene is on now. */
const core = (w: World) => { const { seen, next, ...story } = w.story; void seen; void next; return JSON.parse(JSON.stringify({ t: w.t, story, decisions: w.decisions })) as unknown; };
const chosen = (w: { decisions: { key: string; chosen: string }[] }) => KEYS.map(k => w.decisions.find(d => d.key === k)!.chosen);

test('all 144 histories, lived through the real scenes, end as the study says they do', () => {
  assert.equal(EVERY.length, 144);
  for (const [i, g] of GAMES.entries()) { assert.deepEqual(chosen(g.world), EVERY[i]); assert.deepEqual(factsOf(QUESTIONS, g.world), timeline(inStudy(EVERY[i])).facts, EVERY[i].join(' ')); }
});

test('the smallest change is the smallest change, from anywhere', () => {
  let ties = 0, impossible = 0, deep = 0;
  for (const [i, g] of GAMES.entries()) {
    const want = MAIN.filter((_, j) => i % 16 & (1 << j)), extra = QUESTIONS[4 + i % 10].id; if (i % 3 === 0) want.push(extra);
    const before = g.digest(), log = JSON.stringify(g.log);
    for (const lockPast of [false, true]) {
      const v = quickly(smallest(g, QUESTIONS, { want, ...(lockPast ? { fixed: d => OLD_EVENING.includes(d.key) } : {}) })), ref = butterfly(inStudy(EVERY[i]), want.map(study), { lockPast });
      assert.equal(v.exact, true); assert.equal(v.changes, ref.distance, `${EVERY[i].join(' ')} wants ${want.join('+')}${lockPast ? ' with the evening kept' : ''}`);
      if (!ref.distance) { if (ref.distance === null) { impossible++; assert.equal(v.finding, null); } continue; }
      const mine = [v.finding!, ...v.ties].map(f => inStudy(chosen(f.imagined.world)).join()), theirs = ref.wins.map((w: { other: { actions: string[] } }) => w.other.actions.join());
      assert.deepEqual([...mine].sort(), [...theirs].sort()); assert.equal(mine[0], theirs[0], 'the same one first'); if (theirs.length > 1) ties++; if (v.changes! > 2) deep++;
      assert.deepEqual([...v.finding!.lost].sort(), [...ref.wins[0].losses].sort()); assert.deepEqual([...v.finding!.gained].sort(), [...ref.wins[0].gains].sort());
      assert.ok(v.needed.every(Boolean), 'every change in it is needed'); if (lockPast) assert.ok(v.finding!.changes.every(c => !OLD_EVENING.includes(c.key)));
    }
    assert.equal(g.digest(), before); assert.equal(JSON.stringify(g.log), log);
  }
  assert.ok(ties > 10 && impossible > 10 && deep > 3, `${ties} ties, ${impossible} impossible, ${deep} of three or more`);
});

test('a thing worth keeping can rule an answer out', () => {
  const g = straight(['wait', 'give', 'leave', 'workshop', 'workshop', 'stay']);
  assert.equal(quickly(smallest(g, QUESTIONS, { want: ['story'] })).changes, 1);
  const none = quickly(smallest(g, QUESTIONS, { want: ['story'], keep: ['robotics'] })); assert.equal(none.why, 'none'); assert.equal(none.exact, true);
  assert.equal(quickly(smallest(g, QUESTIONS, { want: ['apprentice'] })).why, 'already');
  assert.throws(() => quickly(smallest(g, QUESTIONS, { want: ['a nice day'] })), RangeError);
});

test('running out of patience is admitted', () => {
  const g = straight(['wait', 'give', 'leave', 'workshop', 'workshop', 'stay']);
  const v = quickly(smallest(g, QUESTIONS, { want: MAIN, runs: 12 })); assert.equal(v.why, 'budget'); assert.equal(v.exact, false); assert.equal(v.changes, null); assert.ok(v.checked <= 12);
  // Stopping half way through leaves no mark.
  const before = g.digest(), it = smallest(g, QUESTIONS, { want: MAIN }); for (let i = 0; i < 40; i++) it.next(); it.return(undefined as never); assert.equal(g.digest(), before); assert.equal(g.list().length, 1);
});

test('a found history can be walked into, and then it is simply what happened', () => {
  for (const i of [0, 31, 64, 90, 143]) {
    const g = straight(EVERY[i], 5), first = g.digest(), here = g.here;
    const want = QUESTIONS.find(q => !q.met(g.world) && quickly(smallest(g, QUESTIONS, { want: [q.id] })).finding)!.id, f = quickly(smallest(g, QUESTIONS, { want: [want] })).finding!;
    const b = quickly(g.adopt(f.imagined, 'The other one')); assert.equal(g.here, b); assert.notEqual(b, here); assert.deepEqual(core(g.world), core(f.imagined.world), 'lived again from its record it is the same history');
    assert.ok(question(want)!.met(g.world)); assert.equal(g.digest(here), first);
    // It replays from its own record, keeps through a save, and can be gone on with.
    const again = quickly((g.constructor as typeof import('../src/core/game.ts').Game).open((g as unknown as { rig: never }).rig, JSON.parse(JSON.stringify(g.save())))); assert.equal(again.digest(b), g.digest(b)); assert.equal(again.digest(here), first);
    assert.equal(g.view.scene, 'under'); assert.ok(g.view.acts.length);
  }
});

test('the thread back is made of what happened and how things work', () => {
  for (const g of GAMES) for (const q of QUESTIONS) {
    const t = q.thread(g.world); assert.ok(t.length >= 1 && t.length <= 14, `${q.id} has ${t.length}`); assert.equal(new Set(t.map(l => l.say)).size, t.length);
    for (const l of t) { assert.doesNotMatch(l.say, /undefined|NaN|null|\[object|  /); assert.ok(l.say.split(/\s+/).length < 48, l.say); if (l.key) assert.ok(g.world.decisions.some(d => d.key === l.key), l.key); }
    assert.ok(t.some(l => l.key), q.id + ' leads to nobody');
  }
});

test('trying an idea counts for what it does, not for what it was meant to do', () => {
  const g = straight(['wait', 'give', 'leave', 'workshop', 'workshop', 'stay']);
  const f = quickly(attempt(g, QUESTIONS, { 'nell/bell': 'sail' })); assert.deepEqual(f.changes.map(c => [c.key, c.from, c.to]), [['nell/bell', 'wait', 'sail']]);
  assert.deepEqual(f.facts, timeline(['sail', 'give', 'leave', 'workshop', 'coach', 'stay']).facts);
  const r = quickly(shaken(g, QUESTIONS, ['child'], { 'wren18/until': 'home' }, SHOCKS.map(s => s.bend))); assert.equal(r.of, SHOCKS.length); assert.equal(r.held + r.broke.length, r.of);
});
