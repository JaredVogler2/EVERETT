// What a scene may do to people, what they say when it cannot be done, and that nothing half happens.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import type { Town } from '../../src/core/town/index.ts';
import type { TownCommand } from '../../src/core/town/types.ts';
import { faults, id, must, never, tables, town, towns, wednesday } from './kit.ts';

const [KIT, JO, GUS, NELL, PIM, LINUS] = (['kit', 'jo', 'gus', 'nell', 'pim', 'linus'] as const).map(k => id(k));
const nobody = 99_999, shop = (who: number, more: Partial<Extract<TownCommand, { k: 'hire' }>> = {}): TownCommand => ({ k: 'hire', who, firm: 'grocer', role: 'shop assistant', spot: 'grocer', start: 540, end: 1020, wage: 162_000, ...more });
const cash = (t: Town, p: number): number => { const s = tables(t); return (s.houses.cash as ArrayLike<number>)[(s.people.house as ArrayLike<number>)[p]]; };
/** Somebody in town with nothing on, by how many come before them. */
const idle = (t: Town, k = 0): number => t.living().filter(p => { const v = t.person(p)!; return p > 63 && v.age > 22 && v.age < 50 && !v.job && !t.plate(p)!.starting && v.want.kind === 'work' && v.home && !['gate', 'station'].includes(v.home.spot); })[k];

test('decision keys round trip separately from the words of an option', () => {
  const t = town(7), rule = /Nobody knows what was decided/;
  for (const key of ['kit/blocked seat', 'kit/seat ', 'kit/seat\t']) {
    never(t, { k: 'chose', who: KIT, key, option: 'wait for the next boat' }, rule);
  }
  const key = 'kit/seat-2', option = 'wait for the next boat';
  never(t, { k: 'chose', who: KIT, key: [key] as never, option }, /Nothing was said/);
  never(t, { k: 'chose', who: KIT, key, option: 1 as never }, /Nothing was said/);
  const { event } = must(t, { k: 'chose', who: KIT, key, option });
  const at = t.chosen().find(x => x.event === event);
  assert.equal(at?.key, key); assert.equal(at?.option, option);
  const next = must(t, { k: 'feel', who: KIT, about: JO, trust: 1, because: [key] });
  assert.equal(t.because(next.event, { to: key }).spine.at(-1)?.id, event);
});

test('every kind of order can be given, is in the journal, and is turned down in words when it makes no sense', () => {
  const t = town(7), all = t.money().all; t.advance(START + 60 * DAY + 600); const p = idle(t), gone = idle(t, 1), dead = idle(t, 2); must(t, { k: 'leave', who: gone }); must(t, { k: 'die', who: dead, spot: 'landing' });
  const ok = (c: TownCommand, kind: string, note?: RegExp): number => { const r = must(t, c), e = t.event(r.event)!; assert.equal(e.kind, kind); assert.equal(e.t, t.now); if (note) assert.match(e.note ?? '', note); assert.ok(Math.abs(t.money().all - all) < .01, `${c.k} made or lost money`); return r.id; };
  // Whoever it is about has to be here.
  for (const [who, why] of [[nobody, /Nobody here goes by that number/], [50, /Nobody here goes by that number/], [gone, /has left Bellwether/], [dead, /has died/]] as const) for (const c of [{ k: 'quit', who }, { k: 'retire', who }, { k: 'leave', who }, { k: 'die', who, spot: 'landing' }, { k: 'stay', who, until: t.now + DAY }, { k: 'house', who, home: 3 }, { k: 'cash', who, cents: 5, note: '' }, { k: 'late', who, minutes: 5 }, { k: 'absent', who, until: t.now + DAY, at: 'hall' }, shop(who), { k: 'loan', cents: 5, by: who }, { k: 'evidence', crossing: 'late', n: 2, by: who }, { k: 'promise', from: KIT, to: who, what: 'x', due: t.now + 5 }, { k: 'feel', who, about: KIT, trust: 1 }] as TownCommand[]) never(t, c, why);
  // The works.
  ok({ k: 'works', set: { training: 3 }, by: GUS }, 'policy', /room for 3 learners/); never(t, { k: 'works', set: {}, by: GUS }, /Nothing was decided/); never(t, { k: 'works', set: { colour: 'blue' } as never, by: GUS }, /Nobody at the works knows what that means/); const one = t.clone(), two = t.clone(); must(one, { k: 'works', set: { bays: 2, training: 1 }, by: GUS }); must(two, { k: 'works', set: { training: 1, bays: 2 }, by: GUS }); assert.equal(one.digest(), two.digest(), 'the order they were said in does not matter');
  const had = cash(t, JO); ok({ k: 'loan', cents: 10_000, by: JO }, 'gave', /lent to the works/); assert.equal(cash(t, JO), had - 10_000); never(t, { k: 'loan', cents: 1e12, by: JO }, /does not have \$/); never(t, { k: 'loan', cents: -5, by: JO }, /not a sum of money/);
  // Money, and being somewhere.
  ok({ k: 'cash', who: KIT, cents: 25_000, note: 'from her uncle' }, 'gave', /from her uncle/); never(t, { k: 'cash', who: KIT, cents: -90_000_000, note: '' }, /does not have \$900000/); never(t, { k: 'cash', who: KIT, cents: 0, note: '' }, /not a sum of money/);
  ok({ k: 'late', who: KIT, minutes: 12, why: 'a flat tyre' }, 'late', /a flat tyre/); never(t, { k: 'late', who: p, minutes: 12 }, /has nowhere to be late for/); never(t, { k: 'late', who: KIT, minutes: 0 }, /That is not late/);
  const yesterday = t.whereabouts(KIT, t.now - DAY); ok({ k: 'absent', who: KIT, until: t.now + 3 * DAY, at: 'station' }, 'met'); for (const h of [1, 20, 71]) { const w = t.whereabouts(KIT, t.now + h * 60); assert.equal(w.spot, 'station'); assert.equal(w.doing, 'away'); } assert.notEqual(t.whereabouts(KIT, t.now + 4 * DAY).doing, 'away'); assert.deepEqual(t.whereabouts(KIT, t.now - DAY), yesterday); never(t, { k: 'absent', who: KIT, until: t.now + 90 * DAY, at: 'station' }, /in the next two months/); never(t, { k: 'absent', who: KIT, until: t.now + DAY, at: 'moon' as never }, /Nobody knows where that is/);
  // Feelings and what is remembered.
  const tie = (a: number, b: number) => t.person(a)!.ties.find(x => x.to === b)!, was = tie(KIT, JO), back = tie(JO, KIT); ok({ k: 'feel', who: KIT, about: JO, trust: -9, warmth: 4, strain: 7 }, 'met'); const now = tie(KIT, JO); assert.deepEqual([now.trust, now.warmth, now.strain], [Math.max(0, was.trust - 9), Math.min(100, was.warmth + 4), Math.min(100, was.strain + 7)]); assert.deepEqual(tie(JO, KIT), { ...back, met: now.met }, 'Jo has not changed her mind about anything, and they last met when they last met');
  never(t, { k: 'feel', who: KIT, about: KIT, trust: 1 }, /Not about themselves/); never(t, { k: 'feel', who: KIT, about: JO, trust: 400 }, /Nobody changes that much/); ok({ k: 'remember', who: KIT, with: JO, tone: 80, note: 'the ladder' }, 'met', /the ladder/); assert.ok(t.person(KIT)!.memories.some(m => m.with === JO && m.tone === 80)); never(t, { k: 'remember', who: KIT, with: JO, tone: 900, note: '' }, /Nothing is that good/);
  // The crossing.
  ok({ k: 'evidence', crossing: 'left behind', n: 9, by: JO }, 'told', /left behind/); never(t, { k: 'evidence', crossing: 'counted', n: -4, by: JO }, /Nobody will believe that number/); never(t, { k: 'evidence', crossing: 'shouting' as never, n: 4, by: JO }, /does not say anything about the crossing/); never(t, { k: 'crossing', way: 'tunnel' as never, by: JO }, /Nobody has ever got over that way/); never(t, { k: 'crossing', way: 'call', nights: 9, by: JO }, /seven nights in a week/);
  // Going. A scene can end what a scene has promised.
  ok({ k: 'stay', who: LINUS, until: t.now + YEAR }, 'met', /means to stay/); never(t, { k: 'stay', who: LINUS, until: t.now }, /already past/); ok({ k: 'leave', who: LINUS }, 'left'); assert.equal(t.whereabouts(LINUS, t.now + DAY).doing, 'gone'); ok({ k: 'stay', who: GUS, until: t.now + YEAR }, 'met'); ok({ k: 'die', who: GUS, spot: 'bayFour' }, 'died'); assert.equal(t.person(GUS)!.died, t.now); assert.equal(t.event(t.events({ who: GUS, kinds: ['died'] })[0].id)!.spot, 'bayFour');
  assert.deepEqual(faults(t), []); t.advance(t.now + YEAR); assert.deepEqual(faults(t), []); assert.ok(Math.abs(t.money().all - all) < .01);
});

test('what an evening can tell a town: who decided, who is coming, what was shown, and that the bank will wait', () => {
  const t = town(7), all = t.money().all; t.advance(START + 18 * 60 + 5); const [JUNE, IMOGEN, TEO, IVO, ETTA, TOLLY, MAGS] = (['june', 'imogen', 'teo', 'ivo', 'etta', 'tolly', 'mags'] as const).map(k => id(k)), soon = t.now + 20 * DAY;
  const ok = (c: TownCommand, kind: string, note?: RegExp): number => { const r = must(t, c), e = t.event(r.event)!; assert.equal(e.kind, kind); assert.equal(e.t, t.now); if (note) assert.match(e.note ?? '', note); return r.event; }, plans = (c: TownCommand): void => { const r = t.tell(c); assert.ok(r.ok && r.id, r.ok ? 'nothing in the diary' : r.why); };
  // Whoever decided it, in their own name. Anything told after that can say it was because of it, and only if it was.
  never(t, { k: 'feel', who: KIT, about: JO, trust: 1, because: ['nell/bell'] }, /Nobody here remembers deciding that/); const root = ok({ k: 'chose', who: NELL, key: 'nell/bell', option: 'wait' }, 'chose', /^nell\/bell wait$/); assert.deepEqual(t.event(root)!.who, [NELL]);
  const e = ok({ k: 'feel', who: KIT, about: JO, trust: 1, because: ['nell/bell', 'nell/bell'] }, 'met'); assert.deepEqual(t.event(e)!.why, [root]); never(t, { k: 'feel', who: KIT, about: JO, trust: 1, because: 'nell/bell' as never }, /That is no reason/); for (const c of [{ key: 'bell', option: 'wait' }, { key: 'nell/bell', option: ' ' }, { key: 'nell/' + 'b'.repeat(60), option: 'wait' }]) never(t, { k: 'chose', who: NELL, ...c }, /Nobody knows what was decided/); never(t, { k: 'chose', who: nobody, key: 'nell/bell', option: 'wait' }, /Nobody here goes by that number/);
  const u = t.clone(); let n = 1; while (n < 99) { const r = u.tell({ k: 'chose', who: KIT, key: `kit/${n}`, option: 'yes' }); if (!r.ok) { assert.match(r.why, /as much as anybody can keep in mind/); break; } n++; } assert.equal(n, 63); assert.equal(u.chosen!().length, 63);
  // People who are on their way.
  for (const [c, why] of [[{ on: t.now }, /already past/], [{ as: 'lodger' }, /Nobody said who was coming/], [{ note: ' ' }, /Nobody said who was coming/], [{ as: 'child' }, /Nobody said who was coming/], [{ who: 50 }, /Nobody here has heard of them/], [{ who: KIT }, /Kit has been here already/], [{ as: 'sweetheart', to: JUNE }, /June has somebody/], [{ to: nobody }, /Nobody here goes by that number/]] as const) never(t, { k: 'comes', to: TEO, as: 'family', on: soon, note: 'to be near his brother', ...c } as TownCommand, why);
  const told = ok({ k: 'comes', who: IVO, to: TEO, as: 'family', on: soon, brings: true, note: 'to be near his brother', because: ['nell/bell'] }, 'told', /to be near his brother/); assert.equal(t.person(IVO), undefined, 'he has not come yet'); ok({ k: 'comes', to: IMOGEN, as: 'sweetheart', on: soon + DAY, note: 'from the evening train' }, 'told');
  for (const [c, why] of [[{ who: KIT }, /Nobody here is expecting them/], [{ to: nobody }, /Nobody here goes by that number/], [{ on: t.now - 5 }, /already past/]] as const) never(t, { k: 'born', who: ETTA, to: IVO, on: soon + 200 * DAY, ...c }, why); plans({ k: 'born', who: ETTA, to: IVO, on: soon + 200 * DAY });
  // People who mean to go, and somebody who means to ask.
  never(t, { k: 'goes', who: MAGS, on: t.now, note: 'south' }, /already past/); never(t, { k: 'goes', who: MAGS, on: soon, note: '' }, /Nothing was said/); ok({ k: 'goes', who: MAGS, on: soon + 2 * DAY, note: 'to her sister’s' }, 'told', /means to go: to her sister’s/); ok({ k: 'goes', who: TOLLY, on: soon + 2 * DAY, note: 'up the line' }, 'told'); ok({ k: 'stay', who: TOLLY, until: soon + 30 * DAY }, 'met');
  for (const [c, why] of [[{ who: nobody }, /Nobody here goes by that number/], [{ skill: 'juggling' as never }, /Nobody at the works knows what that is/], [{ on: 0 }, /already past/]] as const) never(t, { k: 'asks', who: KIT, skill: 'airframe', on: soon, ...c }, why);
  // Something on a table, and somebody left out in the cold.
  for (const [c, why] of [[{ skill: 'magic' as never }, /Nobody knows what that is/], [{ there: 'maybe' as never }, /Nothing was shown/], [{ note: '' }, /Nothing was shown/]] as const) never(t, { k: 'shows', who: PIM, to: JO, skill: 'electrical', there: 'on time', note: 'a robot', ...c }, why);
  const seen = t.event(ok({ k: 'shows', who: PIM, to: JO, skill: 'electrical', there: 'on time', note: 'a robot' }, 'met', /a robot/))!; assert.ok(seen.who.length > 7 && seen.who.slice(2).every(p => { const a = t.person(p)!.age; return a >= 8 && a <= 14 && t.whereabouts(p, t.now).spot !== undefined; }), 'and it was children who looked at it'); const none = t.event(ok({ k: 'shows', who: PIM, to: JO, skill: 'electrical', there: 'no', note: 'a cloth over something' }, 'met'))!; assert.ok(!none.who.includes(PIM));
  never(t, { k: 'cold', who: MAGS, minutes: 0, note: 'the shelter' }, /not long enough to notice/); ok({ k: 'cold', who: MAGS, minutes: 55, note: 'the shelter' }, 'met', /the shelter/);
  // The bank.
  never(t, { k: 'lets', until: t.now - DAY }, /already past/); ok({ k: 'lets', until: t.now + YEAR }, 'works', /the bank will wait for its money/); const sold = t.clone(); must(sold, { k: 'works', set: { owner: 'astley' }, by: GUS, asked: true }); never(sold, { k: 'lets', until: t.now + YEAR }, /They have money of their own/);
  // And then the days come.
  t.advance(soon + 10 * DAY); const ivo = t.events({ who: IVO, kinds: ['arrived'] })[0]; assert.ok(!ivo || t.because!(ivo.id, { to: 'nell/bell' })!.ends === 'decision' && ivo.why.includes(told)); assert.equal(t.person(MAGS)?.home ?? null, null, 'gone, as she said'); assert.equal(t.event(t.events({ who: MAGS, kinds: ['left'] })[0].id)!.note, 'to her sister’s'); assert.ok(t.person(TOLLY)!.home, 'he said he would stay, too, and that comes first');
  t.advance(START + 2 * YEAR); assert.ok(Math.abs(t.money().all - all) < .01); assert.deepEqual(faults(t), []);
});

test('somebody was going to come and does not: a letter, and a home that is empty because of it', () => {
  const [TEO, IVO, RUTH] = (['teo', 'ivo', 'ruth'] as const).map(k => id(k)), on = START + 60 * DAY + 680; let took = 0;
  for (const seed of [2, 5, 12]) {
    const a = town(seed); a.advance(START + 18 * 60 + 5); const b = a.clone(), root = must(b, { k: 'chose', who: RUTH, key: 'ruth/gate', option: 'leave' }).event, order = { k: 'wont', who: IVO, to: TEO, on, brings: true, note: 'his brother has a room in Harrow now', because: ['ruth/gate'] } as const;
    for (const [c, why] of [[{ on: b.now }, /already past/], [{ note: ' ' }, /Nothing was said/], [{ to: nobody }, /Nobody here goes by that number/], [{ who: KIT }, /Nobody here was expecting them/], [{ who: 50 }, /Nobody here was expecting them/]] as const) never(b, { ...order, ...c }, why);
    const r = b.tell(order); assert.ok(r.ok && r.id); b.advance(on - 1); assert.equal(b.events({ who: TEO, kinds: ['told'], since: on - DAY }).length, 0); b.advance(on); const [e] = b.events({ who: TEO, kinds: ['told'], since: on }); assert.equal(e.note, order.note); assert.ok(e.why.includes(root)); assert.equal(b.person(IVO), undefined);
    // Whoever lives there next has it because he does not, and nobody’s luck is any different for the letter.
    const free = tables(b).homes.free as ArrayLike<number>, home = Array.from({ length: tables(b).homes.n as number }, (_, k) => k + 1).filter(h => free[h] === e.id); assert.equal(home.length, 1); for (const t of [a, b]) t.advance(START + 2 * YEAR);
    const next = b.events({ kinds: ['moved', 'arrived'], since: on, limit: 1e5 }).filter(x => x.n === home[0]).sort((x, y) => x.id - y.id)[0]; if (next) { took++; assert.ok(next.why.includes(e.id)); assert.equal(b.because!(next.id, { to: 'ruth/gate' })!.ends, 'decision'); }
    const all = (t: Town) => t.events({ since: START + 18 * 60 + 5, limit: 1e6 }).filter(x => x.id !== root && x.id !== e.id || t === a).map(x => `${x.t}|${x.kind}|${x.who}|${x.n}|${x.note}`).sort(); assert.deepEqual(all(b), all(a)); assert.deepEqual(faults(b), []);
  }
  assert.ok(took > 1);
});

test('a boat stands for four minutes: who is on the bus, who is on the pier, and nobody else’s evening', () => {
  const at = START + 18 * 60 + 5, a = town(1); a.advance(at); const b = a.clone(), run = (t: Town, from: string, m: number) => t.runs(at).find(r => r.from === from && r.at === m), day = (t: Town, p: number) => JSON.stringify(t.day(p, at));
  const boat = { k: 'held', by: NELL, what: 'boat', at: 1090, minutes: 4 } as const, bus = { ...boat, by: id('ruth'), what: 'bus', at: 1100 } as const, was = run(a, 'yardPierHead', 1090)!, back = run(a, 'landing', 1105)!, plain = run(a, 'shelter', 1100)!; assert.ok(was && back && plain);
  for (const [c, why] of [[{ minutes: 0 }, /Nothing stands that long/], [{ minutes: 31 }, /Nothing stands that long/], [{ minutes: 1.5 }, /Nothing stands that long/], [{ at: 1091 }, /Nothing goes at that time/], [{ at: 900 }, /went a while ago/]] as const) never(b, { ...boat, ...c }, why); const dry = b.clone(); must(dry, { k: 'crossing', way: 'bridge', by: GUS }); never(dry, boat, /No ferry runs any more/);
  const e = b.event(must(b, boat).event)!; assert.equal(e.note, 'the 6:10 stood for four minutes'); assert.equal(run(b, 'yardPierHead', 1090), undefined); const now = run(b, 'yardPierHead', 1094)!; assert.equal(now.arrives, was.arrives + 4); assert.ok(now.riders >= was.riders); assert.ok(run(b, 'landing', back.at + 4), 'and it is four minutes late going back as well'); assert.ok(e.who.length > now.riders - 5);
  // The bus does not wait, or does.
  const gone = b.clone(), held = b.clone(); must(gone, { ...bus, minutes: 0 }); assert.match(gone.events({ kinds: ['met'], since: at }).map(x => x.note).join('|'), /the 6:20 bus left on the minute/); held.advance(at + 14); must(held, { ...bus, minutes: 3 }); const left = run(gone, 'shelter', 1100)!, on = run(held, 'shelter', 1103)!; assert.ok(left.riders < plain.riders - 5, `${left.riders} of ${plain.riders}`); assert.equal(on.riders, plain.riders); console.log(`# ${plain.riders} for the 6:20. The boat stands: ${left.riders} on it if it goes, ${on.riders} if it stands too`);
  // Whoever was coming over for it is still on that side when it has gone, and gets home later. Everybody the record says missed it did.
  const missed = gone.events({ kinds: ['missed'], since: at, limit: 99 }).find(x => /6:20 bus/.test(x.note ?? ''))!; assert.ok(missed.who.length > 5); assert.ok(missed.why.includes(e.id)); for (const p of missed.who) { assert.notEqual(day(gone, p), day(a, p)); assert.ok(!['bus'].includes(gone.whereabouts(p, at + 25).spot)); }
  const touched = new Set([...e.who, ...missed.who]); let same = 0; for (const p of a.living()) { if (day(gone, p) === day(a, p)) same++; else assert.ok(touched.has(p) || gone.day(p, at).some(x => x.expectedBy && touched.has(x.expectedBy)) || a.day(p, at).some(x => x.expectedBy && touched.has(x.expectedBy)) || a.person(p)!.household.some(q => touched.has(q)), `${p} was nowhere near it`); } assert.ok(same > a.living().length - 60, `${a.living().length - same} evenings are different`);
  // Yesterday is how it was, and on Monday it goes at ten past.
  for (const t of [gone, held]) { assert.deepEqual(t.runs(at - DAY), a.runs(at - DAY)); t.advance(START + 3 * DAY + 60); assert.ok(t.runs(t.now).some(r => r.from === 'yardPierHead' && r.at === 1090)); assert.deepEqual(faults(t), []); }
});

test('the bank waits, and a man who only wants the building gets it', () => {
  for (const seed of towns(2, 1, x => /for the building empty/.test((x.tell({ k: 'works', set: { owner: 'astley' }, by: GUS }) as { why?: string }).why ?? ''))) {
    const t = town(seed, 1), sale = t.now; never(t, { k: 'works', set: { owner: 'astley' }, by: GUS }, /more for the building empty/); must(t, { k: 'works', set: { owner: 'astley' }, by: GUS, asked: true }); t.advance(START + 9 * YEAR);
    const l = t.history!('works', { since: sale + 1, most: 2000 })!.pages, up = l.find(e => /^notice given/.test(e.note ?? ''))!, shut = l.find(e => e.kind === 'closed')!; assert.ok(up && shut && shut.t > up.t, 'he has it empty, and gives notice first'); assert.ok(up.t - sale > 1.9 * YEAR, 'but not at once'); assert.match(shut.note ?? '', /for rent/); assert.deepEqual(faults(t), []);
  }
  // While it waits, nobody shuts it for what it owes, and nobody owes less for that.
  for (const seed of towns(4, 6, x => x.events({ kinds: ['closed'] }).length)) { const b = town(seed); must(b, { k: 'lets', until: START + 7 * YEAR }); b.advance(START + 6 * YEAR); assert.ok(b.census().worksOpen, `town ${seed}: shut while the bank waited`); assert.deepEqual(b.events({ kinds: ['closed'] }), []); assert.deepEqual(faults(b), []); }
});

test('one job each: taken, thought better of, started, left and passed on', () => {
  const t = town(7); t.advance(START + 60 * DAY + 600); const p = idle(t), others = [idle(t, 1), idle(t, 2)], day = wednesday(t.now + 9 * DAY);
  for (const [c, why] of [[{ start: 900, end: 700 }, /Nobody works those hours/], [{ start: 60, end: 1200 }, /Nobody works those hours/], [{ wage: -1 }, /not a wage/], [{ firm: 'circus' as never }, /no such firm/], [{ spot: 'moon' as never }, /Nobody knows where that is/]] as const) never(t, shop(p, c), why); never(t, shop(PIM), /Pim is \d\./); never(t, { k: 'quit', who: p }, /has no job to leave/);
  // Yes, and then no.
  must(t, shop(p)); const plan = t.plate(p)!.starting!; assert.equal(plan.role, 'shop assistant'); assert.deepEqual([plan.start, plan.end, plan.wage], [540, 1020, 162_000]); assert.ok(plan.from > t.now && plan.from < t.now + 5 * DAY); assert.equal(t.person(p)!.job, null, 'not until the day'); const no = must(t, { k: 'quit', who: p }).event; assert.match(t.event(no)!.note ?? '', /changed their mind/); assert.equal(t.plate(p)!.starting, undefined);
  // Yes, and then something better before it began. The first place is somebody else's again.
  must(t, shop(p)); must(t, { k: 'hire', who: p, firm: 'repair', role: 'repairer', spot: 'repair', start: 600, end: 1080, wage: 210_000 }); assert.equal(t.plate(p)!.starting!.role, 'repairer'); assert.deepEqual(faults(t), []);
  t.advance(day + 720); assert.equal(t.person(p)!.job!.role, 'repairer'); assert.equal(t.whereabouts(p, day + 720).doing, 'working'); assert.equal(t.whereabouts(p, day + 720).spot, 'repair'); assert.notEqual(t.whereabouts(p, day - 21 * DAY + 720).doing, 'working', 'three weeks ago they had no work'); must(t, { k: 'retire', who: p }); assert.equal(t.person(p)!.job, null); assert.equal(t.events({ who: p, limit: 1 })[0].kind === 'retired' || t.events({ who: p }).some(e => e.kind === 'retired' && e.t === t.now), true); never(t, { k: 'retire', who: p }, /stopped a while ago/);
  // The works does not take somebody on because a scene said so and send them home again a fortnight later.
  for (const [k, q] of others.entries()) must(t, { k: 'hire', who: q, firm: 'works', role: k ? 'stores hand' : 'airframe mechanic', spot: 'floor', start: 540, end: 1080, wage: 300_000 }); t.advance(t.now + 200 * DAY); if (t.works.open) for (const q of others) { const e = t.events({ who: q, kinds: ['letgo'] }); assert.deepEqual(e, [], `${q} was let go`); }
  assert.deepEqual(faults(t), []);
});

test('somebody gives up the ferry and Pim takes it on, and there is one of them at the wheel', () => {
  const t = town(7), role = { firm: 'crossing', role: 'pilot', spot: 'wheelhouse', start: 750, end: 1190, wage: 310_000 } as const; must(t, { k: 'stay', who: PIM, until: START + 14 * YEAR }); must(t.clone(), { k: 'retire', who: NELL }); never(t, { k: 'hire', who: PIM, ...role }, /Pim is 8/); t.advance(START + 11 * YEAR);
  const pilots = (): number[] => t.living().filter(p => { const j = t.person(p)!.job; return j?.role === 'pilot' && j.end === 1190; }), home = (): boolean => t.whereabouts(pilots()[0], t.now).note === 'ill in bed'; let day = wednesday(t.now + DAY); t.advance(day + 820); for (let k = 0; k < 6 && home(); k++) { day += 7 * DAY; t.advance(day + 820); } const before = pilots(); assert.equal(before.length, 1); assert.equal(t.whereabouts(before[0], t.now).spot, 'wheelhouse');
  // If nobody has stepped down, whoever has the wheel loses it over this, and the journal says so.
  const u = t.clone(), e = must(u, { k: 'hire', who: PIM, ...role }).event, lost = u.events({ who: before[0], kinds: ['letgo'], since: u.now })[0]; assert.equal(lost.why[0], e); assert.match(lost.note ?? '', /one wheel/); assert.equal(u.person(before[0])!.job, null); u.advance(day + 14 * DAY + 820); assert.deepEqual(u.living().filter(p => { const j = u.person(p)!.job; return j?.role === 'pilot' && j.end === 1190; }), [PIM]); assert.deepEqual(faults(u), []);
  must(t, { k: 'retire', who: before[0] }); must(t, { k: 'hire', who: PIM, ...role }); t.advance(day + 14 * DAY + 820); assert.deepEqual(pilots(), [PIM], 'the place there was, not a second one'); assert.equal(t.whereabouts(PIM, t.now).spot, 'wheelhouse'); assert.notEqual(t.whereabouts(before[0], t.now).spot, 'wheelhouse'); assert.equal(t.whereabouts(before[0], day + 800).spot, 'wheelhouse', 'and a fortnight ago it was still the other one'); assert.deepEqual(faults(t), []);
});

test('moving house: who comes along, what has to fit, and what it does to getting to work', () => {
  const t = town(7); t.advance(START + 60 * DAY + 600); const empty = t.homes({ vacant: true }), big = empty.filter(h => h.rooms > 3), tiny = empty.find(h => h.rooms === 1)!, family = t.living().find(p => { const v = t.person(p)!; return p > 63 && v.household.length > 4 && v.cash > 500_000 && v.age > 25 && v.ties.some(x => x.kind === 'partner'); })!, v = t.person(family)!, mate = v.ties.find(x => x.kind === 'partner')!.to, kids = v.household.filter(q => t.person(q)!.age < 16);
  assert.ok(big.length && tiny && kids.length); never(t, { k: 'house', who: family, home: nobody }, /no such address/); never(t, { k: 'house', who: family, home: v.home!.id }, /lives there/); never(t, { k: 'house', who: family, home: t.person(KIT)!.home!.id }, /Somebody lives there/); never(t, { k: 'house', who: family, home: tiny.id }, /There is no room there for \d/); never(t, { k: 'house', who: kids[0], home: big[0].id }, /is \d+\./);
  const home = big.find(h => h.rent < v.cash)!, e = must(t, { k: 'house', who: family, home: home.id }).event; assert.ok(t.events({ who: family, since: t.now }).some(x => x.id === e && x.kind === 'moved')); for (const q of [family, mate, ...kids]) assert.equal(t.person(q)!.home!.id, home.id, `${q} came too`); assert.ok(!t.homes({ vacant: true }).some(h => h.id === home.id)); assert.deepEqual(faults(t), []); never(t, { k: 'house', who: KIT, home: home.id }, /Somebody lives there/);
  assert.notEqual(t.whereabouts(family, t.now - DAY).spot === home.spot && v.home!.spot !== home.spot && t.whereabouts(family, t.now - DAY).doing === 'home', true, 'last night was at the old place'); t.advance(t.now + 30 * DAY); assert.deepEqual(faults(t), []);
});
