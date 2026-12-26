import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, dayOf } from '../../src/core/clock.ts';
import { chance, pick, roll } from '../../src/core/dice.ts';
import { Crew, trial } from '../../src/core/works/crew.ts';
import { Works } from '../../src/core/works/index.ts';
import { TRADES, type Trade, type WorksPolicy } from '../../src/core/works/types.ts';
import { Auditor } from './audit.ts';

// Forty towns, ten years each, and somebody going through the drawers every Monday.
const WAYS: Partial<WorksPolicy>[] = [{}, { push: 'promised', ride: 'voucher' }, { push: 'easy', night: true, bays: 4 }, { owner: 'cooperative', training: 6 }, { owner: 'linus', bays: 2 }, { owner: 'astley', upkeep: 0 }, { push: 'promised', upkeep: 2, ride: 'none' }, { owner: 'outside' }];

test('every cent, minute, part and pair of hands is somewhere, every week, for forty seeds and ten years', () => {
  let weeks = 0, closed = 0, short = 0, sold = 0, handed = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const way = WAYS[seed % WAYS.length];
    let books: Auditor | null = null, taken = false;
    const r = trial(seed, {
      years: 10,
      act: (w, t, crew) => {
        books ??= new Auditor(w, 273);
        if (!taken) { taken = w.set(t, way, 10).ok; if (taken && way.owner) sold++; }
        // Now and then somebody puts money in.
        if (seed % 5 === 0 && t === START) assert.ok(w.loan(t, 1234567, 11).ok);
        void crew;
      },
      hear: (news, t, w, crew, paid) => {
        // Wages run to the day the doors shut and not an hour longer.
        const end = news.find(n => n.kind === 'closed');
        if (paid || end) books!.wages(crew.roster, dayOf(end ? end.t : t));
        for (const p of paid ?? []) books!.hand(p.pid, p.cents);
        books!.hear(news, crew.roster); books!.check(w, `seed ${seed} day ${dayOf(t)}`);
        if (!(way.owner === 'cooperative' && taken) && (paid || !w.open)) books!.names(w);
        short += news.filter(n => n.kind === 'shortpay').length;
      },
    });
    weeks += r.weeks; if (r.closed) closed++;
    handed += [...books!.handed.values()].reduce((a, b) => a + b, 0);
  }
  console.log(`  ${weeks} weeks audited. ${closed} of 40 closed inside ten years, ${sold} changed hands, ${short} short paydays. $${Math.floor(handed / 100).toLocaleString('en-US')} of wages followed to a name.`);
  assert.ok(closed > 4 && closed < 36, 'some close and some do not');
});

test('nobody can make or lose a cent by pulling every lever in the building', () => {
  // A child in the office: any setting, any day, half the crew missing, paydays whenever, money from nowhere, and the doors opened again.
  const levers: Partial<WorksPolicy>[] = [{ bays: 4 }, { bays: 0 }, { bays: 1 }, { bays: 3 }, { night: true }, { night: false }, { training: 0 }, { training: 8 }, { ride: 'voucher' }, { ride: 'promise' }, { ride: 'none' }, { push: 'easy' }, { push: 'oldest' }, { push: 'promised' }, { upkeep: 0 }, { upkeep: 2 }, { first: 1 }, { first: undefined }, { owner: 'cooperative' }, { owner: 'astley' }, { owner: 'outside', bays: 4 }, { owner: 'outside' }, { owner: 'linus' }, { owner: 'partners' }, { owner: 'nobody' }, { owner: 'cooperative', bays: 2, night: true, training: 3 }];
  let steps = 0, yes = 0, no = 0, shut = 0, opened = 0, odd = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const w = Works.create(seed), c = Crew.first(seed, w), books = new Auditor(w, 273), log = new Set<string>(); let t = START;
    for (let k = 0; k < 160; k++) {
      const on = `seed ${seed}, step ${k}`, was = w.open;
      if (chance(1, 3, seed, 'pull', k)) { const lever = pick(levers, seed, 'which', k), before = w.digest(), r = w.set(t, lever, 7); if (r.ok) { yes++; if (!was && w.open) { opened++; c.back(t, w.openings(t, [])); } } else { no++; log.add(r.why); assert.equal(w.digest(), before, `${on}: a refusal changes nothing`); } books.check(w, `${on} ${JSON.stringify(lever)}`); }
      if (chance(1, 12, seed, 'lend', k)) { assert.ok(w.loan(t, 1 + roll(20000000, seed, 'much', k), 11).ok); books.check(w, `${on} loan`); }
      const next = t + pick([0, 1, 5, 7, 7, 7, 7, 9, 31], seed, 'step', k) * DAY + (chance(1, 5, seed, 'hour', k) ? roll(1440, seed, 'minute', k) : 0);
      const roster = chance(1, 8, seed, 'gone', k) ? c.roster.filter(h => roll(2, seed, 'off', h.pid, k)) : c.roster, m = c.minutes(t, next);
      if (chance(1, 15, seed, 'odd', k)) { odd++; const trade = pick(TRADES, seed, 'odd.trade', k); (m as Record<Trade, number>)[trade] = pick([-50, 0.75, NaN, 1e7, 0], seed, 'odd.much', k); }
      w.week(next, roster, m); books.check(w, `${on} week`);
      if (chance(1, 4, seed, 'pay', k)) { const p = w.payday(next, roster), had = w.cash; books.check(w, `${on} payday`); assert.ok(p.paid.every(x => Number.isInteger(x.cents) && x.cents > 0)); assert.equal(new Set(p.paid.map(x => x.pid)).size, p.paid.length); assert.equal(w.cash, had); }
      if (w.open) c.month(next, w.openings(next, c.roster)); else if (was) { shut++; c.roster = []; }
      if (k % 20 === 0) { const o = Works.unpack(JSON.parse(JSON.stringify(w.pack())) as object); assert.equal(o.digest(), w.digest(), on); }
      const r = w.runway(next); assert.ok(Number.isInteger(r) && r >= 0 && r <= 104); w.bottleneck(); w.leftOver(next); t = Math.max(t, next); steps++;
    }
    assert.ok(log.size > 0);
  }
  console.log(`  ${steps} steps, ${yes} levers moved, ${no} refused, ${odd} impossible timesheets, shut ${shut} times, opened again ${opened}. The books balanced after every one.`);
  assert.ok(shut > 10 && opened > 5);
});
