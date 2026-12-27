// Two histories of one town that were the same up to one answer on one evening. What is in only one of them has a way
// back to that answer: by its causes for as long as they are in only that one too, and by putting the two side by side
// after that. The first is a record and the second is not, and they are never mixed up.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { came } from '../../src/content/came.ts';
import { parting, type Parting } from '../../src/core/apart.ts';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import { evening, EVENING, type EveningChoices } from '../../src/core/evening.ts';
import { quickly } from '../../src/core/game.ts';
import { Town } from '../../src/core/town/index.ts';
import type { ApartStep, TownCommand, TownEvent } from '../../src/core/town/types.ts';
import { rig, wander } from '../wander.ts';

type Side = 'here' | 'there';
const ONE: EveningChoices = { pilot: 'wait', runner: 'give', driver: 'leave' }, lived = new Map<string, Town>();
const after = (seed: number, c: EveningChoices, years: number): Town => { const k = `${seed} ${c.pilot} ${c.runner} ${c.driver} ${years}`; let t = lived.get(k); if (!t) { t = rig().town(seed) as Town; for (const g of came(c, evening(c), EVENING)) { t.advance(g.t); for (const o of g.tell) assert.ok(t.tell(o).ok); } t.advance(START + years * YEAR); lived.set(k, t); } return t; };
/** Everything that is in only one of them. */
const only = (two: Parting, t: Town, side: Side): TownEvent[] => t.events({ limit: 1e9 }).filter(e => e.id > two.same && two.only(e.id, side));
const PAIRS: [seed: number, other: Partial<EveningChoices>][] = [[3, { runner: 'keep' }], [8, { pilot: 'sail' }], [4, { driver: 'hold' }]];

test('a changed witness ends the common record even when every word and minute is the same', () => {
  const a = Town.create(7, { residents: 240 }), b = a.clone();
  const give = (t: Town, witness: number) => {
    const r = t.tell({ k: 'fact', subject: 1, what: 'found a spare key', value: 1, seenBy: [witness] });
    assert.ok(r.ok); return r.event;
  };
  const same = give(a, 2); assert.equal(give(b, 2), same);
  const left = give(a, 2), right = give(b, 3);
  assert.deepEqual(a.event(left)!.who, [1, 2]);
  assert.deepEqual(b.event(right)!.who, [1, 3]);
  const later = give(a, 4); assert.equal(give(b, 4), later);
  for (const diff of [parting(a, b), parting(b, a)]) {
    assert.equal(diff.same, same);
    assert.ok(diff.only(left, 'here')); assert.ok(diff.only(right, 'there'));
    assert.ok(!diff.only(later, 'here')); assert.ok(!diff.only(later, 'there'));
    assert.deepEqual([diff.shares().here, diff.shares().there], [1, 1]);
  }
});

test('a different count or promised date is news even when the words agree', () => {
  const fresh = Town.create(7, { residents: 240 });
  const orders: ((n: number) => TownCommand)[] = [
    n => ({ k: 'evidence', by: 1, crossing: 'counted', n }),
    n => ({ k: 'goes', who: 1, on: fresh.now + n * DAY, note: 'visiting relatives' }),
    n => ({ k: 'comes', as: 'family', to: 1, on: fresh.now + n * DAY, note: 'coming to visit' }),
  ];
  for (const order of orders) {
    const a = fresh.clone(), b = fresh.clone(), left = a.tell(order(9)), right = b.tell(order(12));
    assert.ok(left.ok && right.ok);
    const l = a.event(left.event)!, r = b.event(right.event)!;
    assert.equal(l.note, r.note); assert.notEqual(l.n, r.n);
    const diff = parting(a, b);
    assert.ok(diff.only(l.id, 'here'), l.note); assert.ok(diff.only(r.id, 'there'), r.note);
  }
});

test('the same report can have different numbers in the two registers', () => {
  const a = Town.create(7, { residents: 240 }), b = a.clone();
  const fact = (t: Town, what: string) => {
    const r = t.tell({ k: 'fact', subject: 1, what, seenBy: [1], value: 1 });
    assert.ok(r.ok); return r.id!;
  };
  const receipt = (t: Town) => {
    const r = t.tell({ k: 'tell', from: 1, to: 3, fact: fact(t, 'the door is open') });
    assert.ok(r.ok); return t.event(r.event)!;
  };
  fact(a, 'an unrelated matter');
  const l = receipt(a), r = receipt(b), diff = parting(a, b);
  assert.notEqual(l.n, r.n);
  assert.ok(!diff.only(l.id, 'here')); assert.ok(!diff.only(r.id, 'there'));
});

test('different first hires for the same work are a comparison, never a recorded cause', () => {
  const fresh = Town.create(7, { residents: 240 });
  const job = { k: 'hire', firm: 'grocer', role: 'sorter', spot: 'grocer', wage: 210_000, start: 540, end: 1020 } as const;
  for (const [other, lag, match] of [
    [{}, 1, true], [{ role: 'stockist' }, 1, false], [{ wage: 220_000 }, 1, false],
    [{ spot: 'repair' }, 1, false], [{}, 2, false],
  ] as const) {
    const a = fresh.clone(), b = fresh.clone();
    assert.ok(a.tell({ k: 'chose', who: 3, key: 'test/job', option: 'yes' }).ok);
    a.advance(START + 1); b.advance(START + lag);
    const l = a.tell({ ...job, who: 3 }), r = b.tell({ ...job, ...other, who: 8 });
    assert.ok(l.ok && r.ok);
    const path = parting(a, b).of(r.event!, 'there')!;
    assert.deepEqual(path.steps[0].event.why, []);
    assert.equal(path.steps[1]?.about.by === 'instead', match);
    if (match) {
      assert.equal(path.steps[1].event.id, l.event);
      assert.equal(path.ends, 'decision');
      assert.equal(path.parted, path.steps[0]);
    }
  }
});

test('a town beside itself has nothing to say', () => {
  const t = after(3, ONE, 2), two = parting(t, t.clone()), s = two.shares(); assert.equal(two.same, t.stats().events); assert.equal(two.t, t.now); assert.deepEqual([s.here, s.there, s.record, s.chained, s.compared, s.neither], [0, 0, 0, 0, 0, 0]); assert.deepEqual(s.years, []);
  assert.equal(two.of(two.same), undefined, 'it is in both'); assert.equal(two.of(0), undefined); assert.equal(two.of(1e9), undefined); assert.equal(two.of(-4, 'there'), undefined);
});

test('every step back is either a cause somebody wrote down or a comparison, it says which, and all of it is in only one of the two', () => {
  for (const [seed, other] of PAIRS) {
    const here = after(seed, ONE, 6), there = after(seed, { ...ONE, ...other }, 6), was = [here.digest(), there.digest()], two = parting(here, there), S = { here, there }; let some = 0, record = 0, compared = 0, longest = 0;
    for (const side of ['here', 'there'] as const) for (const e of only(two, S[side], side)) {
      const p = two.of(e.id, side)!, cut = p.steps.findIndex((q, i) => i > 0 && q.about.by !== 'record'); some++; assert.ok(p.steps.length > 0 && p.steps.length <= 60); assert.deepEqual(p.steps[0].event, e); assert.equal(p.steps[0].side, side); longest = Math.max(longest, p.steps.length);
      p.steps.forEach((q: ApartStep, i) => {
        assert.deepEqual(q.event, S[q.side].event(q.event.id)); assert.ok(two.only(q.event.id, q.side), 'in one of them'); if (!i) return; const b = p.steps[i - 1];
        if (q.about.by === 'record') { assert.equal(q.side, b.side); assert.ok(b.event.why.includes(q.event.id), 'a cause, as it was written down'); } else { assert.ok(q.event.t < b.event.t || q.event.t === b.event.t && q.about.by !== 'known', 'never after it'); if (q.about.by === 'instead') { assert.equal(q.event.t, b.event.t); assert.notEqual(q.side, b.side); } }
      });
      assert.equal(p.compared, p.steps.filter((q, i) => i && q.about.by !== 'record').length); if (p.ends === 'decision') { const z = p.steps.at(-1)!.event; assert.equal(z.kind, 'chose'); }
      // Where the record of its own town runs out: the step before the first comparison, or the last there is.
      assert.equal(p.steps.indexOf(p.parted), (cut < 0 ? p.steps.length : cut) - 1); for (const b of p.both) { assert.ok(!two.only(b.id, p.parted.side)); assert.ok(p.parted.event.why.includes(b.id)); }
      if (p.ends === 'decision') { if (p.compared) compared++; else record++; }
    }
    const s = two.shares(); assert.equal(s.here + s.there, some); assert.equal(s.record + s.chained + s.compared + s.neither, some); assert.equal(s.record, record, 'written down the whole way'); assert.equal(Object.values(s.kinds).reduce((a, b) => a + b, 0), s.neither); assert.equal(s.years.reduce((a, b) => a + b, 0), some); assert.ok(compared + record >= s.record + s.compared);
    assert.ok(s.neither * 6 < some, `seed ${seed}: ${s.neither} of ${some} with no way back`); assert.ok(record > 0 && compared > 0 && longest > 3); assert.deepEqual([here.digest(), there.digest()], was, 'looking changes nothing');
    console.log(`# seed ${seed}, ${Object.entries(other).join()}: ${some} in one only; ${s.record} by the record, ${s.chained} by the record through something both had, ${s.compared} only by comparing, ${s.neither} not at all`);
  }
});

test('the other way round it says the same, and so does a town that has been put away and taken out again', () => {
  const [seed, other] = PAIRS[0], a = after(seed, ONE, 5), b = after(seed, { ...ONE, ...other }, 5), x = parting(a, b).shares(), y = parting(b, a).shares(), z = parting(Town.unpack(a.pack()), Town.unpack(b.pack())).shares(); assert.deepEqual(z, x); assert.deepEqual([y.here, y.there, y.record, y.chained, y.compared, y.neither, y.kinds], [x.there, x.here, x.record, x.chained, x.compared, x.neither, x.kinds]);
  const early = parting(a, b).shares(START + YEAR); assert.ok(early.here + early.there < x.here + x.there); assert.equal(early.years.length, 1);
});

test('two histories out of a game, under whatever box a scene keeps the town in', () => {
  const g = wander(5, 'nell', x => x.world.town.now >= START + YEAR, { most: 2000 }).game, d = g.decisions().find(q => q.key === 'ruth/gate')!, to = d.options.find(o => !o.off && o.id !== d.chosen)!.id, t = START + 2 * YEAR;
  const here = g.lived().town, there = quickly(g.imagine({ 'ruth/gate': to }, w => w.town.now >= t)).world.town, two = parting(here, there); assert.ok(two.same > 0); assert.ok(two.t >= d.t - 60 && two.t < d.t + 24 * 60, 'they part on that evening');
  const first = there.events({ limit: 1e9 }).find(e => two.only(e.id, 'there') && e.kind === 'chose')!; assert.equal(first.note, `ruth/gate ${to}`); const p = two.of(first.id, 'there')!; assert.equal(p.steps.length, 1); assert.equal(p.ends, 'decision'); assert.equal(p.compared, 0);
});

test('ten years side by side in less time than it takes to blink', () => {
  const a = after(8, ONE, 10), b = after(8, { ...ONE, pilot: 'sail' }, 10); parting(a, b); const c = process.cpuUsage(); for (let i = 0; i < 5; i++) parting(a, b); const u = process.cpuUsage(c), ms = (u.user + u.system) / 5000; console.log(`# ${ms.toFixed(0)} ms`); assert.ok(ms < 250);
});
