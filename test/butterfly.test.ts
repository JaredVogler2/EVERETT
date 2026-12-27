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
import type { Decision } from '../src/core/scene.ts';
import { OUTCOMES } from '../src/content/goals.ts';
import { MOMENTS } from '../src/content/moments.ts';
import { EVERY, inStudy, KEYS, straight } from './histories.ts';
import { wander } from './wander.ts';

const GAMES = EVERY.map((c, i) => straight(c, i + 1)), MAIN = ['freight', 'show', 'apprentice', 'child'];
/** The study has six commitments in it. The game has a seventh, which is how hard Hollis looks. */
const HOLLIS = 'wren18/hollis', asStudied = (lockPast: boolean) => ({ fixed: (d: Decision) => d.key === HOLLIS || (lockPast && OLD_EVENING.includes(d.key)) });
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
      const v = quickly(smallest(g, QUESTIONS, { want, ...asStudied(lockPast) })), ref = butterfly(inStudy(EVERY[i]), want.map(study), { lockPast });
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

test('and with Hollis in it, checked against every history there is', () => {
  // All 288, counted out one by one, with no search in it anywhere.
  const keys = [...KEYS, HOLLIS], all = EVERY.flatMap(c => ['close', 'quick'].map(h => [...c, h])), from = GAMES[0];
  const facts = all.map(c => factsOf(OUTCOMES, quickly(from.imagine(Object.fromEntries(keys.map((k, i) => [k, c[i]])), w => OUTCOMES.every(q => q.settled(w)))).world)), far = (a: string[], b: string[]) => a.filter((x, i) => x !== b[i]).length;
  let blame = 0, spared = 0;
  for (let i = 0; i < GAMES.length; i += 5) for (const id of ['freight', 'show', 'child']) {
    const g = GAMES[i], me = [...EVERY[i], 'close'], v = quickly(smallest(g, OUTCOMES, { want: [id] })), hits = all.map((c, k) => ({ c, k, d: far(me, c) })).filter(x => facts[x.k][id]), near = Math.min(...hits.map(x => x.d));
    assert.equal(v.exact, true); assert.equal(v.changes, near, `${me.join(' ')} wants ${id}`); if (!near) continue; const best = hits.filter(x => x.d === near); assert.equal(1 + v.ties.length, best.length);
    const mine = [v.finding!, ...v.ties].map(f => keys.map(k => f.imagined.world.decisions.find(d => d.key === k)!.chosen).join()).sort(); assert.deepEqual(mine, best.map(x => x.c.join()).sort());
    // It is only his fault when looking less hard would have been enough by itself.
    const rushed = facts[all.findIndex(c => far(me, c) === 1 && c[6] === 'quick')]; if (rushed[id]) { blame++; assert.equal(rushed.sound, false); } else spared++;
  }
  assert.ok(blame > 0 && spared > blame, `${blame} afternoons were down to Hollis and ${spared} were not`);
});

test('a thing worth keeping can rule an answer out', () => {
  const g = straight(['wait', 'give', 'leave', 'workshop', 'workshop', 'stay']);
  assert.equal(quickly(smallest(g, QUESTIONS, { want: ['story'] })).changes, 1);
  const none = quickly(smallest(g, QUESTIONS, { want: ['story'], keep: ['robotics'] })); assert.equal(none.why, 'none'); assert.equal(none.exact, true);
  assert.equal(quickly(smallest(g, QUESTIONS, { want: ['apprentice'] })).why, 'already');
  assert.throws(() => quickly(smallest(g, QUESTIONS, { want: ['a nice day'] })), RangeError);
});

// The last progress event is a genuine suspension point. A new action can
// land there even though no more candidates remain for the solver to test.
test('changing a history after the final replay invalidates even a winning result', () => {
  const g = straight(EVERY[0]), want = ['story'];
  assert.equal(question('story')!.met(g.world), false);
  let last = false;
  const it = smallest(g, QUESTIONS, { want }, p => { last = p.checked === p.of && !!p.best; });
  while (!last) assert.equal(it.next().done, false, 'the first layer should include a way to wait for Kit');
  const before = g.log.length;
  g.act('shelf');
  assert.ok(g.log.length > before);
  const v = quickly(it);
  assert.equal(v.why, 'stale');
  assert.equal(v.exact, false);
  assert.equal(v.finding, null);
  assert.deepEqual(v.ties, []);
  assert.deepEqual(v.needed, []);
  assert.equal(v.checked, v.layers.reduce((n, k) => n + k, 0));
});

test('looking at a different history leaves an unchanged search usable', () => {
  const g = straight(EVERY[0]), id = g.here;
  const it = smallest(g, QUESTIONS, { want: ['story'] });
  assert.equal(it.next().done, false);
  quickly(g.fork(g.log.length, 'Another evening'));
  assert.notEqual(g.here, id);
  const v = quickly(it);
  assert.equal(v.why, 'found');
  assert.equal(v.exact, true);
  assert.equal(v.finding!.imagined.from, id);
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
  for (const g of GAMES) for (const q of OUTCOMES) {
    const t = q.thread(g.world); assert.ok(t.length >= 1 && t.length <= 14, `${q.id} has ${t.length}`); assert.equal(new Set(t.map(l => l.say)).size, t.length);
    for (const l of t) { assert.ok(MOMENTS[l.at], l.at); assert.ok(Number.isFinite(l.t)); assert.doesNotMatch(l.say, /undefined|NaN|null|\[object|  /); assert.ok(l.say.split(/\s+/).length < 48, l.say); if (l.key) assert.ok(g.world.decisions.some(d => d.key === l.key), l.key); }
    assert.ok(t.some(l => l.key), q.id + ' leads to nobody');
  }
});

test('trying an idea counts for what it does, not for what it was meant to do', () => {
  const g = straight(['wait', 'give', 'leave', 'workshop', 'workshop', 'stay']);
  const f = quickly(attempt(g, QUESTIONS, { 'nell/bell': 'sail' })); assert.deepEqual(f.changes.map(c => [c.key, c.from, c.to]), [['nell/bell', 'wait', 'sail']]);
  assert.deepEqual(f.facts, timeline(['sail', 'give', 'leave', 'workshop', 'coach', 'stay']).facts);
  const r = quickly(shaken(g, QUESTIONS, ['child'], { 'wren18/until': 'home' }, SHOCKS.map(s => s.bend))); assert.equal(r.of, SHOCKS.length); assert.equal(r.held + r.broke.length, r.of);
});

test('whatever was decided after it was settled is never tried, and makes no difference to what is found', () => {
  let more = 0;
  for (const i of [9, 58, 101]) {
    const g = straight(EVERY[i], i + 1), wants = QUESTIONS.filter(q => !q.met(g.world)).slice(0, 3).map(q => q.id), short = wants.map(id => quickly(smallest(g, OUTCOMES, { want: [id] }))), had = g.world.decisions.length;
    // The same game, lived on through a day or two of somebody else's, with everything they settled in it.
    wander(i, 'under', x => x.world.decisions.length >= had + 2, { game: g }); more += g.world.decisions.length - had;
    for (const [k, id] of wants.entries()) { const v = quickly(smallest(g, OUTCOMES, { want: [id] })); assert.deepEqual([v.why, v.changes, v.layers, v.checked, v.ties.length, v.finding?.changes], [short[k].why, short[k].changes, short[k].layers, short[k].checked, short[k].ties.length, short[k].finding?.changes], id); }
  }
  assert.ok(more >= 6);
});
