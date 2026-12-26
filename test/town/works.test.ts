// The works says what it has paid. The town says who has it. Both have to be talking about the same money.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, YEAR, dayOf } from '../../src/core/clock.ts';
import { FIRM } from '../../src/core/town/codes.ts';
import { OUTSIDE } from '../../src/core/town/state.ts';
import type { Town } from '../../src/core/town/index.ts';
import type { Hand, Owner, WorksNews } from '../../src/core/works/types.ts';
import { faults, id, must, tables, town, weekday } from './kit.ts';

const GUS = id('gus'), LINUS = id('linus');
interface Heard { roster: number[]; paid: { pid: number; cents: number }[]; news: WorksNews[] }
/** Stands at the office door and writes down everything the works says it has paid. */
function listen(t: Town): Heard[] {
  const w = t.works, week = w.week.bind(w), payday = w.payday.bind(w), heard: Heard[] = [], who = (l: readonly Hand[]): number[] => l.map(h => h.pid);
  w.week = (at, roster, minutes) => { const news = week(at, roster, minutes); heard.push({ roster: who(roster), paid: [], news }); return news; };
  w.payday = (at, roster) => { const r = payday(at, roster); heard.push({ roster: who(roster), paid: r.paid, news: r.news }); return r; }; return heard;
}
const handed = (t: Town): number => { const m = t.works.books().moved; return m.wages + m.returned + m.owners; };
interface Tins { cash: number[]; owed: number[]; astley: number; away: number }
const tins = (t: Town): Tins => { const s = tables(t), H = s.houses; return { cash: Array.from(H.cash as ArrayLike<number>), owed: Array.from(H.owed as ArrayLike<number>), astley: s.account[FIRM.astley], away: s.account[OUTSIDE] }; };

/** Follows a town until its works has shut, and counts what went through each door. */
function follow(owner: Owner): { households: number; doors: number; astley: number; away: number; out: number; left: number; fee: number; closed: boolean; sale: number } {
  const t = town(1), P = tables(t).people, col = (k: string): ArrayLike<number> => P[k] as ArrayLike<number>, heard = listen(t), sum = { households: 0, doors: 0, astley: 0, away: 0, out: 0, left: 0, fee: 0, closed: false, sale: 0 }, doors = new Set<number>(), since = new Set<number>(), all = t.money().all;
  must(t, { k: 'loan', cents: 250_000, by: LINUS }); let had: Owner = 'partners', notice = 0, books = handed(t); if (owner !== 'partners') must(t, { k: 'works', set: { owner }, by: GUS });
  const check = (was: Tins, now: Tins, h: Heard, during: Owner): void => {
    const want = new Map<number, number>(), family: { who: number; cents: number }[] = []; let astley = 0, away = 0, said = 0;
    const to = (p: number, cents: number): void => { const at = col('house')[p]; if (at) { want.set(at, (want.get(at) ?? 0) + cents); doors.add(at); sum.households += cents; } else if (col('fate')[p] === 1) family.push({ who: p, cents }); else { away += cents; sum.away += cents; } };
    const theirs = (o: Owner, cents: number): void => {
      if (o === 'astley') { astley += cents; sum.astley += cents; return; } if (o === 'outside') { away += cents; sum.away += cents; return; }
      const sentHome = t.events({ since: notice || t.now + 1, kinds: ['letgo'] }).map(e => e.who[0]).filter(p => since.has(p)), l = o === 'linus' ? [LINUS] : o === 'partners' ? [GUS, LINUS] : [...new Set([...h.roster, ...sentHome])].sort((a, b) => a - b); l.forEach((p, i) => to(p, Math.floor(cents / l.length) + (i < cents % l.length ? 1 : 0)));
    };
    for (const x of h.paid) { said += x.cents; to(x.pid, x.cents); }
    for (const n of h.news) {
      if (n.kind === 'paid' && n.pid) { said += n.cents!; to(n.pid, n.cents!); } else if (n.kind === 'paid') { said += n.cents!; theirs(n.to!, n.cents!); }
      if (n.kind === 'closed') { sum.closed = true; sum.left = n.cents!; said += n.cents!; assert.equal(n.to, owner); theirs(n.to!, n.cents!); }
      // What a buyer pays never goes through the works. It comes out of one pocket and into another.
      if (n.kind === 'sold' && n.note !== 'jig') { const c = n.cents ?? 0, keep = { ...sum }; sum.sale += c; if (n.note === 'astley') astley -= c; else away -= c; if (c) theirs(had, c); Object.assign(sum, keep, { sale: sum.sale }); had = n.note as Owner; }
    }
    // Head office takes its share of every bill and sends no word of it. Nobody else may do that.
    const fee = handed(t) - books - said; books = handed(t); sum.out += said + fee; sum.fee += fee; if (during !== 'outside') assert.equal(fee, 0, `${owner}: money left the works and nobody said so`); assert.ok(fee >= 0); away += fee; sum.away += fee;
    // Somebody who was behind with the rent pays that first, to whoever the house belongs to.
    const s = tables(t), home = s.houses.home as ArrayLike<number>, belongs = s.homes.owner as ArrayLike<number>;
    was.owed.forEach((o, i) => { const x = o - now.owed[i], who = belongs[home[i]]; if (x <= 0) return; want.set(i, (want.get(i) ?? 0) - x); if (who === id('corvin')) astley += x; else if (who && col('house')[who]) want.set(col('house')[who], (want.get(col('house')[who]) ?? 0) + x); else away += x; });
    for (const f of family) { const kin = t.person(f.who)!.ties.filter(x => ['partner', 'child', 'parent', 'sibling'].includes(x.kind)).map(x => col('house')[x.to]), at = kin.find(i => i && now.cash[i] - was.cash[i] - (want.get(i) ?? 0) >= f.cents - .01); if (at) { want.set(at, (want.get(at) ?? 0) + f.cents); sum.households += f.cents; } else { away += f.cents; sum.away += f.cents; } }
    now.cash.forEach((c, i) => assert.ok(Math.abs(c - (was.cash[i] ?? 0) - (want.get(i) ?? 0)) < .01, `${owner}, day ${dayOf(t.now)}: household ${i} has ${c - was.cash[i]} more and should have ${want.get(i) ?? 0}`));
    assert.ok(Math.abs(now.astley - was.astley - astley) < .01, `${owner}: Astley’s office has ${now.astley - was.astley} more and should have ${astley}`); assert.ok(Math.abs(now.away - was.away - away) < .01, `${owner}: ${now.away - was.away} left town and should have been ${away}`);
  };
  for (let d = dayOf(START) + 1; d * DAY < START + 5 * YEAR && !sum.closed; d++) {
    // Learners are sent home the minute notice is given. They were on the books, so a share of what is left is theirs too. Some works give notice before anybody tells them to.
    if (d === dayOf(START) + 420 && !notice) { for (const p of t.living()) if (t.person(p)!.job?.firm === 'works') since.add(p); must(t, { k: 'works', set: { owner: 'nobody' }, by: GUS }); notice = t.now; }
    for (const at of weekday(d * DAY) === 5 ? [360, 960] : [960]) {
      t.advance(d * DAY + at - 1); for (let done = false; !done;) { const was = tins(t), n = heard.length, during = t.works.policy.owner; done = t.advance(d * DAY + at, 1); if (heard.length > n) { const h = heard.at(-1)!; if (!notice && h.news.some(x => x.kind === 'notice' && !x.pid && x.note === 'closing')) notice = t.now; if (notice) for (const p of h.roster) since.add(p); check(was, tins(t), h, during); } }
    }
  }
  // The town's own account with the works: what people have put in, less what has come out.
  assert.ok(Math.abs(t.money().works - (t.works.books().moved.lent - handed(t))) < .01); assert.ok(Math.abs(t.money().all - all) < .01); assert.deepEqual(faults(t), []); sum.doors = doors.size; return sum;
}

test('whoever owns the works, all it pays out arrives: in people’s tins, in Astley’s office, or with head office', () => {
  for (const owner of ['partners', 'linus', 'cooperative', 'astley', 'outside'] as const) {
    const r = follow(owner), all = `${owner}: ${r.out} cents paid out, ${r.households} to ${r.doors} households, ${r.astley} to Astley, ${r.away} away`;
    assert.ok(r.closed, `${owner}: it never shut`); assert.ok(Math.abs(r.out - r.households - r.astley - r.away) < .01, all); assert.ok(r.out > 100_000_00 && r.doors > 25, all); assert.ok(r.left > 0, `${owner}: nothing was left, so nothing was shown`);
    if (owner === 'astley') assert.ok(r.astley > 0, 'the landlord takes something out'); else assert.equal(r.astley, 0); if (owner === 'outside') assert.ok(r.away > 0 && r.fee > 0, 'head office takes something out');
  }
});

test('the works sold twice pays each seller once', () => {
  const t = town(1), P = tables(t).people, cash = (p: number): number => (tables(t).houses.cash as ArrayLike<number>)[(P.house as ArrayLike<number>)[p]], astley = (): number => tables(t).account[FIRM.astley];
  must(t, { k: 'works', set: { owner: 'astley' }, by: GUS }); const sat = (n: number): number => { let d = dayOf(t.now) + 1; while (weekday(d * DAY) !== 5) d++; return (d + 7 * n) * DAY + 360; }, first = sat(0); t.advance(first - 1); const was = [cash(GUS), cash(LINUS), astley()]; t.advance(first); const got = cash(GUS) - was[0]; assert.ok(got > 5_000_00, `${got}`); assert.ok(Math.abs(cash(LINUS) - was[1] - got) <= 1); assert.ok(Math.abs(was[2] - astley() - 2 * got) <= 1);
  // Astley will not sell while it pays, so somebody gives notice, and the hands take it on instead.
  t.advance(first + 30 * DAY); must(t, { k: 'works', set: { owner: 'nobody' }, by: GUS }); must(t, { k: 'works', set: { owner: 'outside' }, by: GUS }); const next = sat(0); t.advance(next - 1); const then = [cash(GUS), cash(LINUS), astley()]; t.advance(next); assert.equal(cash(GUS), then[0], 'not his to be paid for'); assert.equal(cash(LINUS), then[1]); assert.ok(astley() > then[2] + 5_000_00, 'Astley is paid by head office');
  const sold = t.events({ kinds: ['gave'] }).filter(e => e.note === 'for the works'); assert.deepEqual(sold.map(e => e.who), [[GUS, LINUS]]);
});
