// Where somebody was last Tuesday, and whether everybody who was there says the same.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import { SPOTS, type SpotId } from '../../src/core/places.ts';
import type { Town } from '../../src/core/town/index.ts';
import { clock, must, town, wednesday, weekday } from './kit.ts';

/** Thirty people from all over the list. */
const thirty = (t: Town): number[] => { const l = t.living(); return Array.from({ length: 30 }, (_, k) => l[Math.floor(k * l.length / 30) + 3]); };
const told = (t: Town, who: readonly number[], at: number): string => JSON.stringify([0, 311, 487, 540, 764, 1093, 1171, 1290].map(m => who.map(p => { const w = t.whereabouts(p, at + m); return [p, w.spot, w.doing, w.since, w.until, w.expectedBy, w.note, w.with]; })));

test('yesterday and a year ago stay as they were, whatever happens to people afterwards', () => {
  const t = town(7, 3), now = t.now, who = thirty(t), yesterday = Math.floor(now / DAY) * DAY - DAY, year = yesterday - YEAR, first = told(t, who, yesterday), then = told(t, who, year), whole = who.map(p => JSON.stringify(t.day(p, yesterday)));
  // Everybody asked about has a different life by tonight.
  let moved = 0; for (const p of who) {
    if (t.person(p)!.age < 16) continue; if (t.person(p)!.job) must(t, { k: 'quit', who: p }); const r = t.tell({ k: 'hire', who: p, firm: 'grocer', role: 'shop assistant', spot: 'grocer', start: 600, end: 1080, wage: 160000 }); if (r.ok) moved++;
  }
  assert.ok(moved > 10, `${moved} of them have a new job`); must(t, { k: 'crossing', way: 'none', by: t.living()[9] }); must(t, { k: 'die', who: who[4], spot: 'landing' }); must(t, { k: 'leave', who: who[11] });
  assert.equal(told(t, who, yesterday), first); assert.equal(told(t, who, year), then);
  t.advance(now + 2 * YEAR); assert.equal(told(t, who, yesterday), first); assert.equal(told(t, who, year), then); assert.deepEqual(who.map(p => JSON.stringify(t.day(p, yesterday))), whole);
  const day = wednesday(now + 14 * DAY), at = who.filter(p => t.person(p)!.job?.role === 'shop assistant' && t.whereabouts(p, day + 700).doing === 'working'); assert.ok(at.length > 0, 'and the new job is real, afterwards');
});

test('everybody is in one place for every minute of the day, and the room agrees with the person', () => {
  const t = town(7, 3), day = wednesday(t.now - 30 * DAY); for (const p of thirty(t)) {
    const l = t.day(p, day); assert.equal(l[0].from, day); assert.equal(l.at(-1)!.until, day + DAY); l.forEach((x, i) => { assert.ok(x.until > x.from); if (i) assert.equal(x.from, l[i - 1].until); });
    for (const x of l.filter((_, i) => i % 4 === 0)) { const w = t.whereabouts(p, x.from); assert.equal(w.spot, x.spot); assert.equal(w.doing, x.doing); assert.ok(w.since <= x.from && w.until > x.from); }
  }
  for (const [spot, m] of [['landing', 1099], ['hall', 960], ['kitchen', 750], ['floor', 700], ['school', 600]] as const) { const l = t.present(spot, day + m, 999); assert.ok(l.length > 2, `${l.length} at the ${spot}`); for (const w of l.slice(0, 12)) { const own = t.whereabouts(w.pid, day + m); assert.equal(own.spot, spot); assert.equal(own.doing, w.doing); assert.ok(!own.with.includes(w.pid)); for (const q of own.with) assert.equal(t.whereabouts(q, day + m).spot, spot); } assert.ok(t.present(spot, day + m, 2).length <= 2); }
  // Tomorrow can be asked about too, and next month, and somebody who is not born yet cannot.
  const soon = t.whereabouts(thirty(t)[5], t.now + 30 * DAY); assert.notEqual(soon.doing, 'gone'); assert.equal(t.whereabouts(39, t.now).doing, 'gone'); assert.equal(t.whereabouts(-4, t.now).doing, 'gone');
});

test('nobody gets anywhere without going there, and over the water only by what crosses it', () => {
  const over = new Set(['ferry', 'launch', 'bus', 'wheelhouse']), banks = new Set(['yardPierHead', 'yardPierRoot', 'crossing', 'gate', 'court', 'hangarDoor', 'floor', 'bayFour', 'office', 'catwalk', 'kitchen', 'scrap', 'slip']); let crossed = 0;
  for (const way of ['boats', 'call', 'none'] as const) {
    const t = town(7, 3); if (way !== 'boats') must(t, { k: 'crossing', way, nights: 5, by: t.living()[9] }); t.advance(t.now + 40 * DAY); const day = wednesday(t.now - 9 * DAY);
    for (const p of t.living()) { if (p % 4) continue; const l = t.day(p, day); for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; if (a.spot === b.spot || over.has(a.spot) || over.has(b.spot) || banks.has(a.spot) === banks.has(b.spot)) continue; assert.ok(/long way around/.test(a.note ?? '') || a.until - a.from >= 40, `${way}: ${p} is at ${a.spot} and then at ${b.spot} at ${clock(b.from)}`); } if (l.some(x => over.has(x.spot) && x.doing === 'commuting' && x.spot !== 'bus')) crossed++; }
  }
  assert.ok(crossed > 20, `${crossed} people crossed`);
});

test('the small ones are taken to school and fetched, and the journal, the parent and the child tell the same story', () => {
  const t = town(7, 3); let day = wednesday(START + 2 * YEAR + 20 * DAY); while (!t.present('school', day + 600, 999).length) day += 7 * DAY;
  const gate = t.present('school', day + 912, 999), grown = gate.filter(w => w.note === 'the school gate' && t.person(w.pid)!.age > 17), small = gate.filter(w => w.doing === 'waiting' && t.person(w.pid)!.born > day - 9 * YEAR); assert.ok(grown.length > 60, `${grown.length} grown-ups at the gate`); assert.ok(small.length > 100);
  let home = 0; for (const w of small) { const who = w.expectedBy; if (!grown.some(g => g.pid === who)) continue; const indoors = (p: number) => t.day(p, day).find(x => x.from > day + 912 && (x.doing === 'home' || x.doing === 'caring')), l = indoors(w.pid), g = indoors(who); if (l && g) { home++; assert.equal(l.from, g.from, `${who} and ${w.pid} walk home together`); assert.equal(l.spot, g.spot); } } assert.ok(home > 50, `${home} went home together`);
  let left = 0, others = 0; for (const seed of [1, 2, 7]) {
    const x = town(seed, 3); for (const e of x.events({ kinds: ['late'] })) {
      if (!/fetch them|collect them/.test(e.note ?? '')) continue; const kid = e.who.at(-1)!, cause = x.event(e.why[0])!, came = e.who.length > 2 ? e.who[1] : e.who[0]; if (e.who.length > 2) others++; left++;
      assert.equal(cause.kind, 'missed'); assert.equal(cause.who[0], e.who[0]); assert.ok(cause.t < e.t); assert.equal(e.spot, 'hall'); assert.notEqual(cause.spot, 'hall', 'a boat missed in one place is felt in another');
      const w = x.whereabouts(kid, e.t - 1); assert.equal(w.spot, 'hall'); assert.equal(w.doing, 'waiting'); assert.equal(w.note, 'nobody has come yet'); if (e.t % DAY === 20 * 60 + 30 && x.whereabouts(came, e.t - 1).spot !== 'hall') { assert.equal(e.note, 'nobody to collect them'); assert.equal(x.whereabouts(kid, e.t + 40).spot, x.person(kid)!.home!.spot, 'somebody walks them home at half past eight'); } else assert.equal(x.whereabouts(came, e.t - 1).spot, 'hall', 'and there they are at last'); assert.ok(weekday(e.t) < 5); assert.ok(x.person(kid)!.born > e.t - 10 * YEAR);
    }
  }
  assert.ok(left > 8, `${left} children were left waiting, ${others} fetched by somebody else`);
});

test('before supper people are out of doors, more of them on a Saturday, and home again before anybody comes to see them', () => {
  // Once, at half past five on a Saturday, nine people in two thousand were anywhere but at home.
  for (const seed of [1, 7]) {
    const t = town(seed, 1), wed = wednesday(t.now - 20 * DAY), out = (day: number, m: number): { pid: number; spot: string; note?: string }[] => (Object.keys(SPOTS) as SpotId[]).flatMap(s => t.present(s, day + m, Infinity)).filter(w => w.doing === 'out'), all = t.living().length;
    const share = (day: number, m: number): number => out(day, m).length / all, sat = wed + 3 * DAY; for (const [day, m, lo, hi] of [[wed, 1050, .04, .2], [sat, 930, .05, .3], [sat, 1050, .05, .3], [sat + DAY, 1060, .03, .3], [wed, 60, 0, .01]] as const) assert.ok(share(day, m) >= lo && share(day, m) <= hi, `town ${seed}, ${clock(day + m)} on day ${weekday(day)} of the week: ${(share(day, m) * 100).toFixed(1)}% are out`);
    const about = out(sat, 1050); assert.ok(new Set(about.map(w => w.spot)).size > 8, 'not all in one place'); assert.ok(about.every(w => w.note), 'and they can say what they are doing there');
    // Nobody small is left by themselves for it, and a guest finds somebody in.
    let guests = 0; for (const s of Object.keys(SPOTS) as SpotId[]) for (const w of t.present(s, sat + 1140, Infinity)) if (w.doing === 'visiting') for (const l of [t.day(w.pid, sat)]) { const x = l.find(x => x.doing === 'visiting' && x.until > sat + 1140)!; if (!x.expectedBy) continue; guests++; assert.equal(t.whereabouts(x.expectedBy, x.from + 1).spot, w.spot, `${w.pid} knocks, and ${x.expectedBy} is out`); }
    assert.ok(guests > 5, `${guests} guests`);
  }
});
