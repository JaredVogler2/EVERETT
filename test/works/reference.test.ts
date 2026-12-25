import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, dayOf } from '../../src/core/clock.ts';
import { bits, roll } from '../../src/core/dice.ts';
import { NO, SHIFT, line, work, type Job, type Shop } from '../../src/core/works/floor.ts';
import { letting } from '../../src/core/works/outside.ts';
import { waterfall } from '../../src/core/works/settle.ts';
import { TRADES, type Hand, type Trade, type WorksClaim } from '../../src/core/works/types.ts';
import { crew, minutes, plane, quiet } from './kit.ts';
import { orders, pageOf, shareOut, through, type Floor, type Plane } from './reference.ts';

test('one month on one page: the works and the reference agree on every line', () => {
  // November of Year 0. Too little money for the owners to take any, so every line is somebody else’s.
  const first = 304, seed = 6;
  for (const [cash, bank, paint, late] of [[21000000, 0, 5200, 0], [23456789, 3456789, 9100, 6], [20000001, 1000001, 2160, 17]] as const) {
    const hands: Hand[] = crew({ airframe: 10, engine: 5, electrical: 4, inspect: 2, machine: 3, paint: 4, stores: 2 });
    hands[3].since = (first + late) * DAY;
    const drawer = [{ day: first + 3, cents: 1234567, kind: 'parts', order: 0 }, { day: first + 12, cents: 7654321, kind: 'parts', order: 0 }, { day: first + 40, cents: 999999, kind: 'parts', order: 0 }];
    const coming = [{ day: first + 9, cents: 3210987, order: 0, missed: 0, pays: 0 }, { day: first + 36, cents: 5000000, order: 0, missed: 0, pays: 0 }];
    const job = plane(9, [['paint', paint], ['inspect', 1700]], { price: 7000003, deposit: 2000000, bay: 1 });
    const w = quiet(seed, { day: first - 1, paidTo: first, settled: first, cash, bank, bills: drawer, dues: coming, jobs: [job], from: 273, billed: 0 });
    const day = { paint: 1900, inspect: 880 };
    for (let m = first + 6; m < first + 30; m += 7) w.week(m * DAY, hands, minutes(day, m === first + 6 ? 4 : 5));
    w.week((first + 30) * DAY, hands, minutes(day, 3));
    const paid = w.payday((first + 30) * DAY, hands), row = w.ledger(1)[0];
    const page = pageOf({
      first, days: 30, cash: BigInt(cash), weekly: { running: 305000n, upkeep: 65000n }, rent: BigInt(Math.floor(1150000 * (500 + Math.floor(letting(seed, 0) / 2)) / 1000)), borrowed: BigInt(bank),
      drawer: drawer.map(b => ({ what: b.kind, cents: BigInt(b.cents), due: b.day })), coming: coming.map(c => ({ cents: BigInt(c.cents), day: c.day })),
      people: hands.map(h => ({ name: h.pid, month: BigInt(h.wage), from: Math.floor(h.since / DAY) })),
      plane: { todo: [['paint', paint], ['inspect', 1700]], price: 7000003n, down: 2000000n, terms: 14 },
      hands: { paint: { fit: 4, minutes: 1900 }, inspect: { fit: 2, minutes: 880 } },
    });
    assert.equal(row.from, first * DAY); assert.equal(row.opening, cash);
    for (const [what, cents] of Object.entries(row.out)) assert.equal(BigInt(cents), page.out.get(what) ?? 0n, `out: ${what}`);
    for (const [what, cents] of Object.entries(row.in)) assert.equal(BigInt(cents), page.in.get(what) ?? 0n, `in: ${what}`);
    assert.equal(BigInt(row.closing), page.closing); assert.equal(BigInt(w.cash), page.closing);
    assert.deepEqual(paid.paid.map(p => [p.pid, BigInt(p.cents)]), [...page.wages].filter(p => p[1] > 0n));
    const done = w.orders().find(o => o.id === 9)!;
    assert.equal(dayOf(done.done!), page.ready, 'the plane is ready the same day');
  }
});

test('when there is not enough, the works and the reference pay the same people the same cents', () => {
  const kinds = ['wages', 'supplier', 'landlord', 'bank', 'deposit', 'owner'] as const, rank = { wages: 1, supplier: 2, landlord: 2, bank: 2, deposit: 3, owner: 4 } as const;
  let shortest = 0;
  for (let k = 0; k < 3000; k++) {
    const n = 1 + roll(9, 5, 'claims', k), claims: WorksClaim[] = [], lots: number[] = [];
    // Half the time everyone in a queue is owed the same, so that only the lot can settle the odd cent.
    const same = k % 2 ? 0 : 1 + roll(5000, 5, 'same', k);
    for (let i = 0; i < n; i++) { const to = kinds[roll(6, 5, 'to', k, i)]; claims.push({ to, rank: rank[to], cents: same || 1 + roll(k % 7 ? 9000 : 2147483647, 5, 'cents', k, i) }); lots.push(bits(5, 'lot', k, i)); }
    const total = claims.reduce((a, c) => a + c.cents, 0), pot = roll(1001, 5, 'pot', k) === 0 ? total : Math.floor(total * roll(1100, 5, 'part', k) / 1000);
    const { paid, left } = waterfall(pot, claims, lots), ref = shareOut(BigInt(pot), claims.map((c, i) => ({ name: String(i), to: c.to, cents: BigInt(c.cents), lot: BigInt(lots[i]) })));
    paid.forEach((cents, i) => assert.equal(BigInt(cents), ref.get(String(i)) ?? 0n, `case ${k} claim ${i}`));
    assert.equal(paid.reduce((a, b) => a + b, 0) + left, pot);
    // Nobody behind an unpaid queue has a cent.
    const worst = Math.min(...claims.filter((c, i) => paid[i] < c.cents).map(c => c.rank), 9);
    claims.forEach((c, i) => { if (c.rank > worst) assert.equal(paid[i], 0); });
    if (worst < 9) shortest++;
    // The order the claims were written down in does not matter.
    const back = waterfall(pot, [...claims].reverse(), [...lots].reverse()).paid.reverse();
    if (new Set(lots).size === n) assert.deepEqual(back, paid);
  }
  assert.ok(shortest > 1000);
});

test('four planes and one jig: every one of the 24 orders comes out to the minute, and the best is the best', () => {
  const at = ['A', 'B', 'C', 'D'], floor: Floor = { hands: { airframe: 9, engine: 5, electrical: 4, inspect: 1, machine: 3, paint: 4, stores: 2 }, minutes: { airframe: 4300, engine: 2400, electrical: 1900, inspect: 500, machine: 1400, paint: 1900, stores: 900 }, fit: { airframe: 10, engine: 5, electrical: 5, inspect: 2, machine: 4, paint: 4, stores: 4 } };
  let bestOldest = 0, bestPromised = 0, bestEasy = 0, bestFirst = 0; const cases = 40;
  for (let k = 0; k < cases; k++) {
    const size = (lo: number, hi: number, i: number, s: number) => lo + roll(hi - lo, 11, 'size', k, i, s);
    const make = (i: number): [Trade, number, 'jig'?][] => [['airframe', size(800, 9000, i, 0)], [i % 2 ? 'machine' : 'airframe', size(400, 2600, i, 1), 'jig'], ['engine', size(500, 6000, i, 2)], ['paint', size(300, 4000, i, 3)], ['inspect', size(200, 1400, i, 4)]];
    const planes: Plane[] = at.map((name, i) => ({ name, steps: make(i).map(([trade, m, jig]) => ({ trade, minutes: m, ...(jig ? { jig: true as const } : {}) })) }));
    const due = at.map((_, i) => 4 + roll(12, 11, 'due', k, i)), fine = at.map((_, i) => 1 + roll(9, 11, 'fine', k, i));
    const cost = (when: Record<string, { day: number }>): number => at.reduce((n, name, i) => n + fine[i] * Math.max(0, when[name].day - due[i]), 0);
    // The works, driven a shift at a time in a fixed order.
    const run = (sort: (jobs: Job[]) => Job[]): Record<string, { day: number; minute: number }> => {
      let jobs = at.map((_, i) => plane(i + 1, make(i), { taken: 10 + (i * 7) % 4, due: due[i] * DAY, sworn: fine[i] > 7 })); const out: Record<string, { day: number; minute: number }> = {};
      for (let day = 0; jobs.length && day < 400; day++) {
        const shop: Shop = { hands: TRADES.map(t => floor.hands[t]), supply: TRADES.map(t => floor.minutes[t]), jig: SHIFT, broken: false, used: [0, 0, 0, 0, 0, 0, 0], jigUsed: 0, last: [0, 0, 0, 0, 0, 0, 0], lastJig: 0 };
        for (const j of sort([...jobs])) { const minute = work(j, shop); if (minute >= 0) out[at[j.id - 1]] = { day, minute }; }
        assert.ok(shop.jigUsed <= SHIFT && TRADES.every(t => shop.used[NO[t]] + shop.supply[NO[t]] === floor.minutes[t]));
        jobs = jobs.filter(j => j.steps.length);
      }
      return out;
    };
    const costs: number[] = [];
    for (const order of orders(at)) {
      const mine = run(jobs => jobs.sort((a, b) => order.indexOf(at[a.id - 1]) - order.indexOf(at[b.id - 1]))), theirs = through(planes, floor, () => order);
      assert.deepEqual(mine, theirs, `case ${k}, order ${order.join('')}`); costs.push(cost(theirs));
    }
    const best = Math.min(...costs);
    const rule = (push: 'oldest' | 'promised' | 'easy', first = 0) => cost(run(jobs => jobs.sort(line(push, first))));
    for (const push of ['oldest', 'promised', 'easy'] as const) assert.ok(rule(push) >= best || push === 'easy', 'no fixed order beats the best of all of them');
    if (rule('oldest') === best) bestOldest++; if (rule('promised') === best) bestPromised++; if (rule('easy') === best) bestEasy++;
    if (Math.min(...[1, 2, 3, 4].map(f => rule('promised', f))) <= best) bestFirst++;
  }
  console.log(`  ${cases} shops of four planes, 24 orders each. Cheapest order found by: oldest first ${bestOldest}, easiest first ${bestEasy}, promised first ${bestPromised}, promised first with one plane asked for by name ${bestFirst}.`);
});

test('the same four planes through the whole works, under each rule, finish when the reference says', () => {
  const steps: Record<string, [Trade, number, 'jig'?][]> = { A: [['airframe', 9000], ['airframe', 1500, 'jig'], ['paint', 3000], ['inspect', 900]], B: [['airframe', 3000], ['machine', 1300, 'jig'], ['engine', 2500], ['inspect', 700]], C: [['stores', 1200], ['airframe', 700, 'jig'], ['engine', 5200], ['inspect', 450]], D: [['machine', 2000, 'jig'], ['electrical', 4200], ['inspect', 1100]] };
  const names = Object.keys(steps), taken: Record<string, number> = { A: 4, B: 1, C: 3, D: 2 }, due: Record<string, number> = { A: 900, B: 940, C: 910, D: 930 };
  const people = { airframe: 9, engine: 5, electrical: 4, inspect: 1, machine: 3, paint: 4, stores: 2 }, daily = { airframe: 4300, engine: 2400, electrical: 1900, inspect: 500, machine: 1400, paint: 1900, stores: 900 };
  const fit = { airframe: 10, engine: 5, electrical: 5, inspect: 2, machine: 4, paint: 4, stores: 4 }, monday = 324;
  for (const push of ['oldest', 'promised', 'easy'] as const) {
    const w = quiet(6, { day: monday - 1, paidTo: monday, settled: monday, cash: 90000000, from: 304, atMark: 90000000, policy: { bays: 4, night: false, training: 0, ride: 'none', push, upkeep: 1, owner: 'partners' }, jobs: names.map((n, i) => plane(i + 1, steps[n], { taken: taken[n], due: due[n] * DAY, sworn: n === 'C' })) });
    const ready: Record<string, number> = {}, hands = crew(people);
    for (let k = 1; k <= 5; k++) for (const n of w.week((monday + 7 * k) * DAY, hands, minutes(daily, 5))) if (n.kind === 'finished') ready[names[n.order! - 1]] = n.t;
    const order = push === 'oldest' ? () => ['B', 'D', 'C', 'A'] : push === 'promised' ? () => ['C', 'A', 'D', 'B'] : (left: Record<string, number>) => names.filter(n => left[n]).sort((a, b) => left[a] - left[b] || (a < b ? -1 : 1));
    const ref = through(names.map(n => ({ name: n, steps: steps[n].map(([trade, m, jig]) => ({ trade, minutes: m, ...(jig ? { jig: true as const } : {}) })) })), { hands: people, minutes: daily, fit }, order);
    // The reference counts working days. The works keeps weekends.
    for (const n of names) { const r = ref[n], day = monday + Math.floor(r.day / 5) * 7 + r.day % 5; assert.equal(ready[n], day * DAY + 540 + r.minute, `${push} ${n}`); }
  }
});
