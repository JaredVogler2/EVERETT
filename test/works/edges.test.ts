import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, clockText, dateText, dayOf, nextMonth } from '../../src/core/clock.ts';
import { Crew, trial } from '../../src/core/works/crew.ts';
import { Works, dollars } from '../../src/core/works/index.ts';
import { MAIL_PLANE } from '../../src/core/works/start.ts';
import type { WorksNews } from '../../src/core/works/types.ts';
import { Auditor } from './audit.ts';
import { crew, minutes, plane, quiet } from './kit.ts';

const FULL = { airframe: 9, engine: 6, electrical: 4, inspect: 2, machine: 3, paint: 2, stores: 2 }, DAILY = { airframe: 4500, engine: 3000, electrical: 2000, inspect: 1000, machine: 1500, paint: 1000, stores: 1000 };
const monday = (k: number): number => (324 + 7 * k) * DAY;

test('the first evening: three bays working, Bay Four dark, one inspector, a part missing, eleven weeks', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const w = Works.create(seed), orders = w.orders(), hands = w.openings(START, []), mail = orders.find(o => o.id === MAIL_PLANE)!;
    assert.deepEqual(w.policy, { bays: 3, night: false, training: 2, ride: 'promise', push: 'oldest', upkeep: 1, owner: 'partners' });
    assert.deepEqual(orders.filter(o => o.place === 'bay').map(o => o.bay).sort(), [1, 2, 3]); assert.ok(orders.every(o => o.bay !== 4));
    assert.equal(mail.craft, 'mail plane'); assert.equal(mail.promisedTo, 'the outer islands'); assert.equal(dateText(mail.due), 'Friday, October 21'); assert.equal(clockText(mail.due), '5:00 pm');
    assert.ok(mail.partsDue > START && mail.partsDue < mail.due); assert.ok(mail.steps.some(s => s.part)); assert.equal(mail.steps.at(-1)!.trade, 'inspect');
    assert.equal(hands.filter(o => o.trade === 'inspect' && !o.apprentice).reduce((n, o) => n + o.change, 0), 1);
    const heads = hands.reduce((n, o) => n + o.change, 0); assert.ok(heads >= 40 && heads <= 55, `${heads} on the books`);
    assert.equal(w.runway(START), 11); assert.equal(w.bottleneck().on, 'inspect'); assert.ok(w.bottleneck().orders.includes(MAIL_PLANE));
    assert.equal(w.explain(MAIL_PLANE)[0].cause, 'part');
  }
});

test('the mail plane is late unless somebody asks for it by name, and sometimes even then', () => {
  const out: Record<string, number> = {};
  for (const [name, start] of [['nobody asks', {}], ['asked for by number', { first: MAIL_PLANE }], ['promised work first', { push: 'promised' }], ['easiest first', { push: 'easy' }]] as const) {
    out[name] = 0;
    for (let seed = 1; seed <= 40; seed++) {
      let done: WorksNews | undefined;
      trial(seed, { years: 1, start, hear: (news, _t, w) => { done ??= news.find(n => n.kind === 'finished' && n.order === MAIL_PLANE); if (done && w.policy.first === MAIL_PLANE) assert.fail('asked for once is enough'); } });
      if (done && !done.why) out[name]++;
    }
  }
  console.log(`  Mail plane on the water by five on Friday, of 40 seeds: ${Object.entries(out).map(([k, v]) => `${k} ${v}`).join(', ')}.`);
  assert.equal(out['nobody asks'], 0); assert.equal(out['easiest first'], 0); assert.ok(out['asked for by number'] > 20 && out['asked for by number'] < 40); assert.ok(out['promised work first'] > 20);
});

test('two jobs alike in every way: the lot decides, never the number or who was written down first', () => {
  const run = (lots: [number, number], ids: [number, number], flip: boolean, push: 'oldest' | 'easy' | 'promised'): number[] => {
    const jobs = ids.map((id, i) => plane(id, [['paint', 3000], ['inspect', 600]], { taken: 500, due: 400 * DAY, lot: lots[i] })); if (flip) jobs.reverse();
    const w = quiet(6, { day: 323, paidTo: 324, settled: 324, from: 304, cash: 90000000, jobs, policy: { bays: 2, night: false, training: 0, ride: 'none', push, upkeep: 1, owner: 'partners' } });
    const hands = crew({ paint: 2, inspect: 1 }), done: number[] = []; for (let k = 1; k < 6; k++) for (const n of w.week(monday(k), hands, minutes({ paint: 900, inspect: 400 }, 5))) if (n.kind === 'finished') done.push(n.order!);
    return done;
  };
  for (const push of ['oldest', 'promised', 'easy'] as const) {
    assert.deepEqual(run([5, 9], [3, 4], false, push), [3, 4]); assert.deepEqual(run([9, 5], [3, 4], false, push), [4, 3]);
    assert.deepEqual(run([9, 5], [3, 4], true, push), [4, 3]); assert.deepEqual(run([5, 9], [4, 3], false, push), [4, 3]);
  }
  // Over many seeds the draw favours nobody.
  let low = 0; for (let seed = 1; seed <= 400; seed++) { const [a, b] = Works.create(seed).orders().filter(o => o.id === 5 || o.id === 6), p = Works.create(seed).pack() as { jobs: { id: number; lot: number }[] }; void a; void b; if (p.jobs.find(j => j.id === 5)!.lot < p.jobs.find(j => j.id === 6)!.lot) low++; }
  assert.ok(low > 160 && low < 240, `${low} of 400`);
});

test('nobody comes in: nothing is finished, nothing is made up, and it ends with everything counted', () => {
  for (const seed of [1, 2, 3]) {
    const w = Works.create(seed), books = new Auditor(w, 273), none = minutes({}), news: WorksNews[] = [];
    let t = START, pay = nextMonth(START);
    for (let k = 0; k < 400 && w.open; k++) { const mon = (dayOf(t) + 7 - (dayOf(t) + 5) % 7) * DAY, next = Math.min(mon, pay); news.push(...w.week(next, [], none)); if (next === pay) { const p = w.payday(pay, []); assert.deepEqual(p.paid, []); news.push(...p.news); pay = nextMonth(pay); } books.check(w, `seed ${seed}`); assert.ok(Number.isInteger(w.runway(next))); w.bottleneck(); t = next; }
    const b = w.books(); assert.equal(w.open, false); assert.equal(b.moved.finished, 0); assert.equal(b.moved.wages, 0); assert.equal(b.labour.given.reduce((x, y) => x + y, 0), 0);
    assert.ok(news.some(n => n.kind === 'cancelled')); assert.equal(news.filter(n => n.kind === 'closed').length, 1); assert.deepEqual(w.openings(t, []), []);
    assert.deepEqual(w.week(t + 7 * DAY, [], none), []); assert.deepEqual(w.payday(t + 7 * DAY, []), { paid: [], news: [] });
  }
  // One pair of hands of one trade is not a works either.
  const w = Works.create(4), hands = crew({ paint: 1 }); w.week(monday(1), hands, minutes({ paint: 500 }, 25)); assert.ok(w.explain(3).some(c => c.cause === 'hands' && c.trade === 'airframe'));
});

test('money runs out with two planes open on the floor: hands first, then the suppliers, then those who paid ahead', () => {
  let some = 0, none = 0;
  for (const cash of [0, 200000, 2500000, 5000000, 9000000, 14000000, 21000000]) {
    const jobs = [plane(1, [['airframe', 40000], ['inspect', 900]], { whole: 60000, price: 7000000, deposit: 2500000, taken: 300 * DAY, due: 400 * DAY, kit: 4, fitted: false, spent: 440000 }), plane(2, [['paint', 9000], ['inspect', 900]], { whole: 30000, price: 5000001, deposit: 1500000, bay: 2, taken: 310 * DAY, due: 420 * DAY })];
    jobs[0].steps[0].part = true;
    const bills = [{ day: 320, cents: 3333333, kind: 'parts', order: 0 }, { day: 330, cents: 1111111, kind: 'rent', order: 0 }, { day: 331, cents: 700001, kind: 'running', order: 0 }];
    const w = quiet(6, { day: 323, paidTo: 304, settled: 304, from: 304, cash, bank: 3000000, bills, dues: [{ day: 390, cents: 1000000, order: 0, missed: 0, pays: 0 }], lent: [{ pid: 11, cents: 555555, t: 0 }], jobs, behind: 1, atMark: cash, wear: 1000 });
    const books = new Auditor(w, 304), hands = crew(FULL), news = w.week(monday(1), hands, minutes(DAILY, 5)), before = w.books(); books.check(w);
    const day = w.payday(334 * DAY, hands); news.push(...day.news); books.wages(hands, 334); books.hear(news, hands); for (const p of day.paid) books.hand(p.pid, p.cents);
    if (w.open) { some++; continue; }
    none++; books.check(w, `cash ${cash}`); books.names(w);
    const claims = w.claims(), left = (to: string) => claims.filter(c => c.to === to).reduce((n, c) => n + c.cents, 0), m = w.books().moved;
    if (left('wages')) assert.ok(m.rent === 0 && m.repaid === 0 && m.refunds === 0 && m.returned === 0 && !claims.every(c => c.to === 'wages'), 'nobody is paid before the hands are');
    if (left('supplier') + left('landlord') + left('bank')) assert.equal(m.refunds + m.returned, 0, 'no deposits go back until the bills are paid');
    if (left('deposit')) assert.equal(m.returned, 0);
    if (claims.length) { assert.equal(w.cash, 0); assert.ok(news.some(n => n.kind === 'sold' && n.note === 'jig')); }
    assert.equal(news.filter(n => n.kind === 'cancelled').length, 2); assert.equal(before.deposits, 4000000);
    // Whoever is still owed money knows it by name.
    for (const c of claims.filter(c => c.to === 'wages')) assert.ok(news.some(n => n.kind === 'claim' && n.pid === c.pid && n.cents === c.cents));
    // It cannot be paid twice, or worked, or sold again.
    const shut = w.digest(); assert.deepEqual(w.payday(340 * DAY, hands), { paid: [], news: [] }); assert.equal(w.digest(), shut); assert.equal(w.runway(340 * DAY), 0); assert.deepEqual(w.openings(340 * DAY, hands), []);
  }
  assert.ok(some >= 1 && none >= 3, `${some} got through, ${none} did not`);
});

test('a shut works can be opened again, by people who can pay for it, once the old wages are settled', () => {
  let opened = 0, ran = 0, refused = 0;
  for (let seed = 1; seed <= 60 && opened < 8; seed++) {
    const r = trial(seed, { years: 8 }), w = r.works; if (!r.closed) continue;
    const books = new Auditor(w, dayOf(r.closed)), t = r.closed + 90 * DAY, owed = r.unpaid; void books;
    assert.equal(w.set(t, { bays: 2 }, 10).ok, false); assert.equal(w.set(t, { owner: 'nobody' }, 10).ok, false);
    const poor = w.set(t, { owner: 'cooperative', bays: 1 }, 10); assert.equal(poor.ok, false); assert.match((poor as { why: string }).why, owed ? /Old wages come first/ : /It would take|boat store/);
    const was = w.claims().filter(c => c.to === 'supplier').reduce((n, c) => n + c.cents, 0);
    assert.ok(w.loan(t, 12000000 + owed, 11).ok); const news = w.week(t, [], minutes({}));
    if (owed) { assert.equal(w.claims().filter(c => c.to === 'wages').length, 0, 'the first money in goes to old wages'); assert.equal(news.filter(n => n.kind === 'paid' && n.note === 'old wages').reduce((n, x) => n + x.cents!, 0), owed); }
    assert.equal(w.cash, 12000000);
    const yes = w.set(t, { owner: 'cooperative', bays: 1, training: 1, first: undefined }, 10); if (!yes.ok) { refused++; assert.match(yes.why, /boat store/); continue; }
    opened++; assert.ok(w.open); assert.equal(w.policy.owner, 'cooperative'); assert.equal(w.policy.bays, 1); assert.equal(w.claims().filter(c => c.to === 'supplier').reduce((n, c) => n + c.cents, 0) >= was, true, 'old bills are still owed');
    // It starts again with whoever turns up, and somebody else keeps count.
    const c = new Crew(seed), after = new Auditor(w, dayOf(t)); c.next = 5000; for (const o of w.openings(t, [])) for (let i = 0; i < o.change; i++) c.roster.push({ pid: c.next++, trade: o.trade, shift: o.shift, wage: o.wage, apprentice: o.apprentice, since: t });
    let a = t, pay = nextMonth(t); const end = t + 2 * 365 * DAY, base = w.books();
    while (a < end && w.open) { const mon = (dayOf(a) + 7 - (dayOf(a) + 5) % 7) * DAY, next = Math.min(mon, pay), n = w.week(next, c.roster, c.minutes(a, next)); if (next === pay) { const p = w.payday(pay, c.roster); n.push(...p.news); if (w.open) c.month(pay, w.openings(pay, c.roster)); pay = nextMonth(pay); } if (n.some(x => x.kind === 'finished')) ran++; a = next; const b = w.books(), moved = (k: keyof typeof b.moved) => b.moved[k] - base.moved[k]; assert.equal(b.cash - base.cash, (['deposits', 'balances', 'drawn', 'lent', 'capital', 'sales'] as const).reduce((x, k) => x + moved(k), 0) - (['wages', 'parts', 'rent', 'running', 'upkeep', 'rides', 'hired', 'interest', 'refunds', 'repaid', 'returned', 'owners'] as const).reduce((x, k) => x + moved(k), 0)); }
    void after;
  }
  console.log(`  ${opened} shut works opened again on one bay, ${refused} found the building let. ${ran} weeks with something finished in the two years after.`);
  assert.ok(opened >= 5 && ran > 50);
});

test('what cannot be done is refused in words, and changes nothing', () => {
  const w = Works.create(5), t = START, was = w.digest(), hands = Crew.first(5, w).roster;
  for (const c of [{ bays: 5 }, { bays: -1 }, { bays: 2.5 }, { training: -1 }, { training: 40 }, { upkeep: 3 }, { push: 'fastest' }, { ride: 'taxi' }, { owner: 'king' }, { first: 999 }] as object[]) { const r = w.set(t, c, 10); assert.equal(r.ok, false, JSON.stringify(c)); assert.ok((r as { why: string }).why.length > 10); }
  for (const cents of [0, -5, 1.5, NaN]) assert.equal(w.loan(t, cents, 10).ok, false);
  assert.equal(w.digest(), was); assert.ok(w.set(t, {}, 10).ok); assert.equal(w.digest(), was, 'asking for nothing is allowed');
  // Bay Four costs money, and nobody can light it on an empty till.
  const bare = quiet(5, { cash: 100000 }); assert.match((bare.set(t, { bays: 4 }, 10) as { why: string }).why, /\$9,000/); assert.equal(bare.set(t, { bays: 4, owner: 'cooperative' }, 10).ok, false, 'a new name on the door is not money');
  // Head office fits out what it asked for, once, with its own money.
  for (const bays of [undefined, 3, 4]) for (let day = 300; day < 2000; day += 90) { const o = Works.create(5), n = o.books(); const r = o.set(day * DAY, bays === undefined ? { owner: 'outside' } : { owner: 'outside', bays }, 10); if (!r.ok) continue; const m = o.books().moved; assert.equal(o.policy.bays, bays ?? 4); assert.equal(m['owe.upkeep'] - n.moved['owe.upkeep'], (o.policy.bays - 3) * 900000); break; }
  // Paid on the first and paid again on the second: once is once.
  w.week(304 * DAY, hands, minutes(DAILY, 12)); const first = w.payday(304 * DAY, hands).paid, months = w.books().moved.owners; assert.equal(first.length, hands.length); assert.deepEqual(w.payday(304 * DAY, hands).paid, []);
  const next = w.payday(305 * DAY, hands).paid; assert.ok(next.reduce((n, p) => n + p.cents, 0) < 700000, 'a day later there is a day to pay'); assert.equal(w.books().moved.owners, months, 'and nobody sits down with the figures twice');
  assert.equal(dollars(-123456789), '-$1,234,567');
  // A clock that runs backwards or stands still does no work.
  const d = w.digest(); assert.deepEqual(w.week(304 * DAY, hands, minutes({})), []); assert.deepEqual(w.week(290 * DAY, hands, minutes({})), []); assert.equal(w.digest(), d);
});
