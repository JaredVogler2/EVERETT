import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, dayOf } from '../../src/core/clock.ts';
import { between, chance, pick, roll } from '../../src/core/dice.ts';
import { advance, agree, amends, answerAsk, carry, closeTill, estimate, evening, fill, glimpse, homeByFerry, honour, lesson, open, over, propose, remember, respond, settle, squeeze, stance, tally, usual, willing } from '../../src/core/bargain/ride.ts';
import type { Ask, Boss, Claim, Cover, Deal, Evidence, History, Night, Offer, Temper, Till, Whose, Worker } from '../../src/core/bargain/ride.ts';

const HOLLIS = 14, GUS = 10, KIT = 3, DELL = 12, FERRIS = 28;
const day = dayOf(START), at = (minute: number, days = 0): number => (day + days) * DAY + minute;
const ask = (worker: number, more: Partial<Ask> = {}): Ask => ({ id: 7, t: at(1065), boss: HOLLIS, worker, until: at(1240), pay: 6500, fare: 2400, matters: 6, ...more });
const offer = (worker: number, cover: Cover, more: Partial<Offer> = {}): Offer => ({ ...ask(worker), cover, ...more });
const hollis: Boss = { pid: HOLLIS, temper: [3, 8, 4, 8, 3], purse: 1500, late: 12000, again: 600 };
const gus: Boss = { pid: GUS, temper: [5, 8, 6, 6, 6], purse: 9000, late: 12000, again: 600 };
/** Sixty-five dollars a week, and who else wants it. */
const inspection: Claim = { id: 501, who: 13, what: 'the inspection fee for the children’s boat', cents: 4500, by: at(1020, 7), cost: 3000 };
const fuel: Claim = { id: 502, who: GUS, what: 'the fuel bill', cents: 5000, by: at(1020, 7), cost: 20000 };
const till = (...claims: Claim[]): Till => fill(START, 6500, claims);
/** `ago` days before the first evening, somebody kept their word or did not. */
const past = (root: number, kept: boolean, ago: number, who = 0, about = HOLLIS): Evidence => ({ root, about, cents: 2400, mended: 0, t: at(1240, -ago), cover: 'promise', how: 'self', eyes: [{ who, from: who, hops: 0, kept, sure: 1000 }], kept, sure: 1000 });
const good: History = [past(1, true, 30), past(2, true, 60), past(3, true, 90)];
const free = (pid: number): Worker => { const { need: _, ...rest } = usual(pid, day); return rest; };
/** Says what they say, and then the one asking does what they do. */
const through = (w: Worker, knows: History, o: Offer, boss: Boss, t: Till): { deal: Deal; till: Till } => {
  let both = agree(open(o), t, respond(w, knows, o));
  if (both.deal.state === 'waiting') { both = answerAsk(both.deal, both.till, advance(boss, both.till, both.deal)); if (both.deal.state === 'open') both = agree(both.deal, both.till, respond(w, knows, both.deal.offer)); }
  return both.deal.state === 'agreed' ? settle(both.deal, both.till, honour(boss, [], both.till, both.deal).how) : both;
};

test('taking somebody at their word pays, and the same word taken the same way does not', () => {
  const dell = free(DELL), o = offer(DELL, 'promise'), before = stance(dell, good, o);
  assert.equal(before.answer, 'stay');
  const fine = through(dell, good, o, hollis, till(inspection)), short = through(dell, good, o, hollis, till(inspection, fuel));
  assert.equal(fine.deal.state, 'kept'); assert.equal(short.deal.state, 'broken');
  // One of them had a fuel bill in the drawer. Dell could not have known, and did nothing different.
  assert.deepEqual([fine.deal.says, fine.deal.offer], [short.deal.says, short.deal.offer]);
  const home = before.considered.find(c => c.answer === 'leave')!.cents!, paid = tally(dell, fine.deal).cents!, hurt = tally(dell, short.deal).cents!;
  assert.ok(paid < home && home < hurt, `${paid} < ${home} < ${hurt}`);
  const now = (d: Deal): number => estimate(dell.temper, remember(good, lesson(d).worker!), HOLLIS, at(0, 1)), was = estimate(dell.temper, good, HOLLIS, at(0, 1));
  assert.ok(now(fine.deal) > was && now(short.deal) < was - 100);
  assert.equal(stance(dell, remember(good, lesson(short.deal).worker!), offer(DELL, 'promise', { id: 8, t: at(1065, 3), until: at(1240, 3) })).answer, 'ask');
});

test('money in the hand changes the answer, and somebody else goes without it', () => {
  // Five past six. There is no time to ask for anything.
  const ferris = free(FERRIS), knows = [past(1, false, 30)], late = { t: at(1088), id: 21 }, book = till(inspection);
  assert.equal(respond(ferris, knows, offer(FERRIS, 'promise', late)).says, 'leave');
  assert.equal(respond(ferris, [], offer(FERRIS, 'promise', late)).says, 'leave');
  assert.equal(respond(ferris, knows, offer(FERRIS, 'voucher', late)).says, 'stay');
  const paid = through(ferris, knows, offer(FERRIS, 'voucher', late), hollis, book);
  assert.equal(paid.deal.state, 'kept'); assert.equal(paid.till.cents, 4100);
  // Four dollars short. Either the boat waits for its inspection or the mail plane waits for Monday.
  const friday = closeTill(paid.till, at(1020, 7)); assert.deepEqual(friday.lost, [inspection]); assert.equal(squeeze(book, 2400), inspection.cost);
  const kept = through(ferris, knows, offer(FERRIS, 'promise', late), hollis, book); assert.equal(kept.deal.state, 'no'); assert.deepEqual(closeTill(kept.till, at(1020, 7)).met, [inspection]);
  // With time to spare he would rather ask than guess.
  assert.equal(respond(ferris, knows, offer(FERRIS, 'promise')).says, 'ask');
});

test('nobody can buy a bedtime', () => {
  const kit = usual(KIT, day); assert.equal(kit.need!.cost, null);
  for (const cover of ['none', 'promise', 'voucher'] as const) for (const pay of [0, 6500, 100000, 100000000]) for (const minute of [1020, 1065, 1088]) assert.equal(respond(kit, good, offer(KIT, cover, { pay, t: at(minute) })).says, 'leave');
  // It is not that he will not help. On a night when nobody is waiting he stays, and after the ferry has gone there is nothing left to go home for in time.
  assert.equal(respond(free(KIT), good, offer(KIT, 'voucher')).says, 'stay');
  const gone = stance(kit, good, offer(KIT, 'voucher', { t: at(1095) })); assert.equal(gone.answer, 'stay'); assert.ok(gone.considered.every(c => c.answer !== 'leave' && c.cents !== null));
  // A job that would have him home by twenty-five past is no trouble. There is no such job.
  assert.ok(kit.need!.by >= homeByFerry(offer(KIT, 'none')));
});

test('the same words get four different answers', () => {
  const late = { t: at(1088), id: 3 }, answers = [
    respond(usual(KIT, day), good, offer(KIT, 'promise')).says, respond(free(FERRIS), good, offer(FERRIS, 'promise')).says,
    respond(free(DELL), good, offer(DELL, 'promise')).says, respond(free(DELL), [past(1, false, 9), past(2, false, 20)], offer(DELL, 'promise', late)).says];
  assert.deepEqual(answers, ['leave', 'ask', 'stay', 'other']);
});

test('the answer does not know what is in the till, or the till what is at home', () => {
  let same = 0, later = 0, heard = 0;
  for (let k = 0; k < 3000; k++) {
    const [w, knows, o] = anybody(k), claims = (s: number): Claim[] => Array.from({ length: roll(3, 9, 'claims', k, s) }, (_, i) => ({ id: 600 + i, who: 1, what: 'x', cents: between(500, 6000, 9, 'c', k, s, i), by: o.t + 9999, cost: between(500, 40000, 9, 'cost', k, s, i) }));
    const worlds = [0, 1].map(s => evening({ ask: o, worker: w, boss: { pid: o.boss, temper: temper(5000 + k * 2 + s), purse: roll(9000, 9, 'bp', k, s), late: between(2000, 30000, 9, 'late', k, s), again: roll(2000, 9, 'again', k, s) }, till: fill(o.t, roll(12000, 9, 'float', k, s), claims(s)), knows, seen: [], mine: [] }));
    // Two different desks. If the same thing is said across them, the same thing is said back.
    const first = (n: Night): string => { const r = respond(w, knows, n.offer!); return JSON.stringify(r); };
    if (worlds[0].offer && worlds[1].offer && worlds[0].offer.cover === worlds[1].offer.cover) { same++; assert.equal(first(worlds[0]), first(worlds[1])); if (JSON.stringify(worlds[0].knows) !== JSON.stringify(worlds[1].knows)) later++; }
    // And two different homes: what is offered is offered to somebody whose reasons have not been given.
    const other: Worker = { ...anybody(k + 7000)[0], pid: w.pid }, b: Boss = { ...hollis, pid: o.boss, late: 9000 }, box = fill(o.t, 6500, claims(0)), one = evening({ ask: o, worker: w, boss: b, till: box, knows, seen: [], mine: [] }), two = evening({ ask: o, worker: other, boss: b, till: box, knows, seen: [], mine: [] });
    assert.deepEqual(one.why.proposal, two.why.proposal); assert.deepEqual(one.offer, two.offer); if (one.deal && two.deal && one.deal.state !== two.deal.state) heard++;
  }
  assert.ok(same > 1000 && later > 20, `${same} the same words, ${later} found out at the end of the evening`); assert.ok(heard > 200);
  // Showing the book is a way of saying it.
  const wary = free(22), mixed = [past(1, true, 30), past(2, true, 60), past(3, false, 90)], says = (minute: number, shown?: number): string => respond(wary, mixed, offer(22, 'promise', { t: at(minute), ...(shown === undefined ? {} : { shown }) })).says;
  assert.deepEqual([says(1088), says(1088, 6500), says(1088, 900)], ['leave', 'stay', 'leave']); assert.deepEqual([says(1065), says(1065, 900)], ['ask', 'leave']);
});

test('it is settled once, whoever asks again and with whatever copy', () => {
  for (let k = 0; k < 400; k++) {
    const [w, knows, o] = anybody(k), start = fill(o.t, 2400 + roll(6000, 3, 'float', k)); let book = start; const copies: Deal[] = [open(o)]; let first: Deal | null = null;
    for (let step = 0; step < 14; step++) {
      const d = pick(copies, 3, 'copy', k, step), how = pick(['till', 'pocket', 'no'] as Whose[], 3, 'how', k, step);
      const out = [() => agree(d, book, respond(w, knows, d.offer)), () => answerAsk(d, book, chance(1, 2, 3, 'yes', k, step)), () => settle(d, book, how, chance(4, 5, 3, 'stay', k, step))][roll(3, 3, 'which', k, step)]();
      if (first) assert.deepEqual([out.deal.state, out.deal.paid, out.deal.by, out.till], [first.state, first.paid, first.by, book]);
      book = out.till; copies.push(out.deal); if (!first && book.nights.length) first = out.deal;
      assert.equal(book.cents + book.lines.reduce((n, l) => n + l.cents, 0), start.cents); assert.ok(book.cents >= 0);
      assert.ok(book.nights.length <= 1 && book.lines.filter(l => l.what === 'ride').length <= 1);
      if (first) assert.equal(book.lines.reduce((n, l) => n + l.cents, 0), first.by === 'till' ? o.fare : 0);
    }
    if (first) { const next = fill(o.t + 7 * DAY, 6500); for (const d of copies) for (const how of ['till', 'pocket', 'no'] as const) assert.equal(settle(d, next, how).till, next); }
  }
});

test('a story counts once, however many people tell it and in whatever order', () => {
  const o = offer(DELL, 'promise'), broken: Deal = { ...open(o), state: 'broken', says: 'stay', at: o.until }, me = 40, mine: Temper = [5, 5, 5, 5, 5], think = (h: History): number => estimate(mine, h, HOLLIS, o.until);
  const dell = lesson(broken).worker!, bram = glimpse(broken, 37, 'left behind')!, told = [carry(dell, DELL, 900)!, carry(bram, 37, 800)!, carry(carry(dell, DELL, 900)!, 29, 900)!, carry(carry(bram, 37, 800)!, 29, 900)!, carry(dell, DELL, 900)!];
  const seen = new Set<string>();
  for (let k = 0; k < 60; k++) { let h: History = []; for (const e of told.map((e, i) => ({ e, lot: roll(1e6, k, 'order', i) })).sort((a, b) => a.lot - b.lot)) h = remember(h, e.e); assert.equal(h.length, 1); seen.add(JSON.stringify([h[0].kept, h[0].sure, h[0].eyes.map(x => [x.who, x.sure, x.hops])])); }
  assert.equal(seen.size, 1);
  const one = remember([], told[0]), twice = remember(remember(one, told[2]), told[4]), two = remember(one, told[1]);
  assert.equal(think(one), think(twice)); assert.ok(think(two) < think(one)); assert.ok(think(one) < think([]));
  // Fifth hand it is gone.
  let far: Evidence | null = dell; for (let i = 0; i < 9 && far; i++) far = carry(far, 50 + i, 700); assert.equal(far, null);
  // What happened to you is not up for discussion.
  const own: Evidence = { ...past(o.id, true, 0, me), t: o.until }; assert.deepEqual(remember([own], told[1])[0].eyes, own.eyes); assert.deepEqual(remember(remember([], told[1]), own)[0].eyes, own.eyes);
});

test('from the quay a man who paid his own way looks like a man who was looked after', () => {
  const kit = free(KIT), o = offer(KIT, 'promise'); assert.ok(kit.purse >= o.fare);
  const d: Deal = { ...open(o), state: 'broken', says: 'stay', at: o.until }, bram = glimpse(d, 37, 'boarding')!, temper: Temper = [8, 4, 6, 5, 5], think = (h: History): number => estimate(temper, h, HOLLIS, o.until);
  assert.equal(bram.kept, true); assert.ok(think([bram]) > think([]));
  const corrected = remember([bram], carry(lesson(d).worker!, KIT, 900)!); assert.equal(corrected[0].kept, false); assert.ok(think(corrected) < think([]));
  assert.equal(glimpse({ ...open(o), state: 'no', says: 'leave' }, 37, 'left behind'), null);
});

test('putting it right costs more than doing it right, and is worth less', () => {
  const o = offer(DELL, 'promise'), kit: Temper = [6, 4, 9, 4, 7], think = (e: Evidence | null): number => estimate(kit, e ? [e] : [], HOLLIS, o.until + 30 * DAY), d: Deal = { ...open(o), state: 'broken', says: 'stay', at: o.until };
  const with_ = (cents: number): number => { const a = amends(d, cents); return think(a.worker ?? lesson(d).worker); };
  const kept = think(lesson({ ...d, state: 'kept' }).worker), sorry = with_(0), part = with_(2399), owed = with_(2400), three = with_(7200), ten = with_(24000);
  assert.ok(kept > think(null) && think(null) > ten, 'never better than having said nothing'); assert.equal(ten, three); assert.ok(three > owed && owed > sorry); assert.equal(part, sorry);
  // In two goes is the same as in one.
  assert.equal(amends(amends(d, 2400).deal, 4800).deal.mended, 7200); assert.equal(amends({ ...d, state: 'kept' }, 7200).worker, null);
  // And it can be enough. Dell went for the skiff after a broken promise and stays after a mended one.
  const dell = free(DELL), before = [past(1, true, 60), past(2, true, 90), past(3, true, 30), past(4, true, 120)], next = offer(DELL, 'promise', { id: 9, t: at(1088, 14), until: at(1240, 14) });
  const says = (cents: number): string => respond(dell, remember(before, amends(d, cents).worker ?? lesson(d).worker!), next).says; assert.equal(says(0), 'other'); assert.equal(says(7200), 'stay');
});

test('a notice on the gate changes what a promise is worth to both of them', () => {
  const o = offer(DELL, 'promise'), end = { ...o, posted: true }, agreed = (x: Offer): Deal => ({ ...open(x), state: 'agreed', says: 'stay' }), book = till(inspection, { ...fuel, cost: 9000 });
  assert.equal(honour(hollis, [], book, agreed(o)).how, 'till'); assert.equal(honour(hollis, [], book, agreed(end)).how, 'no');
  assert.ok(stance(free(DELL), good, end).belief < stance(free(DELL), good, o).belief);
  // Gus has the same till and her own purse, and is a different person.
  assert.equal(honour(gus, [], till(inspection, fuel), agreed({ ...o, boss: GUS })).how, 'pocket');
  // And the bill that nobody knew about comes to the same as a lie, from where Dell is standing.
  const seen = [1, 2, 3, 4].map(n => ({ ...past(n, true, 30 * n, HOLLIS, DELL) })), tonight = { ask: ask(DELL), worker: free(DELL), boss: hollis, till: till(inspection), knows: good, seen, mine: good }, meant = evening(tonight), lands = evening({ ...tonight, comes: [fuel] });
  assert.equal(meant.offer!.cover, 'promise'); assert.equal(meant.deal!.state, 'kept'); assert.deepEqual(lands.offer, meant.offer); assert.equal(lands.deal!.state, 'broken'); assert.ok(estimate(free(DELL).temper, lands.knows, HOLLIS, at(1240)) < estimate(free(DELL).temper, meant.knows, HOLLIS, at(1240)) - 200);
});

test('a better record never costs anybody an answer, and the reasons add up', () => {
  const tried: Record<string, number> = {};
  for (let k = 0; k < 6000; k++) {
    const [w, knows, o] = anybody(k), a = stance(w, knows, o), b = stance(w, [...knows, { ...past(1, true, 1), about: o.boss, t: o.t - DAY }], o), in_ = (x: string): boolean => x === 'stay' || x === 'ask';
    tried[a.answer] = (tried[a.answer] ?? 0) + 1; assert.ok(!(in_(a.answer) && !in_(b.answer))); assert.ok(b.belief >= a.belief);
    for (const c of a.considered) { const parts = Object.values(c.parts); assert.ok(parts.every(Number.isInteger)); if (c.cents !== null) assert.equal(parts.reduce((x, y) => x + y, 0), c.cents); }
    if (o.cover === 'voucher') assert.ok(!a.considered.some(c => c.answer === 'ask'));
  }
  assert.ok(Object.values(tried).length === 4 && Math.min(...Object.values(tried)) > 40, JSON.stringify(tried));
});

test('two ways that come to the same are settled by lot, and by the same lot every time', () => {
  // Nothing at stake either way: no pay, no hours, nobody to disappoint and an even price for the skiff.
  const w: Worker = { pid: 60, temper: [0, 0, 0, 0, 9], purse: 0, hour: 0, ways: [{ what: 'one friend', cents: 120, minutes: 10, sure: 1000 }, { what: 'another friend', cents: 120, minutes: 10, sure: 1000 }] }, counts: Record<string, number> = {};
  for (let id = 0; id < 900; id++) { const o = offer(60, 'none', { id, t: at(1088), pay: 0, matters: 0 }), s = stance(w, [], o); assert.equal(s.considered[0].cents, 120); assert.deepEqual(stance(w, [], o), s); const what = s.considered[0].note; counts[what] = (counts[what] ?? 0) + 1; }
  assert.deepEqual(Object.keys(counts).sort(), ['another friend', 'one friend', 'the ten past six']); assert.ok(Object.values(counts).every(n => n > 230 && n < 370), JSON.stringify(counts));
});

test('what each expects of the other follows what the other did', () => {
  /** A year of asking, every other Friday, by somebody who pays and by somebody who means to. The first two evenings Kit takes it on trust. */
  const year = (honest: boolean): { word: string; trust: number; yes: number } => {
    const kit = free(KIT), boss = honest ? HOLLIS : 90; let knows: History = [], seen: History = [], word = '';
    for (let n = 0; n < 26; n++) {
      const t = at(1065, 14 * n), o = offer(KIT, 'promise', { id: 100 + n, t, until: t + 175, boss }), says = n < 2 ? 'stay' : respond(kit, knows, o).says; let both = agree(open(o), fill(t, 6500), { offer: o.id, who: KIT, says }); word += says[0];
      if (both.deal.state === 'waiting') { both = answerAsk(both.deal, both.till, honest); if (both.deal.state === 'open') both = agree(both.deal, both.till, respond(kit, knows, both.deal.offer)); }
      if (both.deal.state === 'agreed') both = settle(both.deal, both.till, honest ? 'till' : 'no');
      const l = lesson(both.deal); if (l.worker) knows = remember(knows, l.worker); if (l.boss) seen = remember(seen, l.boss);
    }
    return { word, trust: estimate(kit.temper, knows, boss, at(0, 365)), yes: willing(seen, KIT, 'promise', at(0, 365)) };
  };
  const good = year(true), wind = year(false);
  assert.equal(good.word, 's'.repeat(26)); assert.equal(wind.word, 'ss' + 'a'.repeat(24));
  assert.ok(good.trust > 850 && wind.trust < 400 && good.yes > 800 && wind.yes < 300, JSON.stringify([good, wind]));
});

test('what somebody is owed in belief, worked out by hand', () => {
  // Warmth 9, caution 4: 540 + 100 + 25 = 665. One kept thirty days ago weighs 1000 x 365/395 = 924. One broken ninety days ago weighs 1000 x 1095/1185 = 924, and pride 4 makes it 2.4 times as heavy: 2217.
  assert.equal(estimate([6, 4, 9, 4, 7], [], HOLLIS, at(1240)), 665);
  assert.equal(estimate([6, 4, 9, 4, 7], [past(1, true, 30), past(2, false, 90)], HOLLIS, at(1240)), Math.floor((2500 * 665 + 1000 * 924) / (2500 + 924 + 2217)));
  assert.equal(estimate([6, 4, 9, 4, 7], [past(1, true, 30, 0, GUS)], HOLLIS, at(1240)), 665);
  const p = propose(hollis, [], [], till(), ask(DELL)); assert.equal(p.considered.length, 4); assert.ok(over({ ...open(offer(DELL, 'none')), state: 'done' }));
});

function temper(k: number): Temper { return [0, 1, 2, 3, 4].map(i => roll(10, 2, 'temper', k, i)) as unknown as Temper; }
/** Somebody, what they know, and what they are asked. */
function anybody(k: number): [Worker, History, Offer] {
  const d = day + roll(400, 2, 'day', k), pid = 100 + k, o: Offer = { id: 1000 + k, t: d * DAY + between(1020, 1100, 2, 'minute', k), boss: HOLLIS, worker: pid, until: d * DAY + between(1110, 1380, 2, 'until', k), pay: roll(9000, 2, 'pay', k), fare: 2400, cover: pick(['none', 'promise', 'voucher'] as Cover[], 2, 'cover', k), matters: roll(10, 2, 'matters', k) };
  const w: Worker = {
    pid, temper: temper(k), purse: roll(6000, 2, 'purse', k), hour: between(900, 3200, 2, 'hour', k),
    ...(chance(1, 2, 2, 'need', k) ? { need: { what: 'something', by: d * DAY + between(1080, 1500, 2, 'by', k), cost: chance(1, 4, 2, 'null', k) ? null : between(500, 12000, 2, 'cost', k) } } : {}),
    ...(chance(1, 3, 2, 'way', k) ? { ways: [{ what: 'a friend', cents: roll(3000, 2, 'wc', k), minutes: between(10, 90, 2, 'wm', k), sure: between(300, 1000, 2, 'ws', k) }] } : {}),
  };
  return [w, Array.from({ length: roll(5, 2, 'n', k) }, (_, i) => ({ ...past(20 + i, chance(1, 2, 2, 'kept', k, i), 0, pid), t: o.t - between(1, 900, 2, 'ago', k, i) * DAY })).sort((a, b) => a.root - b.root), o];
}
