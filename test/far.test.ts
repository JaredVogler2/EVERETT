// Which decision? Real histories, played by a hand that does not know what is good for it, and one question asked of
// each: what would somebody have had to decide differently for this not to be so? Every answer is checked by living it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { START, YEAR } from '../src/core/clock.ts';
import { inside, turned, type FarVerdict, type FarWish } from '../src/core/far.ts';
import { quickly, type Game } from '../src/core/game.ts';
import { id, wander } from './wander.ts';

const SIX = START + 6 * YEAR, lived = new Map<string, Game>();
/** The same history for every test here. Looking at it must leave it as it was, and each test ends by checking that. */
const history = (seed: number, t: number): Game => { const k = seed + '|' + t; let g = lived.get(k); if (!g) lived.set(k, g = wander(seed, 'nell', x => x.world.town.now >= t, { most: 4000 }).game); return g; };
const only = (...keys: string[]): FarWish => ({ fixed: d => !keys.includes(d.key) });
/** Lives it again without any of far.ts, and says whether that decision came out the other way. */
const again = (g: Game, v: FarVerdict, t: number) => { const c = v.found!.change, x = quickly(g.imagine({ [c.key]: c.to }, w => w.town.now >= t)); assert.equal(x.world.decisions.find(d => d.key === c.key)!.chosen, c.to); return inside(x.world); };

test('a shut works after twenty years, and the one thing that would have kept it open', () => {
  const t = START + 20 * YEAR, g = history(1, t), town = inside(g.lived()), before = g.digest(), log = JSON.stringify(g.log), here = town.place!('works', t)!; assert.notEqual(here.use, 'used');
  const v = quickly(turned(g, { place: 'works', t, sides: ['use'] }, { like: x => x.place!.use === 'used' })), f = v.found!; assert.equal(v.why, 'found'); assert.deepEqual(v.sides, ['use']); assert.deepEqual(v.was!.place, here);
  const other = again(g, v, t).place!('works', t)!; assert.equal(other.use, 'used'); assert.equal(f.would.place!.use, 'used'); assert.deepEqual(f.differs, ['use']); assert.ok(f.change.t < here.since, 'before it shut');
  // The way back that somebody wrote down: from the chain on the gate to that decision, each because of the next.
  assert.equal(f.chain[0].id, here.event); const last = f.chain.at(-1)!; assert.equal(last.kind, 'chose'); assert.equal(last.note, `${f.change.key} ${f.change.from}`); assert.equal(f.chain.length - 1, f.steps); f.chain.slice(1).forEach((e, i) => assert.ok(f.chain[i].why.includes(e.id)));
  assert.equal(g.digest(), before); assert.equal(JSON.stringify(g.log), log); console.log(`# ${f.change.key}: ${f.change.to} and not ${f.change.from}. Tried ${v.tried.length} of ${v.of}`);
});

test('everything is tried, and when none of it would have changed anything it says so', () => {
  const g = history(1, SIX), keys = ['nell/bell', 'gus2/bay', 'gus1/hands'], before = g.digest(), town = inside(g.lived()); let last = 0;
  const v = quickly(turned(g, { place: 'rail', t: SIX }, only(...keys), p => { assert.equal(p.checked, ++last); assert.equal(p.best, null); })), want = g.decisions().filter(d => keys.includes(d.key)).flatMap(d => d.options.filter(o => !o.off && o.id !== d.chosen).map(o => `${d.key} ${o.id}`));
  assert.equal(v.why, 'none'); assert.equal(v.found, null); assert.equal(v.of, want.length); assert.deepEqual(v.tried.map(x => `${x.change.key} ${x.change.to}`).sort(), want.sort()); assert.ok(v.tried.every(x => !x.differs.length)); assert.equal(town.place!('rail', SIX)!.use, 'used'); assert.equal(g.digest(), before);
  // Going on to the end finds the same first thing, and all the others.
  const first = quickly(turned(g, { place: 'works', t: SIX }, only(...keys))), all = quickly(turned(g, { place: 'works', t: SIX }, { ...only(...keys), every: true })); assert.equal(first.why, 'found'); assert.equal(all.why, 'found'); assert.deepEqual(all.found!.change, first.found!.change); assert.equal(all.tried.length, all.of); assert.ok(first.tried.length < all.tried.length);
  // The ones that stand behind it in the record go first, nearest first.
  const steps = all.tried.map(x => x.steps ?? Infinity); assert.deepEqual(steps, [...steps].sort((a, b) => a - b)); assert.ok(steps[0] < Infinity);
});

test('it can be stopped half way through a life, and nothing is left lying about', () => {
  const g = history(1, SIX), before = g.digest(), size = g.list().length; let n = 0, asked = 0;
  const it = turned(g, { place: 'rail', t: SIX }, { halt: () => ++asked > 12 }); let r = it.next(); while (!r.done) { assert.equal(r.value.k, 'work'); n++; r = it.next(); } assert.equal(r.value.why, 'budget'); assert.ok(n < 14 && r.value.tried.length < 3, `${n} ${r.value.tried.length}`);
  const two = quickly(turned(g, { place: 'rail', t: SIX }, { runs: 2 })); assert.equal(two.why, 'budget'); assert.equal(two.tried.length, 2); assert.ok(two.of > 2);
  // Put down in the middle, by nobody asking for more.
  const down = turned(g, { place: 'works', t: SIX }); down.next(); down.return(undefined as never); assert.equal(g.digest(), before); assert.equal(g.list().length, size);
});

test('a person, wherever their number has gone to in the other history', () => {
  const g = history(1, SIX), town = inside(g.lived()), who = town.living().filter(p => p > 63 && town.lot!(p) !== p && town.person(p)!.age > 25 && town.stood!(p, SIX)!.work).at(-1)!;
  for (const p of [id('jo'), id('ari'), who]) {
    const s = town.stood!(p, SIX)!, now = town.person(p)!; assert.equal(s.is, 'here'); assert.equal(town.whose!(town.lot!(p)), p); assert.ok(s.home!.name);
    const v = quickly(turned(g, { who: p, t: SIX }, { ...only('gus2/bay', 'ruth/gate', 'nell/bell') })); assert.deepEqual(v.sides, ['here', 'home', 'work', 'partner']); if (!v.found) { assert.equal(v.why, 'none'); continue; }
    const other = again(g, v, SIX), q = other.whose!(town.lot!(p)), then = q ? other.stood!(q, SIX) : undefined; assert.deepEqual(v.found.would.stood, then); if (q) { const x = other.person(q)!; assert.deepEqual([x.first, x.last, x.born], [now.first, now.last, now.born]); }
    const same = (k: 'home' | 'work'): boolean => k === 'home' ? then?.home?.name === s.home?.name : `${then?.work?.firm} ${then?.work?.role}` === `${s.work?.firm} ${s.work?.role}`; for (const k of ['home', 'work'] as const) assert.equal(v.found.differs.includes(k), !same(k), k);
    console.log(`# ${now.first}: ${v.found.change.key}, ${v.found.differs.join(' and ')}`);
  }
});

test('nothing is said about what has not happened yet, or about a history that has gone on since', () => {
  const g = wander(2, 'nell', x => x.world.town.now >= START + 2 * YEAR).game, t = START + YEAR;
  for (const aim of [{ place: 'works', t: START + 9 * YEAR }, { place: 'nowhere', t }, { who: 99_999, t }, { place: 'toString', t }]) { const v = quickly(turned(g, aim)); assert.equal(v.why, 'unsettled'); assert.equal(v.was, null); assert.equal(v.of, 0); }
  const it = turned(g, { place: 'rail', t }); let r = it.next(), acted = false; while (!r.done) { if (!acted && r.value.say) { acted = true; const a = g.view.acts.find(x => !x.off && !x.meta)!; g.act(a.id); } r = it.next(); } assert.equal(r.value.why, 'stale'); assert.equal(r.value.tried.length, 1);
});
