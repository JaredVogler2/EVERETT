import test from 'node:test';
import assert from 'node:assert/strict';
import { create, choose, read } from '../study/crossing.mjs';
import { plan } from '../study/hangar.mjs';
import { EIGHT, EVENING, evening, eveningWorld, KIT, JO, SIX_PM, ARI, SIX, homeWalk } from '../src/core/evening.ts';
import { inherit, PLANS, shift } from '../src/core/shift.ts';
import { because, transit, type TransitWorld } from '../src/core/transit.ts';

const study = (c: (typeof EIGHT)[number]) => [c.pilot, c.runner, c.driver].reduce(choose, create());
const BENCH = { freight: 'kitCargo', show: 'kitShow', workshop: 'coach' } as const;

test('the eight evenings agree with the study, minute for minute', () => {
  for (const c of EIGHT) {
    const was = read(study(c)), now = evening(c);
    assert.equal(now.ferryLeft - SIX_PM, was.ferryLeavesAt); assert.equal(now.ferryIn - SIX_PM, was.ferryAt); assert.equal(now.late, was.late);
    assert.equal(now.crossed, was.tokenTo === 'Kit' ? KIT : JO); assert.equal(now.ride, was.ride); assert.equal(now.crossedAt - SIX_PM, was.rideAt);
    assert.equal(now.story, was.kitOnTime); assert.equal(now.club, was.joOnTime);
    assert.equal(now.busLeft - SIX_PM, was.busAt); assert.equal(now.stationAt - SIX_PM, was.stationAt); assert.equal(now.busCount, was.busCount);
    assert.equal(now.six, was.transfers); assert.equal(now.ari, was.ariAboard); assert.equal(now.three, was.trainMade);
  }
});
test('all 144 study histories survive the move', () => {
  let n = 0;
  for (const c of EIGHT) for (const p of PLANS) {
    const was = plan(study(c), [p.first, BENCH[p.bench], p.until]), now = shift(inherit(evening(c)), p); n++;
    assert.deepEqual([now.freightAt, now.showAt, now.workshopAt, now.freightReleased, now.showReleased, now.freightOnTime, now.showOnTime, now.workshopDone, now.trained, now.atFair, now.leaveBy],
      [was.freightAt, was.showAt, was.workshopAt, was.freightReleased, was.showReleased, was.freightOnTime, was.showOnTime, was.workshopDone, was.trained, was.atFlight, was.homeBy]);
  }
  assert.equal(n, 144);
});
test('home and the hall are a minute from the landing on foot', () => { assert.deepEqual(homeWalk(), { room: 1, hall: 1, bus: 0 }); });
test('the crossing time alone changes who gets the bus', () => {
  const c = { pilot: 'sail', runner: 'keep', driver: 'leave' } as const;
  assert.equal(evening(c).six, 6);
  assert.equal(evening(c, { ...EVENING, ferryMinutes: 10 }).six, 6);
  assert.equal(evening(c, { ...EVENING, ferryMinutes: 11 }).six, 0);
  assert.equal(evening(c, { ...EVENING, weather: 2 }).six, 0);
});
test('a boat missed by a minute is missed', () => {
  const c = { pilot: 'wait', runner: 'keep', driver: 'hold' } as const;
  assert.equal(evening(c).ride, 'ferry');
  const late = evening(c, { ...EVENING, runnersAt: 15 });
  assert.equal(late.ride, 'launch'); assert.equal(late.story, false);
  assert.ok(late.record.happenings.some(h => h.kind === 'missed' && h.who[0] === KIT && h.carrier === 'ferry'));
  const later = evening(c, { ...EVENING, runnersAt: 17 });
  assert.equal(later.ride, 'none'); assert.deepEqual(later.stayed, [KIT, JO]);
});
test('Ari misses the bus by a minute and makes it by a minute', () => {
  const c = { pilot: 'sail', runner: 'keep', driver: 'hold' } as const;
  assert.equal(evening(c, { ...EVENING, ariAt: 23 }).ari, true); assert.equal(evening(c, { ...EVENING, ariAt: 24 }).ari, false);
});
test('two people reach the last berth in the same minute and neither always wins', () => {
  let kit = 0; const n = 400;
  for (let seed = 1; seed <= n; seed++) {
    const w = eveningWorld({ pilot: 'wait', runner: 'keep', driver: 'leave' }, EVENING, seed);
    for (const p of w.travellers) if (p.pid === KIT || p.pid === JO) p.fares = 1;
    const r = transit(w), f = r.left.get('ferry')!;
    assert.equal(f.riders.length, 7); assert.equal(f.leftBehind.length, 1);
    if (f.riders.includes(KIT)) kit++;
  }
  assert.ok(kit > n * .42 && kit < n * .58, 'share of wins ' + kit / n);
});
test('no seat is ever sold twice', () => {
  for (const seats of [6, 7, 8]) for (const busSeats of [3, 4, 9, 10]) for (const c of EIGHT) {
    const e = evening(c, { ...EVENING, ferrySeats: seats, busSeats });
    for (const [id, l] of e.record.left) { const cap = id === 'ferry' ? seats : id === 'bus' ? busSeats : id === 'launch' ? 1 : 400; assert.ok(l.riders.length <= cap); assert.equal(new Set(l.riders).size, l.riders.length); }
  }
});
test('storage order does not matter', () => {
  for (const c of EIGHT) {
    const a = eveningWorld(c), b = eveningWorld(c); b.carriers.reverse(); b.travellers.reverse(); b.promises.reverse();
    const pick = (w: TransitWorld) => { const r = transit(w); return [...r.where].sort((x, y) => x[0] - y[0]).map(([p, v]) => [p, v.spot, v.at]); };
    assert.deepEqual(pick(a), pick(b));
  }
});
test('every happening knows its causes and causes come first', () => {
  for (const c of EIGHT) {
    const { record } = evening(c);
    for (const h of record.happenings) for (const w of h.why) assert.ok(record.happenings[w].t <= h.t, 'cause after effect');
    const ari = record.happenings.find(h => h.who.includes(ARI) && (h.kind === 'board' || h.kind === 'missed'));
    assert.ok(ari, 'Ari either boards or misses it');
    const six = record.happenings.find(h => h.kind === 'missed' && SIX.includes(h.who[0]));
    if (six) assert.ok(because(record, six.id).some(h => h.kind === 'depart' && h.carrier === 'ferry'), 'the ferry leaving late is in the chain');
  }
});
test('an empty route runs, and nonsense is refused', () => {
  const none = transit({ seed: 1, start: 0, promises: [], travellers: [], carriers: [{ id: 'ferry', from: 'yardPierHead', to: 'landing', ready: 5, leaves: 5, minutes: 9, seats: 7, aboard: [], fare: true }] });
  assert.equal(none.left.get('ferry')!.riders.length, 0);
  const w = eveningWorld(EIGHT[0]);
  assert.throws(() => transit({ ...w, carriers: w.carriers.map(c => c.id === 'ferry' ? { ...c, leaves: c.ready - 1 } : c) }), /before it is ready/);
  assert.throws(() => transit({ ...w, carriers: w.carriers.map(c => c.id === 'bus' ? { ...c, seats: 2 } : c) }), /more people than seats/);
  assert.throws(() => transit({ ...w, carriers: w.carriers.map(c => c.id === 'bus' ? { ...c, minutes: 9.5 } : c) }), /whole minutes/);
});
