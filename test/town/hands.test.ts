// The works as a place with a memory. What went wrong is written down the week it does. When it belongs to everybody
// who works there, a thin month stays in the till, a stranger leaves a number, and they put up their hands.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, dayOf, minuteOf, START, YEAR } from '../../src/core/clock.ts';
import type { Town } from '../../src/core/town/index.ts';
import type { TownEvent } from '../../src/core/town/types.ts';
import { faults, SALE_TOWN, tables, town, towns, weekday } from './kit.ts';

const y = (e: TownEvent): string => ((e.t - START) / YEAR).toFixed(1), said = (t: Town, re: RegExp, kinds: TownEvent['kind'][] = ['works']): TownEvent[] => t.events({ kinds, limit: 1e6 }).filter(e => re.test(e.note ?? '')).sort((a, b) => a.t - b.t || a.id - b.id);
/** The same town, stopped the minute before something. */
const before = (seed: number, e: TownEvent): Town => { const t = town(seed, Math.floor((e.t - START) / YEAR)); t.advance(e.t - 1); return t; };
const job = (t: Town, p: number) => t.person(p)?.job ?? null, THEIRS = 'the hands own the works now';

test('some of the pay stays in the till: everybody who works there is owed it, and the ones who could go begin to', () => {
  let went = 0, long = 0; const say: string[] = [];
  const years = 12; for (const seed of towns(2, years, x => said(x, /^the pay kept back$/, ['quit']).length > 1)) {
    const t = town(seed, years), kept = said(t, /^some of everybody’s pay kept back$/), more = said(t, /^(half a year|a year|a year and a half|two years|three years) of pay kept back$/); assert.ok(kept.length); long += more.length;
    for (const e of kept.slice(0, 2)) { const was = before(seed, e), had = was.works.held; assert.equal(was.works.policy.owner, 'cooperative', 'nobody else could'); was.advance(e.t); assert.ok(was.works.held > had, 'it is written in the book as owed'); assert.ok(e.who.length > 3 && e.who.every(p => job(was, p)?.firm === 'works')); assert.ok(e.n! > 0); }
    // The next line about it leans on the one before.
    for (const e of more) { const last = Math.max(...[...kept, ...more].map(x => x.id).filter(k => k < e.id)); assert.ok(e.why.includes(last)); assert.ok(e.t - kept.filter(x => x.t < e.t).at(-1)!.t > 100 * DAY); }
    for (const q of said(t, /^the pay kept back$/, ['quit'])) {
      went++; const [cause] = q.why.map(k => t.event(k)!).filter(x => /kept back$/.test(x.note ?? '')); assert.ok(cause, 'and the record says so'); const was = before(seed, q), j = job(was, q.who[0])!; assert.equal(j.firm, 'works'); assert.ok(!/apprentice/.test(j.role), 'an apprentice has nowhere else to go'); assert.ok(was.works.held > 0); assert.ok(q.t - kept.filter(x => x.t < q.t).at(-1)!.t > 55 * DAY, 'not over the first thin month'); say.push(`town ${seed}, Y${y(q)}: ${was.person(q.who[0])!.first}, ${j.role}`);
    }
    assert.deepEqual(faults(t), []);
  }
  assert.ok(went > 2, `${went} went over it`); assert.ok(long); console.log(`# gone over the pay kept back: ${say.join('; ')}`);
});

test('a number on a piece of paper, two or three weeks of talk, and a show of hands', () => {
  const say: string[] = [], years = 12, went = (x: Town, way: boolean): boolean => said(x, /^the hands voted/).some(e => { const m = /voted, (\d+) for .* (\d+) against/.exec(e.note!)!; return +m[1] > +m[2] === way; }); let sold = 0;
  assert.ok(went(town(SALE_TOWN, years), true), 'a majority agreed to sell');
  for (const seed of new Set([SALE_TOWN, ...towns(2, years, x => went(x, false))])) {
    const t = town(seed, years), votes = said(t, /^the hands voted/); assert.ok(votes.length);
    for (const e of votes) {
      const offer = said(t, /has made an offer for the works$/).filter(x => x.t < e.t).at(-1)!, [, yes, no] = /voted, (\d+) for selling the works and (\d+) against/.exec(e.note!)!.map(Number), days = (e.t - offer.t) / DAY; assert.ok(days > 10 && days < 26, `${days} days`); assert.ok(e.why.includes(offer.id)); assert.ok(weekday(e.t) < 5 && minuteOf(e.t) >= 18 * 60 && minuteOf(e.t) < 19 * 60, 'after the whistle'); assert.equal(e.spot, 'floor'); assert.ok(offer.t - said(t, /own the works now$|and the hands own it$/, ['works', 'opened']).filter(x => x.t < e.t).at(-1)!.t > 1.9 * YEAR, 'nobody asks in the first two years');
      const was = before(seed, e), crew = was.living().filter(p => job(was, p)?.firm === 'works' && !/apprentice/.test(job(was, p)!.role)); assert.equal(yes + no, crew.length, 'one each, and nobody else'); const goes = yes > no; if (goes) sold++;
      const purse = (x: Town): number => { const s = tables(x), h = new Set(crew.map(p => (s.people.house as ArrayLike<number>)[p])); return [...h].reduce((n, i) => n + (s.houses.cash as ArrayLike<number>)[i], 0); }, had = purse(was), all = was.money().all; was.advance(e.t); assert.equal(was.works.policy.owner, goes ? 'outside' : 'cooperative'); for (const p of e.who) assert.ok(was.person(p)!.memories.some(m => m.event === e.id || m.tone !== 0), 'they will remember which way it went');
      if (goes) {
        was.advance(e.t + 8 * DAY); assert.ok(purse(was) - had > e.n! * .5, `the money is shared out: ${purse(was) - had} of ${e.n}`); assert.ok(Math.abs(was.money().all - all) < .01, 'and none of it is new');
        const paid = said(was, /^for the works$/, ['gave']).filter(x => x.t >= e.t);
        assert.equal(e.n, offer.n);
        assert.deepEqual(paid.map(x => x.n), [offer.n], 'one payment at the price the workers voted on');
        // Whose it is now leads back through that evening.
        const owner = was.place!('works')!.owner; assert.equal(owner.kind, 'outside'); assert.ok(was.because!(owner.event, { most: 60 })!.spine.some(x => x.id === e.id || x.why.includes(e.id)), 'sold because they voted for it');
      }
      say.push(`town ${seed}, Y${y(e)}: ${yes} for, ${no} against`);
    }
  }
  assert.ok(sold > 0); console.log(`# ${say.join('; ')}`);
});

test('what went wrong at the works is written down the week it does, and the day it shuts can be walked back through it', () => {
  let lates = 0, people = 0, walked = 0; const say: string[] = [];
  const years = 12; for (const seed of towns(3, years, x => x.events({ kinds: ['closed'] }).length)) {
    const t = town(seed, years), wrong = said(t, / is late for | away unfinished$/), shut = t.events({ kinds: ['closed'] })[0]; assert.ok(shut); assert.equal(new Set(wrong.map(e => `${e.t}|${e.note}|${e.n}`)).size, wrong.length, 'once each'); lates += wrong.length;
    for (const e of wrong) { assert.match(e.note!, /^(the [\w ’-]+ is late for [^,]+, (no [a-z ]+|not enough [a-z ]+|the slip not free|the big machine down|the suppliers not paid|a [a-z ]+|sent back to be done again|started late)|.+ took the .+ away unfinished)$/); for (const w of e.why.map(k => t.event(k)!)) { assert.ok(w.t <= e.t); if (['letgo', 'quit', 'ill', 'missed', 'left', 'retired', 'died'].includes(w.kind) && w.who.length) people++; } }
    // Everything within two years that cost it money is a reason for the notice on the gate.
    const back = t.because!(shut.id, { most: 60 })!, near = shut.why.map(k => t.event(k)!); assert.ok(near.some(e => wrong.some(w => w.id === e.id) || /mail|suppliers|short|notice/.test(e.note ?? '')), near.map(e => e.note).join('|')); assert.ok(back.behind >= near.length); walked += back.behind;
    const pages = t.history!('works', { until: shut.t, most: 2000 })!.pages; for (const e of wrong.filter(x => x.t < shut.t).slice(-3)) assert.ok(pages.some(p => p.id === e.id)); say.push(`town ${seed}, Y${y(shut)}: ${shut.note}, after ${wrong.length} late or lost`);
  }
  assert.ok(lates > 40, `${lates}`); assert.ok(people > 15, `${people} of them come down to somebody who was not there`); assert.ok(walked > 10); console.log(`# ${say.join('; ')}; ${people} times it was somebody who had gone or was ill`);
});

test('dinners at the union kitchen stop a year and a half after the works does, and start again when it does', () => {
  const back = (x: Town): boolean => { const l = x.history!('kitchen', { most: 2000 })!.pages, i = l.findIndex(e => e.kind === 'shut'); return i >= 0 && l.slice(i).some(e => e.kind === 'started' && e.t < x.now - YEAR) && x.place!('kitchen')!.use === 'used'; };
  const t = town(towns(1, 16, back)[0], 16), l = t.history!('kitchen', { most: 2000 })!.pages, shut = l.find(e => e.kind === 'shut')!, again = l.find(e => e.kind === 'started')!, closed = t.events({ kinds: ['closed'], limit: 99 }).filter(e => e.t < shut.t).sort((a, b) => a.t - b.t).at(-1)!; assert.ok(shut && again && again.t > shut.t); assert.ok(shut.t - closed.t >= 540 * DAY); assert.ok(shut.why.includes(closed.id));
  const noon = (at: number): number => { let d = dayOf(at); while (weekday(d * DAY) !== 2) d++; return t.present('kitchen', d * DAY + 750).length; }; assert.ok(noon(closed.t - 200 * DAY) > 5); assert.equal(noon(shut.t + 14 * DAY), 0); assert.ok(noon(again.t + 200 * DAY) > 2, `${noon(again.t + 200 * DAY)} in there`); assert.equal(t.place!('kitchen', shut.t + 60 * DAY)!.use, 'empty'); assert.equal(t.place!('kitchen')!.use, 'used');
  assert.ok(again.why.some(k => ['opened', 'hired'].includes(t.event(k)!.kind))); assert.deepEqual(faults(t), []);
});
