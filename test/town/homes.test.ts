// Rent, debts, being put out, staying, and what one person has on their mind.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import type { Town } from '../../src/core/town/index.ts';
import type { Promised } from '../../src/core/town/types.ts';
import { clock, faults, id, must, never, small, tables, town, weekday } from './kit.ts';

const house = (t: Town, p: number): number => (tables(t).people.house as ArrayLike<number>)[p], tin = (t: Town, h: number): number => (tables(t).houses.cash as ArrayLike<number>)[h];

test('they are put out at the minute they were told, and not one before', () => {
  let put = 0, held = 0; const where = new Set<string>(); for (const seed of [1, 2, 7]) {
    const t = town(seed); for (let k = 0, n = 0; k < 60 && n < 3; k++) {
      const all = t.queue(1e6).filter(x => x.what === 'evict' && !x.stale); if (!all.length) { t.advance(t.now + 31 * DAY); continue; } const x = all[0]; assert.ok(weekday(x.t) < 5, 'on a working day'); assert.ok(x.t % DAY >= 540 && x.t % DAY <= 1020, clock(x.t)); assert.notEqual(x.t % DAY, 0);
      t.advance(x.t - 1); if (t.queue(1e6).some(y => y.what === 'evict' && y.who === x.who && y.t === x.t && y.stale) || !t.queue(1e6).some(y => y.what === 'evict' && y.who === x.who && y.t === x.t)) { held++; t.advance(x.t); assert.equal(t.events({ since: x.t, kinds: ['evicted'] }).length, 0, 'they had found the money'); continue; }
      const who = t.living().filter(p => house(t, p) === x.who), home = t.person(who[0])!.home!, warned = t.events({ who: who[0], kinds: ['rentshort'] }).filter(e => e.note === 'told to pay or go').sort((a, b) => b.id - a.id)[0]; assert.ok(warned && x.t - warned.t >= 21 * DAY, 'with fair warning'); assert.equal(t.events({ since: x.t - 1, kinds: ['evicted'] }).length, 0);
      t.advance(x.t); const e = t.events({ since: x.t, kinds: ['evicted'] })[0]; assert.ok(e, 'and at that minute they are'); assert.equal(e.t, x.t); assert.deepEqual([...e.who].sort((a, b) => a - b), who); assert.ok(e.why.includes(warned.id)); assert.equal(e.spot, home.spot); put++; n++;
      for (const p of who) { const v = t.person(p)!; if (v.left !== undefined) { assert.equal(v.left, x.t); where.add('left'); } else { assert.notEqual(v.home!.id, home.id); where.add(v.home!.spot === 'hall' ? 'a cot' : 'another home'); assert.equal(t.whereabouts(p, x.t - 5 * DAY + 180).spot === v.home!.spot && v.home!.spot !== home.spot, false); } } assert.deepEqual(faults(t), []);
    }
  }
  assert.ok(put >= 5, `${put} households put out, ${held} just in time`); assert.ok(where.size > 1, [...where].join());
});

test('every cent is in somebody’s tin, month by month, and a debt that is paid moves', () => {
  const t = small(3), m = t.money(), all = m.all; let turned = 0, was = m.households; for (let k = 0; k < 40; k++) { t.advance(t.now + 13 * DAY + 411); const x = t.money(); assert.ok(Math.abs(x.all - all) < .01, `${x.all - all} on day ${t.now / DAY}`); assert.ok(Math.abs(x.households + x.firms + x.outside + x.works - x.all) < .01); turned += Math.abs(x.households - was); was = x.households; } assert.ok(turned > 0);
  for (const h of Array.from(tables(t).houses.cash as ArrayLike<number>)) assert.ok(h >= 0, `a tin with ${h} in it`);
  const big = town(7, 2); let debt: Promised | undefined; for (const p of big.living()) { debt = big.plate(p)!.promises.find(x => x.from === p && x.what.startsWith('to pay back $')); if (debt) { const need = Number(debt.what.slice(13)) * 100 + 100; if (tin(big, house(big, p)) < need) must(big, { k: 'cash', who: p, cents: need, note: 'some overtime' }); break; } }
  assert.ok(debt, 'somebody owes somebody'); const a = house(big, debt.from), b = house(big, debt.to), before = [tin(big, a), tin(big, b)]; must(big, { k: 'settle', promise: debt.id, kept: true }); const now = [tin(big, a), tin(big, b)]; assert.ok(now[0] < before[0]); assert.ok(Math.abs(before[0] - now[0] - (now[1] - before[1])) < .01); assert.ok(Math.abs((before[0] - now[0]) / 100 - Number(debt.what.slice(13))) <= 1); never(big, { k: 'settle', promise: debt.id, kept: true }, /That one was kept/);
});

test('somebody who means to stay is there and alive until then, whatever happens to the rest of the street', () => {
  // Those who would have gone: found by looking, then asked to stay in a copy of the same town.
  const t = town(2), until = START + 6 * YEAR, u = t.clone(); u.advance(until); const gone = t.living().filter(p => { const v = u.person(p)!; return v.died !== undefined || v.left !== undefined; }), who = gone.filter((_, k) => k % 9 === 0).slice(0, 40), kids = who.filter(p => t.person(p)!.age < 16); assert.ok(who.length > 30 && kids.length > 2, `${who.length} who would have gone, ${kids.length} of them children`);
  const s = t.clone(); for (const p of who) must(s, { k: 'stay', who: p, until }); const digest = s.digest(); assert.notEqual(digest, t.digest()); assert.equal(s.clone().digest(), digest); const ill = new Set<number>(), jobs = new Map(who.map(p => [p, s.person(p)!.job?.role]));
  for (let k = 1; k <= 12; k++) { s.advance(START + k * YEAR / 2); for (const p of who) { const v = s.person(p)!; assert.ok(v.died === undefined && v.left === undefined && v.home, `${p} is not there in half-year ${k}`); assert.notEqual(s.whereabouts(p, s.now).doing, 'gone'); if (s.events({ who: p, kinds: ['ill'] }).length) ill.add(p); } assert.deepEqual(faults(s), []); }
  assert.ok(ill.size > 3, 'they can still be ill'); assert.ok(who.some(p => s.person(p)!.job?.role !== jobs.get(p)), 'and lose a job, or find one'); s.advance(until + 7 * YEAR); assert.ok(who.some(p => { const v = s.person(p)!; return v.died !== undefined || v.left !== undefined; }), 'afterwards it is up to chance again'); for (const p of who) { const v = s.person(p)!; assert.ok((v.died ?? until) >= until && (v.left ?? until) >= until); }
});

test('what somebody has on their mind is what is really so, and asking changes nothing', () => {
  // The end of August, when the forms for the county's courses are in and nobody has answered them.
  const t = town(7, 2.88), was = t.digest(), seen = { promises: 0, starting: 0, applied: 0, short: 0, ill: 0, leaving: 0, heard: 0, false: 0, news: 0 }; assert.equal(t.plate(39), undefined); assert.equal(t.plate(99_999), undefined);
  for (const p of t.living()) {
    const o = t.plate(p)!, v = t.person(p)!, ties = new Set(v.ties.map(x => x.to)); for (const x of o.promises) { assert.equal(x.state, 'open'); assert.ok(x.from === p || x.to === p); assert.deepEqual(t.promise(x.id), x); seen.promises++; } if (o.starting) { seen.starting++; assert.ok(o.starting.from > t.now); assert.ok(o.starting.start < o.starting.end); }
    for (const a of o.applied) { assert.equal(a.who, p); assert.ok(t.applications({ who: p }).some(x => x.id === a.id)); seen.applied++; } if (o.short) seen.short++; for (const q of o.ill) assert.ok(v.household.includes(q)); if (o.ill.length) seen.ill++; if (o.leaving) { seen.leaving++; assert.ok(o.leaving.t > t.now && o.leaving.why.length > 2); }
    for (const x of o.heard) { assert.ok(x.belief.from && t.now - x.belief.t <= 60 * DAY); assert.ok(t.beliefs(p).some(b => b.fact === x.belief.fact)); seen.heard++; if (!x.true) seen.false++; } assert.ok(o.news.length <= 12); o.news.forEach((e, k) => { assert.ok(e.t >= t.now - 30 * DAY && (!k || e.t <= o.news[k - 1].t)); assert.ok(e.who.some(q => ties.has(q)) && !e.who.includes(p)); seen.news++; });
  }
  assert.equal(t.digest(), was); for (const [k, n] of Object.entries(seen)) assert.ok(n > 0 || k === 'false', `nobody has anything under ${k}`);
  // Who is leaving really leaves, that day.
  const go = t.living().find(p => t.plate(p)!.leaving)!, at = t.plate(go)!.leaving!; t.advance(at.t); const v = t.person(go)!; if (v.died === undefined) assert.equal(v.left, at.t);
  // Work that has been offered and taken is on the list until it starts, and off it afterwards.
  const me = t.living().find(p => p > 63 && t.plate(p)!.starting)!, w = t.plate(me)!.starting!; t.advance(w.from + 1439); if (!t.person(me)!.left && !t.person(me)!.died) { assert.equal(t.plate(me)!.starting, undefined); assert.equal(t.person(me)!.job?.role, w.role); } assert.ok(id('kit') > 0);
});
