// The launch, the ferry and the last bus still need somebody at the controls.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import type { SpotId } from '../../src/core/places.ts';
import { WAKE } from '../../src/core/town/codes.ts';
import { Town } from '../../src/core/town/index.ts';
import { R_HOURS } from '../../src/core/town/plan.ts';
import { FERRY_SEATS, LAUNCH_SEATS } from '../../src/core/town/travel.ts';
import { faults, id, must, never, small, town, weekday } from './kit.ts';

const jobs = (t: Town, spot: SpotId): number[] => t.living().filter(p => t.person(p)!.job?.spot === spot);
const visits = (t: Town) => t.queue(Infinity).filter(d => d.what === 'couple' && d.arg < 0 && !d.stale);

test('one handover at the landing, with both ends of every sailing and bus ride covered', () => {
  for (const t of [town(7), small(7)]) {
    const crew = new Map((['wheelhouse', 'launch', 'bus', 'ferry'] as const).map(spot => [spot, jobs(t, spot)]));
    const on = (spot: 'wheelhouse' | 'launch' | 'bus' | 'ferry', at: number) => crew.get(spot)!.filter(p => {
      const w = t.whereabouts(p, at); return w.spot === spot && w.doing === 'working';
    });
    for (const people of crew.values()) for (const p of people) {
      const j = t.person(p)!.job!; assert.ok(j.end - j.start <= 12 * 60, `${j.role} ${p} on duty all day`);
    }
    for (const day of [START, START + DAY]) for (const r of t.runs(day)) {
      const seats = r.seats, spot = seats === FERRY_SEATS ? 'wheelhouse' : seats === LAUNCH_SEATS ? 'launch' : 'bus';
      const leaving = on(spot, day + r.at), arriving = on(spot, day + r.arrives - 1);
      assert.ok(leaving.length > 0, `${spot} at ${r.at} on ${weekday(day)}`);
      assert.ok(leaving.some(p => arriving.includes(p)), 'somebody sees the trip through');
      if (spot !== 'bus') assert.equal(leaving.length, 1, 'one wheel');
      if (spot === 'wheelhouse') assert.ok(on('ferry', day + r.at).some(p => on('ferry', day + r.arrives - 1).includes(p)), 'deckhand');
    }
    const dawn = on('launch', START + 427);
    assert.equal(dawn.length, 1, 'the launch heard at seven minutes past seven');
    assert.deepEqual(on('launch', START + 839), dawn);
    assert.ok(!dawn.includes(id('bram')));
    for (const minute of [840, 918, 1096, 1350, 1365]) assert.deepEqual(on('launch', START + minute), [id('bram')]);
    assert.deepEqual(on('launch', START + 1380), []);
    assert.deepEqual(on('wheelhouse', START + 748), on('wheelhouse', START + 385));
    assert.deepEqual(on('wheelhouse', START + 750), [id('nell')]);
    assert.equal(t.whereabouts(id('nell'), START + 749).spot, 'landing');
  }
});

test('the morning vacancy stays open when a new pilot takes the afternoon watch', () => {
  const t = small(7), pilot = id('nell'), substitute = id('kit');
  const job = { k: 'hire', who: substitute, firm: 'crossing', role: 'pilot', spot: 'wheelhouse', start: 750, end: 1190, wage: 300_000 } as const;
  never(t, { ...job, start: 375 }, /Nobody works those hours/);
  never(t, { ...job, start: 600 }, /two people at the wheel/);
  const shorter = t.clone(), day = START + 4 * DAY;
  must(shorter, { ...job, start: 780 }); shorter.advance(day);
  assert.deepEqual(shorter.present('wheelhouse', day + 800).filter(w => w.doing === 'working').map(w => w.pid), [substitute], 'the spare does not double a shorter watch');
  const early = jobs(t, 'wheelhouse').find(p => t.person(p)!.job!.start === 375)!;
  const morningPost = t.pack().tables.people.cols.post[early];
  must(t, { k: 'quit', who: early });
  const hired = must(t, job);
  assert.equal(t.person(pilot)!.job, null);
  assert.ok(t.events({ who: pilot, kinds: ['letgo'] }).some(e => e.why.includes(hired.event)));
  assert.ok(t.queue(Infinity).some(d => d.what === 'hire' && d.who === morningPost && !d.stale));
  t.advance(START + 4 * DAY);
  assert.deepEqual(jobs(t, 'wheelhouse').filter(p => t.person(p)!.job!.start === 750), [substitute]);
  assert.deepEqual(faults(t), []);
});

test('a relief pilot takes a single watch, and if both are away the wheel stays empty', () => {
  const t = small(7), day = START + 4 * DAY;
  t.advance(day);
  const pilots = jobs(t, 'wheelhouse'), pilot = (start: number) => pilots.find(p => t.person(p)!.job!.start === start)!;
  const early = pilot(375), spare = pilot(470);
  const on = (town: Town, at: number) => town.present('wheelhouse', day + at).filter(w => w.doing === 'working').map(w => w.pid);
  assert.deepEqual(on(t, 400), [early]);
  const absent = (who: number) => must(t, { k: 'absent', who, at: 'station', until: day + DAY });
  absent(early);
  const before = t.digest();
  assert.deepEqual(on(t, 400), [spare]); assert.deepEqual(on(t, 749), [spare]); assert.deepEqual(on(t, 750), [id('nell')]);
  assert.match(t.whereabouts(spare, day + 400).note!, /standing in/);
  assert.equal(t.day(spare, day).filter(s => s.doing === 'working').length, 1);
  assert.equal(t.digest(), before);
  const after = Town.unpack(t.pack()); after.advance(day + 60 * DAY);
  assert.deepEqual(on(after, 400), [spare], 'the pilot on duty then, even after two months of changes');
  absent(spare);
  assert.deepEqual(on(t, 400), []);
  assert.deepEqual(on(t, 750), [id('nell')], 'the afternoon pilot does not work both watches');
});

test('a bridge does not acquire a ferry crew at the next quarterly review', () => {
  const t = small(7);
  must(t, { k: 'crossing', by: id('priya'), way: 'bridge' });
  t.advance(START + YEAR);
  assert.deepEqual(t.living().filter(p => t.person(p)!.job?.firm === 'crossing'), []);
  assert.deepEqual(faults(t), []);
});

test('the pilot who stayed till eleven cannot stand in at six next morning', () => {
  const t = small(7), monday = START + 3 * DAY, tuesday = monday + DAY;
  t.advance(monday);
  const pilots = jobs(t, 'wheelhouse'), early = pilots.find(p => t.person(p)!.job!.start === 375)!, spare = pilots.find(p => t.person(p)!.job!.start === 470)!;
  must(t, { k: 'absent', who: id('bram'), at: 'station', until: tuesday });
  t.advance(tuesday);
  must(t, { k: 'absent', who: early, at: 'station', until: tuesday + DAY });
  const check = (town: Town): void => {
    assert.deepEqual(town.present('wheelhouse', tuesday + 400).filter(w => w.doing === 'working'), []);
    const stood = town.whereabouts(spare, monday + 1320);
    assert.equal(stood.spot, 'launch'); assert.equal(stood.until, monday + 1380);
    assert.match(stood.note!, /standing in/);
  };
  check(t);
  const later = Town.unpack(t.pack()); later.advance(tuesday + 60 * DAY); check(later);
});

test('both partners have one Saturday in the diary, even through birthdays and a failed search', () => {
  const t = small(7, 2), dates = visits(t), pairs = new Set<number>();
  for (const { who: p, arg, t: at } of dates) {
    const q = -arg;
    assert.equal(weekday(at), 5);
    assert.ok(!pairs.has(p) && !pairs.has(q)); pairs.add(p); pairs.add(q);
    assert.deepEqual(t.plate(p)!.lookingTogether, { t: at, with: q });
    assert.deepEqual(t.plate(q)!.lookingTogether, { t: at, with: p });
  }
  // Both live with other adults. They need their own place, so take the
  // empty houses out of reach just before the appointment.
  const pick = dates.find(d => [d.who, -d.arg].every(p => t.person(p)!.household.some(q => p !== q && t.person(q)!.age >= 18)));
  assert.ok(pick);
  const p = pick.who, q = -pick.arg;
  t.advance(pick.t - 1);
  assert.equal(t.plate(p)!.lookingTogether!.t, pick.t);
  const tenant = t.living().find(person => {
    const v = t.person(person)!;
    return person > 63 && v.household.length === 1 && v.home!.spot === 'station';
  });
  assert.ok(tenant);
  must(t, { k: 'leave', who: tenant });
  const atRent = (rent: number): Town => {
    const packed = t.pack();
    for (const h of t.homes({ vacant: true })) packed.tables.homes.cols.rent[h.id] = rent;
    const copy = Town.unpack(packed); copy.advance(pick.t); return copy;
  };
  const dear = atRent(5_000_000), affordable = atRent(30_000);
  assert.equal(affordable.person(p)!.home!.id, affordable.person(q)!.home!.id);
  assert.equal(affordable.plate(q)!.lookingTogether, undefined);
  assert.notEqual(dear.person(p)!.home!.id, dear.person(q)!.home!.id);
  const next = dear.plate(p)!.lookingTogether!;
  assert.equal(next.with, q);
  assert.equal(Math.floor(next.t / DAY) - Math.floor(pick.t / DAY), 70);
  assert.deepEqual(dear.plate(q)!.lookingTogether, { t: next.t, with: p });
  const left = dear.clone();
  must(left, { k: 'leave', who: q });
  assert.equal(left.plate(p)!.lookingTogether, undefined);
  const saved = Town.unpack(dear.pack());
  while (!saved.advance(next.t, 500)) { /* resumable */ }
  dear.advance(next.t); assert.equal(saved.digest(), dear.digest());
  assert.deepEqual(faults(affordable), []); assert.deepEqual(faults(dear), []); assert.deepEqual(faults(left), []);
});

test('a former colleague stays in memory without being put back on the payroll', () => {
  const t = small(7);
  const p = t.living().find(p => p > 63 && t.person(p)!.ties.some(x => x.kind === 'colleague'))!;
  const tie = t.person(p)!.ties.find(x => x.kind === 'colleague')!;
  must(t, { k: 'retire', who: p });
  const after = t.person(p)!.ties.find(x => x.to === tie.to);
  assert.deepEqual(after, { ...tie, kind: 'acquaintance', former: 'colleague' });
});

test('an older diary keeps the original day at the helm, and changes watches only once', () => {
  const t = small(7); t.advance(START + DAY);
  const original = t.pack(), bram = id('bram'), P = original.tables.people.cols, J = original.tables.posts.cols;
  // Recreate the old hours in both the post and Bram's dated routine.
  delete original.plain.relief;
  const post = P.post[bram], row = P.row[bram] * 12 + R_HOURS;
  J.start[post] = 600; J.end[post] = 1410;
  original.logs.days[row] = (original.logs.days[row] & ~0x7fffff) | 600 | 1410 << 11;
  const old = Town.unpack(original), digest = old.digest(), other = Town.unpack(old.pack());
  assert.equal(other.digest(), digest);
  assert.equal(old.person(bram)!.job!.start, 600);
  const then = old.now - DAY + 630, previous = old.whereabouts(bram, then);
  assert.equal(previous.spot, 'launch');
  old.advance(old.now + 1);
  assert.equal(old.person(bram)!.job!.start, 840);
  assert.deepEqual(old.whereabouts(bram, then), previous);
  const saved = Town.unpack(old.pack()), to = old.now + DAY * 90;
  saved.advance(to); other.advance(to);
  assert.equal(saved.digest(), other.digest());
  assert.deepEqual(faults(saved), []);
});

test('an old duplicate house search is dropped and a forgotten one is put back', () => {
  const t = small(7, 2), [first, second] = visits(t), packed = t.pack();
  delete packed.plain.relief;
  const diary = packed.diary, rows = diary.rows, old = new Int32Array(rows.length + 7);
  old.set(rows);
  for (let i = 0; i < rows.length; i += 7) {
    if (rows[i + 1] !== WAKE.couple || rows[i + 3] !== second.arg || rows[i + 2] !== second.who) continue;
    old[i + 4] = -1;
  }
  const q = -first.arg;
  old.set([(first.t + 35 * DAY) * 16, WAKE.couple, q, -first.who, packed.tables.people.cols.rHeart[q], q, ++diary.count], rows.length);
  diary.rows = old;
  const legacy = Town.unpack(packed);
  assert.equal(legacy.plate(second.who)!.lookingTogether, undefined);
  legacy.advance(legacy.now + 1);
  assert.equal(visits(legacy).length, visits(t).length);
  assert.deepEqual(legacy.plate(q)!.lookingTogether, { t: first.t, with: first.who });
  assert.equal(legacy.plate(second.who)!.lookingTogether!.with, -second.arg);
});
