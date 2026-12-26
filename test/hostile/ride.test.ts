// One evening's agreement about a ride home, worked out again by somebody who
// has not seen how the game does it. Nothing here is reckoned with a formula
// where it can be counted: a chance of 640 in 1000 is a thousand evenings, 640 of
// which go one way, and the cost of an answer is what those thousand come to.
//
// The game rounds down to whole cents in up to nine places on the way to one
// figure, so two figures agree when they are within nine cents. Two answers that
// close to each other are as good as each other, and either will do.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, dayOf } from '../../src/core/clock.ts';
import { advance, agree, answerAsk, closeTill, estimate, evening, fill, honour, open, propose, respond, settle, stance, usual, willing } from '../../src/core/bargain/ride.ts';
import type { Answer, Ask, Boss, Claim, Cover, Deal, Evidence, History, Offer, Temper, Till, Whose, Worker } from '../../src/core/bargain/ride.ts';
import { dice } from './kit.ts';

const ODD = 9, BEYOND = Infinity, HOLLIS = 14, DELL = 12, KIT = 3, day = dayOf(START), at = (hour: number, minute = 0, days = 0): number => (day + days) * DAY + hour * 60 + minute;

// ---- the second opinion. Minutes and prices are from the timetable and the rules as they are written down.
const FERRY = 18 * 60 + 10, TO_THE_PIER = 1, CROSSING = 9, UP = 1, LAUNCH_COMES = 6, LAUNCH = 16, COATS = 4500;
/** How far one thing is believed, from everything known of somebody: their own nature is worth two and a half evenings, and an old evening is worth less. */
function trust(who: Temper, knows: History, about: number, t: number): number {
  const nature = Math.min(800, Math.max(250, 540 + 25 * (who[2] - 5) - 25 * (who[3] - 5))); let weight = 2500, kept = 2500 * nature / 1000;
  for (const e of knows) {
    if (e.about !== about) continue; const days = Math.max(0, dayOf(t) - dayOf(e.t)), half = e.kept ? 365 : 3 * 365, size = Math.min(3600, Math.max(1200, e.cents)) / 2400;
    let w = e.sure * size * half / (half + days); if (e.kept) kept += w; else { w *= (20 + who[1]) / 10; if (e.cents > 0 && e.mended >= e.cents) w *= 1 - Math.min(750, 250 * e.mended / e.cents) / 1000; } weight += w;
  }
  return 1000 * kept / weight;
}
interface Way2 { answer: Answer; what: string; cost: number }
/** Every answer there is and what it comes to, by living a thousand of each. */
function count(me: Worker, knows: History, o: Offer): Way2[] {
  const now = o.t % DAY, midnight = o.t - now, leaving = now + TO_THE_PIER <= FERRY, slack = FERRY - TO_THE_PIER - now, home = midnight + FERRY + CROSSING + UP, ridden = o.until + TO_THE_PIER + LAUNCH_COMES + LAUNCH + UP, own = me.purse >= o.fare;
  const alone = own ? ridden + 15 : midnight + DAY + 7 * 60, needs = me.need && leaving && home <= me.need.by ? me.need : null;
  // What one evening costs, given when they get in and what they paid on the way.
  const price = (minutes: number): number => me.hour * Math.max(0, minutes - home) / 60, missed = (t: number): number => needs && t > needs.by ? needs.cost ?? BEYOND : 0;
  const ride = price(ridden) - o.pay + missed(ridden), stranded = (own ? price(alone) + o.fare : price(ridden) + COATS) - o.pay + missed(alone);
  let faith = trust(me.temper, knows, o.boss, o.t); if (o.posted) faith *= .75; if (o.shown !== undefined) faith = o.shown < o.fare ? faith / 3 : o.shown >= 2 * o.fare ? faith + (1000 - faith) / 4 : faith; if (o.asked) faith /= 2; if (o.cover === 'none') faith = 0; if (o.cover === 'voucher') faith = 1000;
  const believe = o.cover === 'none' ? trustless(me, knows, o) : faith, thousand = (yes: number, a: number, b: number): number => { let n = 0; for (let i = 0; i < 1000; i++) n += i < yes ? a : b; return n / 1000; };
  const hurt = o.cover === 'promise' ? 300 + 180 * me.temper[1] : 0, out: Way2[] = [{ answer: 'stay', what: 'stay', cost: mean(faith, ride, stranded + hurt) }];
  if (leaving) out.push({ answer: 'leave', what: 'leave', cost: 120 + 30 * (me.temper[0] + me.temper[3]) + 12 * me.temper[2] * o.matters + missed(home) });
  if (slack >= 4 || me.temper[4] > 6 || !leaving) for (const w of me.ways ?? []) { const there = o.until + TO_THE_PIER + w.minutes; out.push({ answer: 'other', what: w.what, cost: w.cents + thousand(w.sure, price(there) - o.pay + missed(there), stranded) }); }
  const instead = out.filter(x => x.answer !== 'stay').sort((a, b) => a.cost - b.cost)[0];
  if (o.cover !== 'voucher' && !o.asked && slack >= 2 && instead) { const yes = o.shown !== undefined ? (o.shown < o.fare ? 0 : 850) : 250 + believe / 2; out.push({ answer: 'ask', what: 'ask', cost: 60 + 20 * me.temper[1] + 15 * me.temper[2] + mean(yes, ride, instead.cost) }); }
  return out;
}
/** Nothing was promised, and they still have an idea of what would happen if they asked. */
function trustless(me: Worker, knows: History, o: Offer): number { let f = trust(me.temper, knows, o.boss, o.t); if (o.posted) f *= .75; if (o.shown !== undefined) f = o.shown < o.fare ? f / 3 : o.shown >= 2 * o.fare ? f + (1000 - f) / 4 : f; return o.asked ? f / 2 : f; }
/** Between two whole numbers of evenings in a thousand, the part in between. */
const mean = (yes: number, a: number, b: number): number => yes <= 0 ? b : yes >= 1000 ? a : (yes * a + (1000 - yes) * b) / 1000;
/** The least that has to be gone without, taking the claims one at a time: paid, or not. */
const without = (claims: readonly Claim[], cents: number, i = 0): number => i === claims.length ? 0 : Math.min(claims[i].cost + without(claims, cents, i + 1), claims[i].cents <= cents ? without(claims, cents - claims[i].cents, i + 1) : BEYOND);

// ---- somebody nobody wrote
const TEMPER = (d: (n: number) => number): Temper => [d(10), d(10), d(10), d(10), d(10)];
function anybody(k: number): { me: Worker; boss: Boss; ask: Ask; knows: History; mine: History; seen: History; till: Till; d: (n: number) => number } {
  const d = dice('a ride', k), t = at(d(8) ? 16 + d(2) : 18, d(60)), minute = d(3) ? t : at(18, 5 + d(6)), until = minute + 60 + d(240), fare = 1200 + d(3000), worker = 100 + d(50);
  const past = (about: number, who: number): History => Array.from({ length: d(5) }, (_, i): Evidence => { const kept = d(3) > 0, sure = 60 + d(941), cents = 600 + d(4000); return { root: 1000 + i, about, cents, mended: kept || d(3) ? 0 : cents * d(5), t: at(20, 0, -1 - d(1500)), cover: (['none', 'promise', 'voucher'] as const)[d(3)], how: 'self', eyes: [{ who, from: who, hops: 0, kept, sure }], kept, sure }; });
  const me: Worker = { pid: worker, temper: TEMPER(d), purse: d(8000), hour: 600 + d(2500), ...(d(3) ? {} : { need: { what: 'something', by: minute + d(300), cost: d(3) ? d(20000) : null } }), ...(d(2) ? {} : { ways: Array.from({ length: 1 + d(2) }, (_, i) => ({ what: 'way ' + i, cents: d(2000), minutes: 20 + d(90), sure: d(1001) })) }) };
  const boss: Boss = { pid: HOLLIS, temper: TEMPER(d), purse: d(9000), late: 1000 + d(30000), again: d(2500) }, claims = Array.from({ length: d(5) }, (_, i): Claim => ({ id: 500 + i, who: 1, what: 'bill ' + i, cents: 300 + d(6000), by: until + DAY, cost: 200 + d(30000) }));
  return { me, boss, ask: { id: 1 + d(1e6), t: minute, boss: HOLLIS, worker, until, pay: d(9000), fare, matters: d(10), ...(d(6) ? {} : { posted: true }) }, knows: past(HOLLIS, worker), mine: past(HOLLIS, HOLLIS), seen: past(worker, HOLLIS), till: fill(minute, d(12000), claims), d };
}

test('what one agreement comes to, counted out a thousand evenings at a time', () => {
  let close = 0, beyond = 0; const said: Record<string, number> = {}; let n = 0;
  for (let k = 0; k < 12000; k++) {
    const { me, ask, knows, d } = anybody(k), o: Offer = { ...ask, cover: (['none', 'promise', 'voucher'] as const)[d(3)], ...(d(4) ? {} : { shown: d(7000) }), ...(d(5) ? {} : { asked: true }) }, game = stance(me, knows, o), own = count(me, knows, o); n++;
    assert.equal(game.considered.length, own.length, `${k}: ${game.considered.map(x => x.answer).join()} against ${own.map(x => x.answer).join()}`);
    for (const x of own) {
      const y = game.considered.find(g => g.answer === x.answer && (x.answer !== 'other' || g.note === x.what)); assert.ok(y, `${k}: ${x.what} was never thought of`);
      if (y.cents === null || x.cost === BEYOND) { beyond++; assert.ok(y.cents === null && x.cost === BEYOND, `${k}: ${x.what} is ${y.cents} here and ${x.cost} there`); }
      else assert.ok(Math.abs(y.cents - x.cost) <= ODD + tilt(me, o), `${k}: ${x.what} comes to ${y.cents} and to ${x.cost.toFixed(2)}`);
    }
    const best = Math.min(...own.map(x => x.cost)), mine = own.filter(x => x.answer === game.answer).reduce((m, x) => Math.min(m, x.cost), BEYOND); if (own.filter(x => x.cost <= best + 2 * ODD).length > 1) close++;
    assert.ok(mine === best || mine - best <= 2 * (ODD + tilt(me, o)), `${k}: says ${game.answer}, which is ${(mine - best).toFixed(0)} cents worse than ${own.find(x => x.cost === best)!.what}`); said[game.answer] = (said[game.answer] ?? 0) + 1;
  }
  assert.ok(['stay', 'leave', 'ask', 'other'].every(a => said[a] > 300) && beyond > 300 && close > 20, JSON.stringify({ n, said, beyond, close }));
});
/** A chance is a whole number of thousandths in the game, so a figure may be out by a few thousandths of the two ends it lies between. */
const tilt = (me: Worker, o: Offer): number => (Math.abs(me.hour * 12) + o.fare + COATS + 2400 + o.pay) * 3 / 1000;

test('what the one asking stands to lose, counted the same way', () => {
  const hows: Record<string, number> = {};
  for (let k = 0; k < 4000; k++) {
    const { boss, ask, mine, seen, till } = anybody(k), o: Offer = { ...ask, cover: 'promise' }, d: Deal = { ...open(o), state: 'agreed', says: 'stay' }, h = honour(boss, mine, till, d), said = new Map(h.considered.map(x => [x.how, x.cents]));
    // The till: whatever the others then go without, over what they would have gone without anyway.
    if (till.cents >= o.fare) assert.equal(said.get('till'), without(till.claims, till.cents - o.fare) - without(till.claims, till.cents), `${k}`); else assert.ok(!said.has('till'), `${k}: ${till.cents} in the till and a fare of ${o.fare}`);
    if (boss.purse >= o.fare) assert.equal(said.get('pocket'), Math.floor(o.fare * (15 - boss.temper[2]) / 4), `${k}`); else assert.ok(!said.has('pocket'));
    // Their word: what a kept one and a broken one would do to it, for as many evenings as there are still to come.
    const even: Temper = [5, 5, 5, 5, 5], rest = mine.filter(e => e.root !== o.id), then = (kept: boolean): number => trust(even, [...rest, { root: o.id, about: HOLLIS, cents: o.fare, mended: 0, t: o.until, cover: 'promise', how: 'self', eyes: [], kept, sure: 1000 }], HOLLIS, o.until);
    const no = 60 * (boss.temper[1] + boss.temper[2]) + 100 * boss.temper[2] + (o.posted ? 0 : boss.again * (then(true) - then(false)) * Math.min(boss.late, 9000) / 200000), slip = 3 * boss.again * Math.min(boss.late, 9000) / 200000 + 1; assert.ok(Math.abs(said.get('no')! - no) <= slip, `${k}: breaking it comes to ${said.get('no')} and to ${no.toFixed(1)}`);
    assert.equal(said.get(h.how), Math.min(...said.values()), `${k}: ${h.how}`); hows[h.how] = (hows[h.how] ?? 0) + 1;
    // And how they come to offer it at all.
    const p = propose(boss, seen, mine, till, ask), all = new Map(p.considered.map(x => [x.cover, x])); assert.equal(all.get(null)!.cents, boss.late); assert.equal(all.get(p.cover)!.cents, Math.min(...p.considered.map(x => x.cents))); assert.equal(all.has('voucher'), till.cents >= ask.fare);
    for (const [cover, x] of all) if (cover) { const yes = willing(seen, ask.worker, cover, ask.t), after = cover === 'voucher' ? without(till.claims, till.cents - ask.fare) - without(till.claims, till.cents) + 200 + 100 * boss.temper[3] : cover === 'promise' ? h.considered[0].cents : 200 * boss.temper[2]; assert.ok(Math.abs(x.cents - mean(yes, after, boss.late)) <= 1, `${k}: ${cover} comes to ${x.cents}`); }
  }
  assert.ok(Object.values(hows).every(n => n > 200) && Object.keys(hows).length === 3, JSON.stringify(hows));
});

test('one agreement, every way it could have gone, and nobody’s money is anybody else’s', () => {
  // Dell, a quarter to six on the first Friday, a job until twenty to nine, and sixty-five dollars in the tin that two other people are waiting for.
  const { need: _, ...dell } = usual(DELL, day), hollis: Boss = { pid: HOLLIS, temper: [3, 8, 4, 8, 3], purse: 1500, late: 12000, again: 600 }, claims: Claim[] = [{ id: 501, who: 13, what: 'the inspection', cents: 4500, by: at(17, 0, 7), cost: 3000 }, { id: 502, who: 10, what: 'the fuel', cents: 5000, by: at(17, 0, 7), cost: 20000 }];
  const o: Offer = { id: 7, t: at(17, 45), boss: HOLLIS, worker: DELL, until: at(20, 40), pay: 6500, fare: 2400, matters: 6, cover: 'promise' }, start = fill(START, 6500, claims), ends = new Map<string, number>(); let ways = 0;
  for (const cover of ['none', 'promise', 'voucher'] as Cover[]) for (const says of ['stay', 'ask', 'other', 'leave'] as Answer[]) for (const paid of [true, false]) for (const then of ['stay', 'other', 'leave'] as Answer[]) for (const how of ['till', 'pocket', 'no'] as Whose[]) for (const stayed of [true, false]) {
    ways++; let b = agree(open({ ...o, cover }), start, { offer: o.id, who: DELL, says }); if (b.deal.state === 'waiting') { b = answerAsk(b.deal, b.till, paid); if (b.deal.state === 'open') b = agree(b.deal, b.till, { offer: o.id, who: DELL, says: then }); }
    b = settle(b.deal, b.till, how, stayed); const gone = start.cents - b.till.cents, lines = b.till.lines.reduce((n, l) => n + l.cents, 0), d = b.deal, inHand = says === 'ask' ? paid : cover === 'voucher' && says === 'stay';
    assert.equal(gone, lines); assert.equal(gone, d.by === 'till' ? o.fare : 0, `${cover} ${says} ${paid} ${then} ${how} ${stayed}: ${gone} out of the till and it says ${d.by}`); assert.equal(d.paid, d.state === 'kept' ? o.fare : 0);
    // What it has to have come to, from what was said and done and nothing else.
    const word = says === 'ask' ? (paid ? 'voucher' : then === 'stay' ? cover : then) : says === 'stay' ? cover : says, expect = word === 'leave' ? 'no' : !stayed ? 'walked' : word === 'other' || word === 'none' ? 'done' : inHand || word === 'voucher' ? 'kept' : how === 'no' ? 'broken' : 'kept';
    assert.equal(d.state, expect, `${cover} ${says} ${paid} ${then} ${how} ${stayed}: ${d.state}`); ends.set(d.state, (ends.get(d.state) ?? 0) + 1); const again = settle(d, b.till, 'till'); assert.deepEqual(again.till, b.till);
    // Friday, and the others get whatever loses them least.
    const f = closeTill(b.till, at(17, 0, 7)); assert.equal(f.lost.reduce((n, c) => n + c.cost, 0), without(claims, b.till.cents)); assert.equal(f.till.cents, b.till.cents - f.met.reduce((n, c) => n + c.cents, 0)); assert.ok(f.till.cents >= 0);
  }
  assert.equal(ways, 432); assert.deepEqual([...ends.keys()].sort(), ['broken', 'done', 'kept', 'no', 'walked']);
  // And the evening as the two of them live it is the one that each of them, knowing what they know, would not change.
  const night = evening({ ask: o, worker: dell, boss: hollis, till: start, knows: [], seen: [], mine: [] }), best = (o: Offer): Answer => count(dell, [], o).sort((a, b) => a.cost - b.cost)[0].answer;
  assert.equal(respond(dell, [], night.offer!).says, best(night.offer!)); assert.equal(night.why.stance!.answer, best(night.deal!.offer)); assert.equal(night.deal!.says, night.why.stance!.answer);
  assert.equal(night.till.cents + night.till.lines.reduce((n, l) => n + l.cents, 0), 6500);
});

test('the ten past six leaves at ten past six', () => {
  const dell: Worker = { pid: DELL, temper: [5, 5, 5, 5, 9], purse: 0, hour: 2000 }, o = (t: number): Offer => ({ id: 3, t, boss: HOLLIS, worker: DELL, until: at(20, 40), pay: 0, fare: 2400, matters: 0, cover: 'none' }), can = (t: number): boolean => stance(dell, [], o(t)).considered.some(x => x.answer === 'leave');
  assert.deepEqual([can(at(18, 8)), can(at(18, 9)), can(at(18, 10)), can(at(18, 11))], [true, true, false, false], 'a minute’s walk to a boat that goes at 6:10');
  // Kit has a bedtime at twenty-five past. The ferry gets him in at twenty past, and no offer is as good as that.
  const kit = usual(KIT, day); for (const cover of ['none', 'promise', 'voucher'] as const) assert.equal(respond(kit, [], { ...o(at(18, 9)), cover, pay: 1e8, worker: KIT }).says, 'leave');
});

test('more money never talks anybody out of staying, and money in the hand is never worse than a promise', () => {
  let more = 0, sooner = 0;
  for (let k = 0; k < 6000; k++) {
    const { me, ask, knows } = anybody(k), says = (cover: Cover, extra = 0): Answer => respond(me, knows, { ...ask, cover, pay: ask.pay + extra }).says, stays = (a: Answer): boolean => a !== 'leave';
    for (const cover of ['none', 'promise', 'voucher'] as const) { const a = says(cover), b = says(cover, 4000); assert.ok(!stays(a) || stays(b), `${k}: ${cover}, ${a}, and ${b} for forty dollars more`); if (a !== b) more++; }
    const v = stance(me, knows, { ...ask, cover: 'voucher' }).considered.find(x => x.answer === 'stay')!, p = stance(me, knows, { ...ask, cover: 'promise' }).considered.find(x => x.answer === 'stay')!; assert.ok(p.cents === null || v.cents !== null && v.cents <= p.cents, `${k}: ${v.cents} with the money and ${p.cents} on a promise`); if (v.cents !== p.cents) sooner++;
  }
  assert.ok(more > 200 && sooner > 2000, `${more} ${sooner}`);
});

test('estimates stay between never and always, whatever anybody has heard', () => {
  for (let k = 0; k < 4000; k++) { const { me, knows, ask } = anybody(k), n = estimate(me.temper, knows, HOLLIS, ask.t); assert.ok(n >= 0 && n <= 1000 && Math.abs(n - trust(me.temper, knows, HOLLIS, ask.t)) <= 6, `${k}: ${n} against ${trust(me.temper, knows, HOLLIS, ask.t).toFixed(1)}`); }
  assert.equal(advance({ pid: HOLLIS, temper: [5, 5, 5, 5, 5], purse: 0, late: 1, again: 0 }, fill(START, 0), open({ id: 1, t: START, boss: HOLLIS, worker: DELL, until: START + 60, pay: 0, fare: 2400, matters: 0, cover: 'promise' })), false);
});
