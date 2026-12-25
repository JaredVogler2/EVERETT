import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, dateText } from '../../src/core/clock.ts';
import { trial, type Trial, type TrialOptions } from '../../src/core/works/crew.ts';
import { dollars } from '../../src/core/works/index.ts';
import { activity } from '../../src/core/works/outside.ts';
import { MAIL_PLANE } from '../../src/core/works/start.ts';
import type { WorksNews, WorksPolicy } from '../../src/core/works/types.ts';

const YEAR = 365 * DAY, years = (r: Trial): number => (r.closed ? r.closed - START : 30 * YEAR) / YEAR;
const say = (r: Trial): string => (r.closed ? `shut after ${years(r).toFixed(1)} years (${r.why})` : `open in year 30 on ${r.bays} bays`);
/** One history, with what happened to the mail plane and the contract. */
const story = (seed: number, opt: TrialOptions = {}): { r: Trial; plane: WorksNews | undefined; mail: string } => {
  let plane: WorksNews | undefined, mail = '';
  const r = trial(seed, { ...opt, hear: (news, ...rest) => { opt.hear?.(news, ...rest); for (const n of news) { if (n.order === MAIL_PLANE && n.kind === 'finished') plane = n; if (!mail && n.note?.startsWith('mail contract')) mail = `${n.note} in year ${((n.t - START) / YEAR).toFixed(1)}`; } } });
  return { r, plane, mail };
};

test('a matched pair: one plane asked for by number on the first evening, and the lights are still on in year 30', () => {
  const seed = 102, left = story(seed), right = story(seed, { start: { first: MAIL_PLANE } });
  // The same two histories with the contract changed by hand, and nothing else. If the plane mattered some other way, this would show it.
  const hand = (keep: boolean) => { let done = false; return (w: object, t: number): void => { const s = (w as { s: { mail: boolean; tender: number } }).s; if (done || t < START + 100 * DAY || s.tender * 7 + 2 > t / DAY + 7) return; done = true; if (keep) s.tender += 156; else { s.mail = false; s.tender = 1e9; } }; };
  const taken = story(seed, { start: { first: MAIL_PLANE }, act: hand(false) }), given = story(seed, { act: hand(true) });
  console.log(`  Seed ${seed}. Same weather, same callers, same luck.\n    Nobody asks: mail plane out ${dateText(left.plane!.t)}, late, ${left.mail}, ${say(left.r)}.\n    Asked for by number: out ${dateText(right.plane!.t)}, on time, ${right.mail}, ${say(right.r)}.\n    Asked for, and the contract taken away by hand: ${say(taken.r)}. Not asked for, and the contract kept by hand: ${say(given.r)}.`);
  assert.ok(left.plane!.why && !right.plane!.why); assert.match(left.mail, /lost/); assert.match(right.mail, /kept/);
  assert.ok(left.r.closed && years(left.r) < 20); assert.equal(right.r.closed, 0);
  assert.ok(taken.r.closed && years(taken.r) < 20, 'it was the contract'); assert.equal(given.r.closed, 0, 'and only the contract');
});

test('a matched pair: the same thing asked for, the same plane on time, and a slump that does not care', () => {
  const seed = 471, left = story(seed), right = story(seed, { start: { first: MAIL_PLANE } });
  const trade = [1, 2, 3, 4].map(y => Math.round((['float', 'survey', 'boat'] as const).reduce((n, k) => n + activity(seed, k, y * 365 - 80), 0) / 30));
  console.log(`  Seed ${seed}. Trade over the first four years, in hundredths of an ordinary one: ${trade.join(', ')}.\n    Nobody asks: ${left.mail}, ${say(left.r)}.\n    Asked for by number: out ${dateText(right.plane!.t)}, on time, ${right.mail}, ${say(right.r)}.`);
  assert.ok(!right.plane!.why && left.plane!.why); assert.match(right.mail, /kept/); assert.match(left.mail, /lost/);
  assert.ok(left.r.closed && right.r.closed && Math.abs(left.r.closed - right.r.closed) < 60 * DAY && years(right.r) < 3); assert.ok(trade.every(x => x < 90));
});

test('one good Friday is not a record: the postmaster looks at every plane since', () => {
  const n = 30, kept = (start: Partial<WorksPolicy>): number => { let k = 0; for (let seed = 1; seed <= n; seed++) if (/kept/.test(story(seed, { years: 2, start }).mail)) k++; return k; };
  const nobody = kept({}), once = kept({ first: MAIL_PLANE }), always = kept({ push: 'promised' });
  console.log(`  The mail contract, the first time it comes up, kept on ${nobody} of ${n} seeds. If that one plane is asked for by number: ${once}. If promised work goes first every week: ${always}.`);
  assert.ok(once >= nobody && always > 2 * once + 5);
});

test('somebody who only counts jobs out of the door gets more of them, and here is who pays', () => {
  const count = (way: Partial<WorksPolicy>) => {
    const n = { weeks: 0, finished: 0, homeBig: 0, homeSmall: 0, trained: 0, down: 0, jig: 0, rides: 0, shut: 0, regret: '' };
    for (let seed = 1; seed <= 16; seed++) {
      let last = START; const big = new Map<number, string>();
      const r = trial(seed, { years: 10, start: way, act: (w, t) => { if (Object.keys(way).length && t - last > 170 * DAY) { last = t; w.set(t, way, 10); } }, hear: (news, _t, w) => {
        if (news.some(x => x.kind === 'order')) for (const o of w.orders()) if (o.kind !== 'boat') big.set(o.id, `${o.craft} for ${o.customer}`);
        for (const x of news) { if (x.kind === 'finished') n.finished++; if (x.kind === 'ride' && x.note !== 'own way' && !x.why) n.rides++; if (x.kind === 'cancelled' && x.why !== 'closed' && x.why !== 'closing') { if (big.has(x.order!) || x.order! < 8 && x.note !== 'crab boat engine' && x.note !== 'launch engine') { n.homeBig++; n.regret ||= big.get(x.order!) ?? ''; } else n.homeSmall++; } } } });
      const m = r.works.books().moved; n.weeks += r.weeks; n.trained += r.crew.trained; n.down += m.jigDown; n.jig += m.jigOpen; if (r.closed) n.shut++;
    }
    const y = n.weeks / 52.14; return { ...n, a: n.finished / y, b: n.homeBig / y, c: n.trained / y, d: 1000 * n.down / n.jig, e: n.rides / y };
  };
  const plain = count({}), greedy = count({ push: 'easy', training: 0, upkeep: 0, ride: 'none' });
  const row = (name: string, x: typeof plain) => `    ${name}: ${x.a.toFixed(0)} jobs a year, ${x.b.toFixed(1)} big craft sent home unfinished, ${x.c.toFixed(2)} apprentices qualified, jig down ${(x.d / 10).toFixed(1)}% of the time, ${x.e.toFixed(1)} lifts home, ${x.shut} of 16 shut within ten years.`;
  console.log(`  Counting jobs, 16 seeds.\n${row('Ordinary office', plain)}\n${row('Easiest first, no learners, no upkeep, no rides', greedy)}\n    The first big one it sent home: ${greedy.regret}.`);
  assert.ok(greedy.a > plain.a * 1.05, 'the number on the board goes up');
  assert.ok(greedy.b > plain.b * 3, 'whoever has the big plane pays'); assert.ok(greedy.c < plain.c / 2, 'so do the learners'); assert.ok(greedy.d > plain.d * 1.5, 'so does the machine everybody shares'); assert.equal(greedy.e, 0);
});

test('three other owners, three other ways of stopping', () => {
  const run = (owner: 'cooperative' | 'astley' | 'outside' | 'linus') => {
    const out = { sold: 0, shut: 0, held: 0, wagesShort: 0, billsShort: 0, trained: 0, weeks: 0, taken: 0, whys: new Set<string>(), four: 0, ends: [] as number[] };
    for (let seed = 1; seed <= 16; seed++) {
      let at = 0; const r = trial(seed, { years: 12, act: (w, t) => { if (!at && w.set(t, { owner }, 10).ok) { at = t; if (w.policy.bays === 4) out.four++; } } });
      if (!at) continue; out.sold++; const m = r.works.books().moved; out.weeks += r.weeks; out.trained += r.crew.trained; out.held += m.kept; out.taken += m.owners;
      if (r.closed) { out.shut++; out.whys.add(r.why); if (r.unpaid) out.wagesShort++; if (m['left.bills'] + m['left.bank'] + m['left.deposit']) out.billsShort++; out.ends.push(Math.floor((r.closed - at) / (YEAR / 4))); }
    }
    return out;
  };
  const coop = run('cooperative'), astley = run('astley'), outside = run('outside'), linus = run('linus');
  console.log('  Twelve years each, 16 seeds.\n' + Object.entries({ 'the crew': coop, Astley: astley, 'head office': outside, 'Linus alone': linus }).map(([k, x]) => `    ${k}: ${x.shut} of ${x.sold} shut (${[...x.whys].join(', ')}), wages short ${x.wagesShort}, others short ${x.billsShort}, ${dollars(Math.floor(x.held * 52 / x.weeks))} of pay held back a year, ${(x.trained * 52.14 / x.weeks).toFixed(2)} qualified a year.`).join('\n'));
  for (const x of [coop, astley, outside]) assert.ok(x.shut / x.sold < linus.shut / linus.sold, 'all three outlast one careful man'); assert.ok(coop.shut > 0, 'and it is no cure: the crew go under too');
  assert.ok(coop.held > 0 && astley.held === 0 && outside.held === 0, 'the crew carry a thin year out of their own pay'); assert.equal(coop.wagesShort, 0, 'and nobody is left short of wages at the end of it');
  assert.equal(astley.wagesShort + astley.billsShort, 0, 'Astley pays everybody'); assert.deepEqual([...astley.whys], ['worth more empty']);
  assert.equal(outside.wagesShort, 0); assert.deepEqual([...outside.whys], ['head office']); assert.equal(outside.four, outside.sold, 'head office lights Bay Four');
  assert.ok(coop.trained / coop.weeks > 1.5 * astley.trained / astley.weeks); assert.ok(linus.whys.has('careful'));
  // Nobody closes on a date. The quarters in which they stop are spread out.
  for (const x of [astley, outside]) assert.ok(new Set(x.ends).size > x.ends.length / 3, `${x.ends}`);
});

test('a careful closing leaves somebody the money to begin again', () => {
  const seed = 5, carryOn = trial(seed), short = carryOn.works.claims().reduce((n, c) => n + c.cents, 0); let pot = 0, shut = 0, again = 0;
  const r = trial(seed, { start: { owner: 'linus' }, hear: news => { for (const n of news) { if (n.kind === 'closed' && !shut) { shut = n.t; pot = n.cents!; } if (n.kind === 'reopened') again = n.t; } },
    after: (w, t) => { if (again) return; assert.equal(w.claims().filter(c => c.to !== 'owner').length, 0, 'everybody has been paid'); assert.ok(w.loan(t, pot, 11).ok); assert.ok(w.set(t, { owner: 'cooperative', bays: 2, training: 2 }, 10).ok); } });
  console.log(`  Seed ${seed}. The partners hang on: ${say(carryOn)}, the jig sold, ${dollars(short)} never paid, nothing left to start with.\n    Linus stops in year ${((shut - START) / YEAR).toFixed(1)} with everyone paid and ${dollars(pot)} over. The crew open two bays with it, and that lasts ${(((r.closed || START + 30 * YEAR) - again) / YEAR).toFixed(1)} years: ${say(r)}, ${r.crew.trained} more apprentices qualified.`);
  assert.ok(shut && again && pot > 10000000); assert.ok(carryOn.closed && short > 0); assert.ok((r.closed || START + 30 * YEAR) - again > 10 * YEAR); assert.ok(r.crew.trained >= 5);
  // The money the partners had left would not open one bay.
  assert.equal(carryOn.works.cash, 0); assert.equal(carryOn.works.set(carryOn.closed + 30 * DAY, { owner: 'cooperative' }, 10).ok, false);
});
