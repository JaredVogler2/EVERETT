// Forty-eight seats, six sailings and a launch, and what becomes of people when there are fewer, or none.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boardCount } from '../../tools/board-count.ts';
import { DAY, YEAR } from '../../src/core/clock.ts';
import type { Town } from '../../src/core/town/index.ts';
import type { TownCommand } from '../../src/core/town/types.ts';
import { clock, faults, id, must, never, town, wednesday, weekday, yard } from './kit.ts';

const PRIYA = id('priya'), anybody = (t: Town): number => t.living().find(p => t.person(p)!.age > 20)!, TOWN_SIDE = ['workshopRow', 'frontNorth', 'frontSouth', 'riseFoot', 'riseMid', 'marshRow'];
/** Grown up, in town, no car, and could start on Monday. */
const free = (t: Town, k = 0, before = t): number => t.living().filter(p => {
  const v = t.person(p)!;
  if (p <= 63 || v.age <= 24 || v.age >= 50 || v.car || v.job || !v.home || !TOWN_SIDE.includes(v.home.spot)) return false;
  const was = before === t ? v : before.person(p);
  return was && !was.car && !was.job && was.home?.id === v.home.id;
})[k];
const job = (who: number, start: number, end: number): TownCommand => ({ k: 'hire', who, firm: 'kitchen', role: 'kitchen hand', spot: 'kitchen', start, end, wage: 170000 });
/** The next so many ordinary weekdays, lived through. */
function* weekdays(t: Town, n: number): Generator<number> { for (let d = Math.floor(t.now / DAY) + 1; n > 0; d++) { if (weekday(d * DAY) > 4) continue; n--; t.advance(d * DAY + 1439); yield d * DAY; } }

test('nothing ever puts off with more people than seats, whatever there is to cross on', () => {
  const seats: Record<string, Set<number>> = {}; let rode = 0;
  for (const way of ['boats', 'call', 'none'] as const) { const t = town(7, 3); if (way !== 'boats') must(t, { k: 'crossing', way, nights: 7, by: anybody(t) }); if (way === 'boats') for (const x of t.sailings()) if (x.from === 'yardPierHead' && x.running === [990, 1180].includes(x.at)) must(t, { k: 'sailing', at: x.at, running: !x.running, by: anybody(t) });
    for (let d = 1; d < 11; d++) { const at = Math.floor(t.now / DAY) * DAY + DAY; t.advance(at + 1439); let last = -1; for (const r of t.runs(at)) { (seats[way] ??= new Set()).add(r.seats); assert.ok(r.riders >= 0 && r.riders <= r.seats, `${r.riders} on the ${clock(r.at)} from ${r.from}`); assert.ok(r.arrives > r.at); rode += r.riders; if (way === 'call' && r.seats === 6) { assert.ok(r.at >= last, 'there is one small boat'); last = r.arrives; } } }
  }
  assert.deepEqual([...seats.boats].sort((a, b) => a - b), [12, 30, 48]); assert.deepEqual([...seats.call].sort((a, b) => a - b), [6, 30]); assert.deepEqual([...seats.none], [30]); assert.ok(rode > 2000, `${rode} rides`);
});

test('the last seat goes to whoever was on the pier first, and by lot when that is two people', () => {
  let nights = 0, lower = 0, higher = 0; for (const seed of [7, 1]) {
  const t = town(seed), left = new Map<number, number>(); for (const at of [990, 1180]) must(t, { k: 'sailing', at, running: false, by: PRIYA }); let full = 0;
  for (const day of weekdays(t, 12)) {
    const boat = t.runs(day).find(r => r.at === 1090 && r.from === 'yardPierHead')!; if (!full) assert.deepEqual(t.clone().runs(day), t.runs(day)); if (boat.riders < 48) continue; nights++; full++;
    const there = t.present('yardPierHead', day + 1089, 999).filter(w => w.doing === 'waiting').map(w => ({ p: w.pid, on: t.whereabouts(w.pid, day + 1091).spot === 'ferry', came: t.day(w.pid, day).filter(x => x.doing === 'commuting' && x.until <= day + 1090).at(-1)?.until ?? 0 }));
    const on = there.filter(x => x.on), off = there.filter(x => !x.on); if (!off.length) continue; const last = Math.max(...on.map(x => x.came)); assert.ok(off.every(x => x.came >= last), `${clock(day + 1089)}: somebody who came later has a seat`);
    for (const x of off) { left.set(x.p, (left.get(x.p) ?? 0) + 1); if (x.came === last) for (const y of on) if (y.came === last) if (y.p < x.p) lower++; else higher++; }
    assert.equal(t.journeys(day).filter(j => j.why === 'no seat' && j.way === 'home').length > 0, true);
  }
  assert.ok(left.size > 20, `${left.size} different people have been left`); assert.ok(Math.max(...left.values()) < full, 'and nobody every night');
  }
  assert.ok(nights > 15, `${nights} nights with a full boat`); assert.ok(lower + higher > 25, `${lower + higher} ties`); const share = lower / (lower + higher); assert.ok(share > .25 && share < .75, `the lower number wins ${share}`);
});

test('a sailing fewer, and there are jobs you cannot have and jobs you cannot keep', () => {
  const t = town(7), some = [1, 2, 3, 4, 5, 6, 7, 8].map(k => free(t, k)); for (const q of some) must(t, job(q, 630, 1160)); t.advance(t.now + 21 * DAY); for (const q of some) assert.equal(t.person(q)!.job?.end, 1160, `${q} has started`);
  const before = t.clone(); must(t, { k: 'sailing', at: 1350, running: false, by: PRIYA }); const e = must(t, { k: 'sailing', at: 1180, running: false, by: PRIYA }).event;
  // Some households buy a car the minute the last sailing is cut. Compare
  // the same applicant on both timetables, still relying on the boat.
  const p = free(t, 0, before), late = job(p, 630, 1160);
  assert.ok(p); must(before, late);
  never(t, late, /could not get there and home again\. No boat fits those hours/); assert.equal(t.census().sailings, 5); assert.equal(t.sailings().find(x => x.at === 1180)!.running, false);
  const quits = t.events({ since: t.now, kinds: ['quit'] }).filter(x => x.why.includes(e)); assert.ok(quits.length > 0, 'somebody gives up their job over it'); for (const x of quits) assert.equal(x.note, 'no boat home any more');
  t.advance(t.now + 60 * DAY); const kept = some.filter(q => t.person(q)?.job?.end === 1160); for (const q of kept) assert.ok(t.person(q)!.car || yard(t.person(q)!.home!.spot), `${q} kept it, so they have a car or live over there now`); assert.ok(kept.length < some.length); for (const q of t.living()) { const v = t.person(q)!; if (v.job && v.home && !v.car && yard(v.job.spot) !== yard(v.home.spot) && v.job.end <= 1440) assert.ok(v.job.end <= 1090, `${q} finishes at ${clock(v.job.end)} on the other side`); }
  never(t, { k: 'sailing', at: 1180, running: false, by: PRIYA }, /There is no 7:40 as it is/); never(t, { k: 'sailing', at: 1000, running: true, by: PRIYA }, /No boat has ever left at that time/); must(t, { k: 'sailing', at: 1180, running: true, by: PRIYA }); must(t, late);
});

test('the census counts the departures changed on each board, including a whole service', () => {
  const t = town(7);
  const count = () => {
    const { cut, back } = boardCount(t.pack().logs.boats);
    assert.equal(7 - cut + back, t.census().sailings);
    return [cut, back];
  };
  assert.deepEqual(count(), [0, 0]);
  must(t, { k: 'sailing', at: 1180, running: false, by: PRIYA });
  assert.deepEqual(count(), [1, 0]);
  must(t, { k: 'crossing', way: 'call', nights: 4, by: PRIYA });
  assert.deepEqual(count(), [7, 0]);
  must(t, { k: 'crossing', way: 'bridge', by: PRIYA });
  assert.deepEqual(count(), [7, 0]);
  must(t, { k: 'crossing', way: 'boats', by: PRIYA });
  assert.deepEqual(count(), [7, 6]);
  must(t, { k: 'sailing', at: 1180, running: true, by: PRIYA });
  assert.deepEqual(count(), [7, 7]);
});

test('every November the county looks at the numbers, and what people have brought to the table changes its mind', () => {
  let differ = 0, held = 0; const said = new Set<string>();
  for (const seed of [1, 2, 3, 7]) {
    const t = town(seed); for (let y = 0; y < 3; y++) {
      const q = t.queue(1e6).find(x => x.what === 'november')!; assert.equal(weekday(q.t), 1); assert.equal(clock(q.t), '19:00'); assert.ok(q.t % YEAR >= 311 * DAY && q.t % YEAR < 318 * DAY, 'the second Tuesday'); t.advance(q.t - DAY); const with_ = t.clone(), brought = ([['counted', 240], ['left behind', 60], ['petition', 150]] as const).map(([crossing, n]) => must(with_, { k: 'evidence', crossing, n, by: PRIYA }).event);
      t.advance(q.t); with_.advance(q.t); const [a, b] = [t, with_].map(x => x.events({ since: q.t, kinds: ['review'] })); assert.equal(a.length, 1); assert.equal(b.length, 1); held++; assert.equal(a[0].spot, 'hall'); assert.ok(brought.every(e => b[0].why.includes(e)), 'and it says whose numbers they were'); said.add(a[0].note!.replace(/.*, /, ''));
      if (/to stop/.test(a[0].note!)) {
        if (!/to stop/.test(b[0].note!)) differ++;
        const was = t.census().sailings, copy = t.clone();
        const changes = t.queue(Infinity).filter(e => e.what === 'timetable' && !e.stale);
        assert.equal(changes.length, 1);
        const [change] = changes;
        assert.equal(change.who, a[0].id);
        assert.equal(weekday(change.t), 0, 'from a Monday in January');
        assert.ok(change.t % YEAR < 9 * DAY);
        copy.advance(change.t - 1);
        assert.equal(copy.census().sailings, was, 'tonight’s cancellations do not change the board');
        copy.advance(q.t + 80 * DAY);
        assert.equal(copy.census().sailings, was - 1);
        // A launch with no pilot may have put up a notice in the meantime.
        const boards = copy.events({ since: q.t, kinds: ['timetable'], limit: Infinity }).filter(e => e.t === change.t);
        assert.equal(boards.length, 1);
        const [board] = boards;
        assert.ok(board.why.includes(a[0].id));
        assert.equal(t.sailings().find(x => x.at === board.n)!.running, true);
        assert.equal(copy.sailings().find(x => x.at === board.n)!.running, false);
      }
    }
  }
  assert.equal(held, 12); assert.ok(differ > 0, 'a boat was kept that would have gone'); assert.ok(said.size > 1, [...said].join(' | '));
});

test('people who ride together or wait at the same school gate get to know each other, and nobody else does that day', () => {
  const t = town(7), ties = (): Map<number, Set<number>> => new Map(t.living().map(p => [p, new Set(t.person(p)!.ties.map(x => x.to))])); let met = 0, gate = 0; for (let k = 0; k < 9; k++) {
    while (!t.queue(Infinity).some(x => x.what === 'faces')) t.advance(t.queue(Infinity).find(x => x.what === 'sample')!.t); const at = t.queue(Infinity).find(x => x.what === 'faces')!.t, day = Math.floor(at / DAY) * DAY; t.advance(at - 1); const was = ties(); while (t.queue(1)[0].what !== 'faces') t.advance(at, 1); t.advance(at, 1); const now = ties(); t.advance(day + DAY - 1);
    for (const [p, l] of now) for (const q of l) { if (p > q || was.get(p)!.has(q)) continue; met++; const a = t.day(p, day).filter(x => x.doing === 'commuting' || x.doing === 'waiting'), b = t.day(q, day).filter(x => x.doing === 'commuting' || x.doing === 'waiting'), there = a.flatMap(x => b.filter(y => y.spot === x.spot && y.from < x.until && x.from < y.until).map(() => x.spot)); assert.ok(there.length, `${p} and ${q} were never in the same place on day ${day / DAY}`); if (there.includes('school')) gate++; }
  }
  assert.ok(met > 60, `${met} new pairs`); assert.ok(gate > 3, `${gate} at the school gate`);
});

test('a bridge, a small boat, a bus round or nothing new: each of them changes who can work where', () => {
  const start = town(7, 1), all = start.money().all, crew = (t: Town): number[] => t.living().filter(p => t.person(p)!.job?.firm === 'crossing'), had = crew(start), p = free(start), day = job(p, 540, 1080), dusk = job(p, 720, 1260), night = job(p, 180, 600), early = job(p, 480, 1020); assert.ok(had.length > 6);
  assert.equal(start.census().crossing, 'boats'); must(start.clone(), day); must(start.clone(), early); must(start.clone(), dusk); never(start, night, /No boat fits those hours/); never(start, { k: 'crossing', way: 'boats', by: PRIYA }, /The boats run already/);
  const yesterday = wednesday(start.now - 9 * DAY), some = start.living().filter((_, k) => k % 53 === 0), was = (t: Town): string => JSON.stringify(some.map(q => [500, 1085, 1100].map(m => { const w = t.whereabouts(q, yesterday + m); return [w.spot, w.doing, w.until]; }))), first = was(start);
  const after = (way: 'bridge' | 'call' | 'none', nights?: number): Town => {
    const t = start.clone(), e = must(t, { k: 'crossing', way, nights, by: PRIYA }).event, c = t.census(); assert.equal(c.crossing, way); assert.equal(c.sailings, 0); assert.ok(t.sailings().every(x => !x.running)); assert.equal(was(t), first, 'yesterday they still went by ferry');
    assert.deepEqual(crew(t), [], 'no ferry, no crew'); const paid = t.events({ since: t.now, kinds: ['letgo'] }); for (const q of had) assert.ok(paid.some(x => x.who[0] === q && x.why.includes(e)), `${q} is let go because of it`); never(t, { k: 'sailing', at: 490, running: true, by: PRIYA }, /No ferry runs any more/); never(t, { k: 'hire', who: p, firm: 'crossing', role: 'deckhand', spot: 'ferry', start: 480, end: 1000, wage: 180000 }, /no ferry to work on/); never(t, { k: 'crossing', way, nights, by: PRIYA }, /That is how it is now/); return t;
  };
  // Seven minutes on foot, at three in the morning if you like.
  const bridge = after('bridge'); for (const c of [day, dusk, early]) must(bridge.clone(), c); must(bridge, night); bridge.advance(bridge.now + 20 * DAY); const on = wednesday(bridge.now - 8 * DAY); assert.deepEqual(bridge.runs(on).filter(r => r.from === 'landing' || r.from === 'yardPierHead'), []); assert.equal(bridge.whereabouts(p, on + 200).spot, 'kitchen'); const walk = bridge.day(p, on).filter(x => x.doing === 'commuting'); assert.ok(walk.every(x => !['ferry', 'launch', 'bus'].includes(x.spot))); assert.ok(walk.some(x => x.spot === 'landing') && walk.some(x => x.spot === 'yardPierHead'));
  // Six seats, for whoever knocks. After eight only on the nights somebody has promised.
  const two = after('call', 2), seven = after('call', 7); must(two.clone(), day); never(two, dusk, /Nobody answers the boat that late/); never(two, night, /Nobody answers the boat that late/); must(seven.clone(), dusk); must(seven, night); const lit = new Set<number>();
  for (let k = 0; k < 28; k++) { const at = Math.floor(two.now / DAY) * DAY + DAY; two.advance(at + 1439); for (const r of two.runs(at)) if (r.seats === 6 && r.at >= 1200) lit.add(weekday(at)); } assert.ok(lit.size <= 2, `answered on ${[...lit]}`); must(two, { k: 'crossing', way: 'call', nights: 3, by: PRIYA });
  // One bus there and one bus back.
  const none = after('none'); must(none.clone(), early); never(none, day, /There is one bus a day/); never(none, dusk, /There is one bus a day/); none.advance(none.now + 20 * DAY); const round = none.runs(wednesday(none.now - 8 * DAY)).filter(r => r.arrives - r.at === 70); assert.deepEqual(round.map(r => [clock(r.at), clock(r.arrives), r.seats]), [['06:30', '07:40', 30], ['17:40', '18:50', 30]]); assert.ok(round.every(r => r.riders > 0));
  // The county leaves a bridge and a small boat alone. The ferry can be gone back to, with its crew.
  for (const t of [bridge, seven, none]) { t.advance(start.now + 2 * YEAR); assert.deepEqual(faults(t), []); assert.ok(Math.abs(t.money().all - all) < .01); const heard = t.events({ since: start.now, kinds: ['review'] }); if (t === none) assert.ok(heard.length > 0); else assert.deepEqual(heard, []); }
  const back = after('call', 4); back.advance(back.now + 100 * DAY); must(back, { k: 'crossing', way: 'boats', by: PRIYA }); assert.equal(back.census().crossing, 'boats'); assert.equal(back.census().sailings, start.census().sailings, 'the boats there were'); back.advance(back.now + 60 * DAY); const again = crew(back); assert.ok(again.filter(q => had.includes(q)).length > had.length / 2, `${again.length} of a crew of ${had.length}, ${again.filter(q => had.includes(q)).length} of them the same people`); assert.ok(back.runs(wednesday(back.now - 9 * DAY)).some(r => r.seats === 48 && r.riders > 10));
});
