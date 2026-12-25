// The town against rules worked out separately. A few years at a time here, and
// a hundred towns for thirty years in tools/hostile.ts, through the same checks.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import { SPOTS, type SpotId } from '../../src/core/places.ts';
import { Day, NO_SEAT, T_HOP1, T_MISSED, T_READY1, T_READY2, T_RUN1, T_RUN2, T_WHO, T_WHY, WIDE } from '../../src/core/town/day.ts';
import { Town } from '../../src/core/town/index.ts';
import type { State } from '../../src/core/town/state.ts';
import type { TownCommand } from '../../src/core/town/types.ts';
import { faults, tables } from '../town/kit.ts';
import { dice } from './kit.ts';
import { hm, LAWS, watch, type Law, type Watched } from './laws.ts';

const state = (t: Town): State => tables(t) as unknown as State;
/** All the money there is, wherever it is. */
const cents = (t: Town): number => { const s = state(t); let n = 0; for (let h = 1; h <= s.houses.n; h++) n += s.houses.cash[h]; for (const a of s.account) n += a; return n; };

const DEFECT: Partial<Record<Law, string>> = { met: 'DEFECT 13: hearing of somebody counts as meeting them', dead: 'DEFECT 11 and 14: the dead break promises and are paid', boats: 'DEFECT 10: people asleep on one side are booked on a boat from the other', day: 'DEFECT 10, 22 and 23: they turn up on the other side without having crossed, or at home without having walked' };
let watched: Watched[] = [];
test('two whole towns for three years and three small ones for seven, watched all the way', () => {
  const days = (seed: number) => (y: number): number[] => { const d = dice('days', seed, y); return Array.from({ length: 2 }, () => d(364)); };
  watched = [...[101, 9].map(s => watch(s, 3, { days: days(s), beliefs: true, again: true })), ...[1, 3, 48].map(s => watch(s, 7, { days: days(s), beliefs: true, again: true }, s === 48 ? 120 : 240))];
  const n = (k: string): number => watched.reduce((a, w) => a + (w.counts[k] ?? 0), 0); console.log(`# ${watched.reduce((a, w) => a + w.wakes, 0)} wake-ups, ${watched.reduce((a, w) => a + w.events, 0)} events, ${n('minutes')} minutes with everybody looked for in every place, ${n('days followed')} whole days followed, ${n('runs')} sailings and buses, ${n('told') + n('saw')} things come to be known`); assert.equal(watched.length, 5);
});
for (const law of Object.keys(LAWS) as Law[]) test(LAWS[law], () => { const l = watched.flatMap(w => w.broken.filter(b => b.law === law).map(b => `town ${w.seed}, ${b.n} times: ${b.first.join(' | ')}`)); assert.deepEqual(l, [], DEFECT[law] ?? 'a law that has always held'); });

test('money that is lent leaves one purse and arrives in another, to the cent, and comes back the same way', () => {
  // A ledger kept from what the journal says, beside the purses themselves, one wake-up at a time.
  let lent = 0, back = 0, total = 0, traced = 0; for (const seed of [7, 12]) {
    const t = Town.create(seed, { residents: 900 }), purse = (): Float64Array => { const s = state(t); return Float64Array.from({ length: s.houses.n + 1 }, (_, h) => h ? s.houses.cash[h] : 0); }; let was = purse(), known = t.events().length; const owed = new Map<string, number[]>();                    // two people can owe each other for more than one month at once
    for (const end = START + 4 * YEAR; !t.advance(end, 1) || t.now < end;) {
      const s = state(t), n = t.census().events; if (n === known) { was = purse(); continue; } const now = purse(), news = Array.from({ length: n - known }, (_, i) => t.event(known + i + 1)!); known = n;
      for (const e of news) {
        const [a, b] = e.who, ha = s.people.house[a], hb = s.people.house[b]; if (e.kind === 'gave' && e.note === 'toward the rent') { lent++; total += e.n!; assert.equal(now[ha] - (was[ha] ?? 0), -e.n!, `${a} lent ${e.n} on day ${(e.t / DAY).toFixed(1)}`); owed.set(`${b}>${a}`, [...(owed.get(`${b}>${a}`) ?? []), e.n!]);
          // Whatever the borrower was short of, and whatever they had after all, is with whoever owns the place by the same minute.
          const own = t.person(b)!.home!.owner, o = own ? t.person(own) : undefined, hl = own ? s.people.house[own] : 0; if (o && o.died === undefined && o.left === undefined && o.job?.firm !== 'astley' && hl && hl !== ha && hl !== hb) { traced++; assert.equal(now[hl] - (was[hl] ?? 0), e.n! - (now[hb] - (was[hb] ?? 0)), `${own} got their rent from ${b}`); } }
        if (e.kind === 'kept' && e.note?.startsWith('to pay back')) { back++; const c = now[hb] - (was[hb] ?? 0); assert.equal(now[ha] - (was[ha] ?? 0), -c, `${a} paid ${b} back`); assert.equal(e.note, `to pay back $${Math.round(c / 100)}`); const l = owed.get(`${a}>${b}`); if (l) { const i = l.indexOf(c); assert.ok(i >= 0, `${a} gave ${b} ${c}, and owed ${l}`); l.splice(i, 1); } }
      }
      was = now;
    }
  }
  console.log(`# ${lent} loans, $${Math.round(total / 100)}, ${traced} of them followed to the landlord’s purse, ${back} paid back`); assert.ok(lent > 40 && back > 3 && traced > 15);
});

test('whoever is first on the pier gets on, the exact minute is in time, the next one is not, and lots are drawn fairly', () => {
  let boats = 0, full = 0, exact = 0, after = 0, drawn = 0; const won = new Map<string, [number, number, number]>();
  // Seven towns, six of them with a pier that is too full some mornings. One town by itself has some twenty people who draw often, and one fair lottery in a hundred among twenty people looks crooked.
  for (const [seed, years] of [[3, 3], [4, 3], [9, 3], [10, 3], [11, 3], [18, 3], [25, 3]]) {
    const t = Town.create(seed); for (let d = START / DAY; d < START / DAY + years * 365; d++) {
      t.advance(d * DAY + 300); const s = state(t), day = new Day(s, d), R = day.rec, on = new Map<number, [number, number][]>(), left = new Map<number, [number, number, number][]>();
      for (let i = 0; i < day.n; i++) { const o = i * WIDE, p = R[o + T_WHO]; for (const [run, ready] of [[T_RUN1, T_READY1], [T_RUN2, T_READY2]]) { const r = R[o + run] - 1; if (r >= 0) on.set(r, [...(on.get(r) ?? []), [p, R[o + ready]]]); } const m = R[o + T_MISSED] - 1; if (m >= 0) left.set(m, [...(left.get(m) ?? []), [p, R[o + (day.byId[m]?.hop === R[o + T_HOP1] - 1 ? T_READY1 : T_READY2)], R[o + T_WHY]]]); }
      for (const r of day.list) {
        const l = on.get(r.id) ?? [], out = left.get(r.id) ?? []; boats++; assert.ok(l.length <= r.seats, `${l.length} on ${r.seats} seats`); assert.equal(l.length, day.riders[r.id]); const last = Math.max(...l.map(x => x[1])); for (const [p, ready] of l) { assert.ok(ready <= r.at, `${p} was ready at ${hm(ready)} for the ${hm(r.at)}`); if (ready === r.at) exact++; }
        for (const [p, ready, why] of out) if (why === NO_SEAT) { assert.equal(l.length, r.seats, 'nobody is left behind by a boat with room in it'); assert.ok(ready >= last, `${p} was there at ${hm(ready)}, before somebody who got on at ${hm(last)}`); if (ready === last) drawn++; } else if (ready === r.at + 1) after++; if (out.some(x => x[2] === NO_SEAT)) full++;
        // Everybody who was there in the minute the last seat went had the same chance of it.
        const lucky = l.filter(x => x[1] === last).map(x => x[0]), not = out.filter(x => x[2] === NO_SEAT && x[1] === last).map(x => x[0]), chance = lucky.length / (lucky.length + not.length); if (not.length) for (const q of [...lucky, ...not]) { const w = won.get(`${seed}/${q}`) ?? [0, 0, 0]; w[0] += Number(lucky.includes(q)) - chance; w[1] += chance * (1 - chance); w[2]++; won.set(`${seed}/${q}`, w); }
      }
    }
  }
  // How far each of them is from what they had coming, in standard deviations. A fair draw makes the squares of these average about one.
  const often = [...won.values()].filter(w => w[1] >= 1.5).map(w => w[0] / Math.sqrt(w[1])), far = Math.max(...often.map(Math.abs)), spread = often.reduce((a, z) => a + z * z, 0) / often.length; console.log(`# ${boats} departures, ${full} of them full, ${exact} people aboard in the very minute it left, ${after} one minute too late, ${drawn} left behind by lot; the ${often.length} who drew most often are at most ${far.toFixed(1)} standard deviations from their share, and ${spread.toFixed(2)} on average (squared)`);
  assert.ok(exact > 20 && after > 5 && drawn > 20 && often.length > 90, `${often.length} people who drew often, so this says little. Try other towns`); assert.ok(far < 4 && spread < 1.4 && spread > .7, 'it is a lottery and not a list');
});

test('nobody knows a thing before somebody who knew it had said it to them, followed one wake-up at a time', () => {
  // Between two wake-ups nothing happens, so whoever passes something on has to have had it already when this one began, or to have been there.
  let told = 0, saw = 0, moments = 0; const wrong: string[] = [];
  for (const seed of [3, 11, 21]) {
    const t = Town.create(seed, { residents: 240 }), P = state(t).people as unknown as { n: number; bFact: Int32Array; bRoot: Int32Array; bFrom: Int32Array; bAt: Int32Array }, W = 12, copy = (): { fact: Int32Array; root: Int32Array; at: Int32Array; n: number } => { const p = state(t).people as unknown as typeof P, m = (p.n + 1) * W; return { fact: p.bFact.slice(0, m), root: p.bRoot.slice(0, m), at: p.bAt.slice(0, m), n: p.n }; }; let was = copy();
    for (const end = START + 3 * YEAR; !t.advance(end, 1) || t.now < end;) {
      const p = state(t).people as unknown as typeof P; moments++; let moved = false; const learnt: [number, number, number, number][] = [];
      for (let i = W, z = (p.n + 1) * W; i < z; i++) if (p.bFact[i] !== (was.fact[i] ?? 0) || p.bAt[i] !== (was.at[i] ?? 0)) { moved = true; if (p.bFact[i]) learnt.push([Math.floor(i / W), p.bRoot[i], p.bFrom[i], p.bAt[i]]); }
      const had = (q: number, root: number): boolean => { if (q <= was.n) for (let i = q * W, z = i + W; i < z; i++) if (was.fact[i] && was.root[i] === root) return true; return learnt.some(l => l[0] === q && l[1] === root && l[2] !== q); };
      for (const [who, root, from, at] of learnt) { const e = t.event(root)!; if (at > t.now || e.t > at) wrong.push(`town ${seed}: ${who} knew of ${e.kind} ${root} before it happened`); if (!from) { saw++; continue; } told++; if (!had(from, root) && !e.who.includes(from)) wrong.push(`town ${seed}, ${hm(at)} on day ${Math.floor(at / DAY)}: ${from} told ${who} about ${e.kind} ${root}, and did not know it`); }
      if (moved) was = copy();
    }
  }
  console.log(`# ${moments} moments in three small towns: ${told} things told and ${saw} seen, ${wrong.length} of them out of nowhere`); assert.ok(told > 2000); assert.deepEqual(wrong.slice(0, 5), []);
});

const ODD = [0, 1, -1, 2 ** 31 - 1, 2 ** 31, -(2 ** 31), 2 ** 53, 1e308, NaN, Infinity, -Infinity, 0.5, '5', null, undefined, {}, []] as number[];
test('orders nobody should give: refused in a sentence and without a trace, or carried out and everything still adds up', () => {
  const tally = { taken: 0, refused: 0 }, wrong = new Map<string, string>(), kinds = new Map<string, number>(); const note = (k: string, what: string): void => { if (!wrong.has(`${k}: ${what.slice(0, 40)}`)) wrong.set(`${k}: ${what.slice(0, 40)}`, `${k}: ${what}`); };
  for (const seed of [1, 2, 3, 4]) {
    let t = Town.create(seed, { residents: 240 }); t.advance(START + 200 * DAY); const d = dice('orders', seed); let was = cents(t);
    for (let n = 0; n < 420; n++) {
      const good = t.living(), gone = t.events({ kinds: ['died', 'left'] }).map(e => e.who[0]), who = (): number => [good[d(good.length)], good[d(good.length)], good[d(good.length)], gone[d(gone.length || 1)] ?? 0, ODD[d(ODD.length)]][d(5)], num = (l: number[]): number => d(3) ? l[d(l.length)] : ODD[d(ODD.length)], spot = (): SpotId => (d(5) ? Object.keys(SPOTS)[d(Object.keys(SPOTS).length)] : ['nowhere', '', '__proto__', null, 3][d(5)]) as SpotId, word = (): string => (d(5) ? ['a thing', 'to pay back $5', ''][d(3)] : [null, 7, 'x'.repeat(5000), '__proto__'][d(4)]) as string;
      const all: TownCommand[] = [
        { k: 'works', set: { [['bays', 'first', 'night', 'owner', 'push', 'ride', 'training', 'upkeep', 'nonsense'][d(9)]]: [ODD[d(ODD.length)], 'easy', 'promise', 'voucher', 'cooperative', true, 3][d(7)] }, by: who() } as TownCommand, { k: 'loan', cents: num([100000, 5000000]), by: who() }, { k: 'promise', from: who(), to: who(), what: word(), due: num([t.now + DAY, t.now + 400 * DAY]) }, { k: 'settle', promise: num([1, 2, 3]), kept: !!d(2) }, { k: 'tell', from: who(), to: who(), fact: num([1, 2, 3, 4]), sure: num([50, 100]) }, { k: 'fact', subject: who(), what: word(), value: num([1, 100]), seenBy: d(4) ? [who(), who()] : ODD[d(ODD.length)] as never },
        { k: 'feel', who: who(), about: who(), trust: num([5, -5, 100]), warmth: num([5, -100]), strain: num([1, 100]) }, { k: 'late', who: who(), minutes: num([5, 30, 500]), why: word() }, { k: 'absent', who: who(), until: num([t.now + DAY, t.now + 60]), at: spot() }, { k: 'hire', who: who(), firm: (d(4) ? ['works', 'grocer', 'clinic', 'county', 'astley'][d(5)] : word()) as never, role: word(), start: num([480, 780]), end: num([1020, 1335]), spot: spot(), wage: num([200000, 300000]) }, { k: 'quit', who: who() }, { k: 'retire', who: who() },
        { k: 'die', who: who(), spot: spot() }, { k: 'leave', who: who() }, { k: 'house', who: who(), home: num([1, 5, 50, 100]) }, { k: 'cash', who: who(), cents: num([100, -100, 50000]), note: word() }, { k: 'evidence', crossing: ['counted', 'left behind', 'late', 'petition', 'nonsense'][d(5)] as never, n: num([1, 40]), by: who() }, { k: 'sailing', at: num([400, 700, 1110]), running: !!d(2), by: who() }, { k: 'crossing', way: ['boats', 'bridge', 'call', 'none', 'swim'][d(5)] as never, nights: num([0, 3, 7]), by: who() },
        { k: 'stay', who: who(), until: num([t.now + YEAR]) }, { k: 'remember', who: who(), with: who(), tone: num([50, -50]), note: word() }, { k: 'nonsense' } as never, null as never, {} as never,
      ], c = all[d(all.length)], kind = String((c as { k?: string } | null)?.k), text = JSON.stringify(c, (_, v: unknown) => typeof v === 'number' && !Number.isFinite(v) ? String(v) : v)?.slice(0, 200), before = t.digest(), held = d(6) ? null : t.pack();
      let r; try { r = t.tell(c); } catch (e) { note(kind, `throws ${(e as Error).constructor.name} "${(e as Error).message.slice(0, 80)}" for ${text}`); if (t.digest() !== before) note(kind, `throws and leaves something behind, for ${text}`); continue; }
      if (!r || typeof r.ok !== 'boolean') { note(kind, `answers ${String(r)} to ${text}`); continue; } if (!r.ok) { tally.refused++; if (!/^[A-Z“].*[.”]$/.test(r.why) || /undefined|NaN|null|\[object/.test(r.why)) note(kind, `refuses with "${r.why}" for ${text}`); if (t.digest() !== before) note(kind, `refused and left something behind, for ${text}`); continue; }
      tally.taken++; kinds.set(kind, (kinds.get(kind) ?? 0) + 1); const now = cents(t); if (now !== was) { note(kind, `${now - was} cents from nowhere after ${text}`); was = now; } const f = faults(t); if (f.length) { note(kind, `${f[0]} after ${text}`); t = held ? Town.unpack(held) as Town : Town.create(seed + 100, { residents: 240 }); was = cents(t); }
      const e = t.event(r.event); if (!e) note(kind, `is taken and is not in the journal: ${text}`); else if (e.n !== undefined && !Number.isFinite(e.n) || !Number.isFinite(e.t)) note(kind, `writes ${e.n} in the journal for ${text}`);
      if (d(12) === 0) { try { t.advance(t.now + d(20 * DAY)); } catch (x) { note(kind, `somewhere after ${text} the town stops: ${(x as Error).message.slice(0, 100)}`); t = Town.create(seed + 200, { residents: 240 }); } if (cents(t) !== was) { note(kind, `${cents(t) - was} cents went somewhere in the days after ${text}`); was = cents(t); } }
    }
    try { t.advance(t.now + 300 * DAY); } catch (x) { note('afterwards', (x as Error).message.slice(0, 200)); } if (cents(t) !== was) note('afterwards', 'the money no longer adds up'); for (const f of faults(t)) note('afterwards', f); const u = Town.unpack(t.pack()); if (u.digest() !== t.digest()) note('afterwards', 'it does not come out of the box as it went in');
    for (const p of t.living()) { const v = JSON.stringify(t.person(p), (_, x: unknown) => typeof x === 'number' && !Number.isFinite(x) ? 'NOT A NUMBER' : x); if (v.includes('NOT A NUMBER')) { note('afterwards', `person ${p} has a number that is not one: ${v.slice(Math.max(0, v.indexOf('NOT A NUMBER') - 60), v.indexOf('NOT A NUMBER') + 20)}`); break; } }
  }
  console.log(`# ${tally.taken} odd orders carried out (${[...kinds].map(([k, n]) => `${k} ${n}`).join(', ')}) and ${tally.refused} refused`); assert.deepEqual([...wrong.values()], [], 'DEFECT 15: an order was carried out that ruins the books, or fell over instead of being refused');
});
