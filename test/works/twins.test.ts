import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, dayOf, nextMonth } from '../../src/core/clock.ts';
import { Crew, trial } from '../../src/core/works/crew.ts';
import { Works } from '../../src/core/works/index.ts';
import { callers, air, activity, bank, buyer, jigLuck, letting, rival, storm } from '../../src/core/works/outside.ts';
import { TRADES, type Hand, type Trade, type WorksNews, type WorksPolicy } from '../../src/core/works/types.ts';
import { seen } from './kit.ts';

type Log = { t: number; roster: Hand[]; minutes: Record<Trade, number>; pay: boolean; act: Partial<WorksPolicy> | null };
const ACTS: Partial<WorksPolicy>[] = [{ push: 'promised' }, { ride: 'voucher' }, { training: 4 }, { upkeep: 2 }, { push: 'easy' }, { bays: 4 }, { night: true }, { owner: 'cooperative' }, { push: 'oldest', night: false }, { bays: 2 }, { owner: 'outside' }];
/** One history written down as the calls that made it, so it can be played again another way. */
function history(seed: number, years: number): Log[] {
  const w = Works.create(seed), c = Crew.first(seed, w), log: Log[] = [];
  let t = START, pay = nextMonth(START), k = 0;
  while (t < START + years * 365 * DAY && w.open) {
    const monday = (dayOf(t) + 7 - (dayOf(t) + 5) % 7) * DAY, next = Math.min(monday, pay), act = ++k % 9 ? null : ACTS[Math.floor(k / 9 + seed) % ACTS.length];
    const m = c.minutes(t, next), roster = c.roster.map(h => ({ ...h }));
    if (act) w.set(t, act, 7);
    w.week(next, roster, m);
    if (next === pay) { w.payday(pay, roster); if (w.open) c.month(pay, w.openings(pay, c.roster)); pay = nextMonth(pay); }
    log.push({ t: next, roster, minutes: m, pay: next < monday || dayOf(next) === dayOf(nextMonth(next - 1)), act }); t = next;
  }
  return log;
}
const play = (w: Works, log: readonly Log[], from: number, how: (w: Works, a: number, l: Log) => WorksNews[] = (w, _a, l) => w.week(l.t, l.roster, l.minutes)): WorksNews[] => {
  const news: WorksNews[] = []; let t = from;
  for (const l of log) { if (l.act) w.set(t, l.act, 7); news.push(...how(w, t, l)); if (l.pay) news.push(...w.payday(l.t, l.roster).news); t = l.t; }
  return news;
};
/** The same week, one evening at a time. */
const daily = (w: Works, a: number, l: Log): WorksNews[] => {
  const days: number[] = [], out: WorksNews[] = []; for (let d = dayOf(a); d < dayOf(l.t); d++) if ((d + 5) % 7 < 5) days.push(d);
  days.forEach((d, i) => out.push(...w.week(d * DAY + 1080, l.roster, Object.fromEntries(TRADES.map(k => [k, Math.floor(l.minutes[k] / days.length) + (i < l.minutes[k] % days.length ? 1 : 0)])) as Record<Trade, number>)));
  out.push(...w.week(l.t, l.roster, days.length ? { airframe: 0, engine: 0, electrical: 0, inspect: 0, machine: 0, paint: 0, stores: 0 } : l.minutes));
  return out;
};

test('a week in one go and a week an evening at a time come to the same thing', () => {
  let weeks = 0;
  for (const seed of [1, 2, 3, 5, 8, 13, 21, 34]) {
    const log = history(seed, 4), a = Works.create(seed), b = Works.create(seed);
    const x = play(a, log, START), y = play(b, log, START, daily); weeks += log.length;
    assert.equal(b.digest(), a.digest(), `seed ${seed}`); assert.deepEqual(y, x);
  }
  assert.ok(weeks > 1000);
});

test('a copy goes its own way and leaves the first alone', () => {
  for (const seed of [2, 4, 9, 17]) {
    const log = history(seed, 3), a = Works.create(seed); let t = START;
    log.forEach((l, i) => {
      if (l.act) a.set(t, l.act, 7);
      if (i % 11 === 3) {
        const copy = a.clone(), saved = Works.unpack(JSON.parse(JSON.stringify(a.pack())) as object), was = a.digest(), rest = log.slice(i, i + 14).map((x, n) => (n ? x : { ...x, act: null }));
        assert.equal(copy.digest(), was); assert.equal(saved.digest(), was); assert.equal(seen(copy, t), seen(a, t)); assert.equal(seen(saved, t), seen(a, t));
        // The copy is run hard, by somebody with other ideas. The first does not notice.
        const other = a.clone(); other.set(t, { push: 'easy', upkeep: 0, training: 0, ride: 'none' }, 3); other.loan(t, 777, 3); play(other, rest, t);
        assert.equal(a.digest(), was, 'the first has not moved');
        // Two copies given the same quarter end in the same place, and so does the one that went through a file.
        play(copy, rest, t); play(saved, rest, t); assert.equal(saved.digest(), copy.digest()); if (rest.length > 5) assert.notEqual(other.digest(), copy.digest());
        const first = a.clone(); play(first, rest, t); assert.equal(first.digest(), copy.digest());
      }
      a.week(l.t, l.roster, l.minutes); if (l.pay) a.payday(l.t, l.roster); t = l.t;
    });
    assert.equal(a.digest(), (() => { const b = Works.create(seed); play(b, log, START); return b.digest(); })(), 'all that copying changed nothing');
  }
});

test('looking changes nothing, and neither does the order the names are written in', () => {
  for (const seed of [3, 6, 12]) {
    const log = history(seed, 3), a = Works.create(seed), b = Works.create(seed), c = Works.create(seed);
    play(a, log, START);
    play(b, log, START, (w, t, l) => { seen(w, t); w.openings(t, l.roster); w.openings(t, []); w.digest(); const n = w.week(l.t, l.roster, l.minutes); seen(w, l.t); return n; });
    assert.equal(b.digest(), a.digest());
    const news = play(c, log.map(l => ({ ...l, roster: [...l.roster].reverse() })), START), first = play(Works.create(seed), log, START);
    assert.deepEqual(news, first); assert.equal(seen(c, log.at(-1)!.t), seen(a, log.at(-1)!.t));
  }
});

test('whatever is decided inside the gate, the same people come to it with the same trouble', () => {
  const ways: Partial<WorksPolicy>[] = [{}, { push: 'easy', upkeep: 0 }, { push: 'promised', training: 6 }, { owner: 'cooperative' }, { bays: 2, ride: 'none' }, { owner: 'astley' }];
  let both = 0, moved = 0;
  for (const seed of [1, 7, 11]) {
    const met = new Map<number, string>();
    for (const start of ways) trial(seed, { years: 6, start, hear: (_, _t, w) => { for (const o of w.orders()) { const about = [o.customer, o.craft, o.kind, o.whole, o.price, o.deposit, o.taken, o.part].join('|'), was = met.get(o.id); if (was === undefined) met.set(o.id, about); else { both++; assert.equal(about, was, `order ${o.id}`); } } } });
    moved += met.size;
  }
  assert.ok(both > 10000 && moved > 300);
  // The conditions take a seed and a date. There is nowhere to put a decision.
  for (const f of [activity, bank, buyer, jigLuck, letting, rival, storm]) assert.ok(f.length <= 3);
  const again = (seed: number, day: number) => JSON.stringify(callers(seed, day, air(seed, day, null)));
  for (let d = 300; d < 700; d += 7) assert.equal(again(5, d), again(5, d));
});
