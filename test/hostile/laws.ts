// One town, watched for as long as anybody likes, by somebody who believes
// nothing it says about itself. Used by the tests for a few years at a time and
// by tools/hostile.ts for thirty.
//
// Most of what is in here only looks through the public door. The few checks
// that are made at every single wake-up read the tables, for speed, and the
// tables are held up against the public door once a year.
import { CAST, LATER } from '../../src/core/cast.ts';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import { SPOTS, walkMinutes, type SpotId } from '../../src/core/places.ts';
import { Town } from '../../src/core/town/index.ts';
import type { World } from '../../src/core/world.ts';
import { runner } from '../../src/content/runner.ts';
import type { Census, TownEvent, Whereabouts } from '../../src/core/town/types.ts';
import { faults, tables } from '../town/kit.ts';
import { dice } from './kit.ts';

export const LAWS = {
  cents: 'no cent is made or lost, at any single wake-up', whole: 'money is whole cents', purses: 'what the households have is what the town says they have', works: 'the works’ own books add up, and are the other side of the town’s',
  homes: 'households, homes, couples and jobs agree with each other', kin: 'nobody is their own ancestor, or marries too close', born: 'parents were alive, and old enough',
  dead: 'the dead do nothing, own nothing, and are nowhere', met: 'nobody has met anybody since that person died', twice: 'everybody is in exactly one place in every minute', day: 'a day has no holes in it and nobody covers ground faster than they can', boats: 'nobody boards what has gone, or is full', cause: 'every cause is earlier, and there',
  told: 'nobody knows what they had no way of knowing', saw: 'nobody saw what they were not there for', people: 'the count of people is the people', vows: 'a promise is kept, broken or let go when its day comes, and by somebody who is there', someone: 'there is always somebody who could be the next life', steps: 'the same town however it is chopped up',
} as const;
export type Law = keyof typeof LAWS;
export interface Broken { law: Law; n: number; first: string[] }
export interface Year { year: number; living: number; households: number; vacant: number; working: number; seeking: number; children: number; solitary: number; short: number; bridges: number; sailings: number; crossing: string; worksOpen: boolean; /** People who could be the next life. */ lives: number; money: { households: number; firms: number; works: number } }
export interface Watched { seed: number; years: number; residents: number; min: number; max: number; wakes: number; events: number; broken: Broken[]; yearly: Year[]; counts: Record<string, number>; digest: string }
export interface Look {
  /** Days in each year to follow minute by minute. */ days?: (year: number) => number[];
  /** Follow every belief, every day. */ beliefs?: boolean;
  /** Live it again in one go, and in odd pieces, and compare. */ again?: boolean;
  /** Done to the town at the start of each half year. */ hand?: (t: Town, half: number) => void;
  /** Inspect the actual town after collecting its digest and checking every law. */ finished?: (t: Town) => void;
}

const UPROOT = new Set<string>(['moved', 'evicted', 'parted', 'partnered', 'born', 'ill', 'arrived']), FAMOUS = new Set([...CAST, ...LATER].map(p => p.id)), WET = new Set<string>(['ferry', 'launch', 'bus', 'boat', 'wheelhouse']), ALL = Object.keys(SPOTS) as SpotId[];
export const hm = (x: number): string => { const m = ((x % DAY) + DAY) % DAY; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
interface Tables {
  people: { n: number; fate: ArrayLike<number>; gone: ArrayLike<number>; born: ArrayLike<number>; mother: ArrayLike<number>; father: ArrayLike<number>; partner: ArrayLike<number>; house: ArrayLike<number>; tTo: Int32Array; tMet: Int32Array; bFact: Int32Array; bRoot: Int32Array; bFrom: Int32Array; bAt: Int32Array; bValue: Int32Array };
  houses: { n: number; cash: ArrayLike<number>; size: ArrayLike<number>; home: ArrayLike<number> }; account: ArrayLike<number>;
}
const inside = (t: Town): Tables => tables(t) as unknown as Tables;
const TIES = 12, BELIEFS = 12;

export function watch(seed: number, years: number, look: Look = {}, residents?: number): Watched {
  const t = Town.create(seed, { residents }), found = new Map<Law, Broken>(), counts: Record<string, number> = {}, count = (k: string, n = 1): void => { counts[k] = (counts[k] ?? 0) + n; };
  const no = (law: Law, what: string): void => { const b = found.get(law) ?? { law, n: 0, first: [] }; b.n++; if (b.first.length < 3) b.first.push(what); found.set(law, b); };
  const start = t.living().length, yearly: Year[] = [], cents = sum(inside(t)), opened = t.works.books(), held = t.money().works, first = START, lives: number[] = []; let wakes = 0, min = start, max = start, known = snap(t), half = 0;
  for (let y = 0; y < years; y++) {
    const pick = new Set((look.days?.(y) ?? []).map(d => first + (y * 365 + d) * DAY));
    for (let d = 0; d < 365; d++) {
      const day = first + (y * 365 + d) * DAY; if (d === 0 || d === 182) look.hand?.(t, half++);
      // One wake-up at a time, and the whole town's money counted after every one of them. The last minute of the day
      // is taken whole, because a town asked for one wake-up at a time says it has arrived before it has (see defects.test.ts).
      for (let done = false, to = day + DAY - 1; !done || to === day + DAY - 1;) { if (done) { t.advance(to = day + DAY); } else done = t.advance(to, 1); wakes++; const s = inside(t), n = sum(s); if (n !== cents) { no('cents', `${hm(t.now)} on day ${day / DAY}: ${n - cents} cents from nowhere`); break; } if (d % 30 === 0) for (let h = 1; h <= s.houses.n; h++) if (!Number.isInteger(s.houses.cash[h])) { no('whole', `household ${h} has ${s.houses.cash[h]} on day ${day / DAY}`); break; } }
      if (look.beliefs) known = gossip(t, known, d % 23 === 0, no, count);
      // A day that has been lived is a day that can be looked back on.
      if (pick.has(day)) minutes(t, day, no, count, dice('minutes', seed, day));
      if (d % 30 === 29) { const n = t.living().length; if (n < min) min = n; if (n > max) max = n; }
    }
    yearly.push(birthday(t, y + 1, lives, no, count));
  }
  const events = t.events(); causes(events, no, count); afterwards(t, events, no, count); books(t, opened, held, no); descent(t, events, no, count); vows(t, no, count); if (look.beliefs) seen(t, no, count);
  const digest = t.digest();
  if (look.again) { const whole = Town.create(seed, { residents }), d = dice('pieces', seed); if (!look.hand) { whole.advance(first + years * YEAR); if (whole.digest() !== digest) no('steps', 'lived in one go it is another town'); const odd = Town.create(seed, { residents }); let u: Town = odd; for (let to = first; to < first + years * YEAR;) { to = Math.min(first + years * YEAR, to + 1 + d(YEAR)); while (!u.advance(to - 1, 1 + d(9000))); u.advance(to); const how = d(4); if (how === 0) u = u.clone(); else if (how === 1) u = Town.unpack(structuredClone(u.pack())); else if (how === 2) { u.census(); u.present('ferry', u.now - d(DAY)); u.whereabouts(1 + d(start), u.now + d(3 * DAY)); u.plate(1 + d(start)); } } if (u.digest() !== digest) no('steps', 'lived in odd pieces, copied and put away on the way, it is another town'); } }
  look.finished?.(t);
  return { seed, years, residents: start, min, max, wakes, events: events.length, broken: [...found.values()], yearly, counts, digest };
}
const sum = (s: Tables): number => { let n = 0; const c = s.houses.cash; for (let h = s.houses.n; h > 0; h--) n += c[h]; for (let f = 0; f < s.account.length; f++) n += s.account[f]; return n; };
export type Say = (law: Law, what: string) => void; export type Count = (k: string, n?: number) => void;

// ---- once a year
function birthday(t: Town, year: number, lives: number[], no: Say, count: Count): Year {
  for (const f of faults(t)) no('homes', `year ${year}: ${f}`);
  const c: Census = t.census(), people = t.living(), m = t.money(), s = inside(t); if (c.living !== people.length) no('people', `year ${year}: ${c.living} counted, ${people.length} there`);
  // The public door against the tables, and one purse to a household.
  const purses = new Map<number, number>(); let next = 0, able = 0; 
  for (const p of people) {
    const v = t.person(p)!; if (!v.home) { no('homes', `year ${year}: ${p} lives nowhere`); continue; } if (v.died !== undefined || v.left !== undefined) no('dead', `year ${year}: ${p} is counted and is gone`); purses.set(v.home.id, v.cash);
    if (!v.household.includes(p)) no('homes', `year ${year}: ${p} is not in their own household`); if (v.home.owner && t.person(v.home.owner)?.died !== undefined) no('dead', `year ${year}: home ${v.home.id} belongs to ${v.home.owner}, who is dead`);
    for (const x of v.ties) { const o = t.person(x.to); if (!o) { no('kin', `year ${year}: ${p} knows ${x.to}, who never was`); continue; } if (x.to === p) no('kin', `year ${year}: ${p} knows themselves`); const gone = o.died ?? o.left; if (gone !== undefined && o.died !== undefined && x.met > gone) no('met', `year ${year}: ${p} met ${x.to} ${Math.round((x.met - gone) / DAY)} days after they died`); }
    for (const q of v.memories) { if (q.t > t.now) no('cause', `year ${year}: ${p} remembers tomorrow`); }
    if (FAMOUS.has(p) || lives.includes(p) || v.age < 17 || v.age > 68) continue; able++; const score = (v.job && SPOTS[v.job.spot].bank === 'yard' ? 60 : 0) + v.ties.length * 2 + v.household.length; if (!next || score * 10000 - p > nextScore) { next = p; nextScore = score * 10000 - p; }
  }
  // Every tenth year, the game's own way of finding them as well.
  if (year % 10 === 0) { const r = runner({ town: t, seed: t.seed, story: { lives: lives.map(who => ({ who })) } } as unknown as World, t.now), v = t.person(r); if (!r || !v?.home || v.died !== undefined || lives.includes(r) || FAMOUS.has(r)) no('someone', `year ${year}: the game finds ${r}`); }
  for (const p of people) if (t.person(p)!.age > 112) no('people', `year ${year}: ${p} is ${t.person(p)!.age}`);
  nextScore = -Infinity; if (!next) no('someone', `year ${year}: nobody`); else lives.push(next);
  let held = 0; for (const n of purses.values()) held += n; if (held !== m.households) no('purses', `year ${year}: ${held} in their purses and ${m.households} in the town’s`); for (let h = 1; h <= s.houses.n; h++) if (!s.houses.size[h] && s.houses.cash[h]) no('dead', `year ${year}: ${s.houses.cash[h]} cents left in a house nobody lives in, ${h}`);
  count('evictions', t.events({ kinds: ['evicted'], since: t.now - YEAR }).length);
  return { year, living: c.living, households: c.households, vacant: c.vacant, working: c.working, seeking: c.seeking, children: c.children, solitary: c.solitary, short: c.short, bridges: c.bridges, sailings: c.sailings, crossing: c.crossing, worksOpen: c.worksOpen, lives: able, money: { households: m.households, firms: m.firms, works: m.works } };
}
let nextScore = -Infinity;

/** Every promise there ever was, by its number. */
export function vows(t: Town, no: Say, count: Count): void {
  for (let v = 1; ; v++) { const p = t.promise(v); if (!p) return; count('promises ' + p.state); const [a, b] = [t.person(p.from), t.person(p.to)]; if (!a || !b || p.from === p.to) { no('vows', `promise ${v} is between ${p.from} and ${p.to}`); continue; }
    if (p.state === 'open' && p.due < t.now - DAY) no('vows', `promise ${v} (${p.what}) was due on day ${(p.due / DAY).toFixed(1)} and is still open`); const e = t.event(p.event); if (!e || e.kind !== 'promised' || e.t !== p.made) no('vows', `promise ${v} was never made`);
    if (p.state === 'kept' || p.state === 'broken') { const e = t.event(p.answer ?? 0); if (!e || e.kind !== p.state || e.t < p.made) no('vows', `promise ${v} is ${p.state} and nobody saw it`); else if ((a.left ?? Infinity) < e.t || (b.left ?? Infinity) < e.t) count(`promises ${p.state} by or to somebody who had moved away`); } }
}

// ---- one day, minute by minute
function minutes(t: Town, day: number, no: Say, count: Count, d: (n: number) => number): void {
  const runs = t.runs(day), trips = t.journeys(day), living = t.living(), here = new Set(living), when = new Set<number>(), boats = runs.filter(r => r.id < 16); for (let i = 0; i < 3 && boats.length; i++) { const r = boats[d(boats.length)]; for (const m of [r.at - 1, r.at, r.arrives - 1, r.arrives]) when.add(m); } for (let i = 0; i < 6; i++) when.add(d(DAY));
  // Everybody counted, everywhere at once.
  for (const m of when) {
    const at = day + m, spot = new Map<number, string>(); for (const s of ALL) for (const w of t.present(s, at, Infinity)) { if (spot.has(w.pid)) no('twice', `${w.pid} is at ${spot.get(w.pid)} and ${s} at ${hm(at)} on day ${day / DAY}`); spot.set(w.pid, s); if (!here.has(w.pid)) { const v = t.person(w.pid), gone = v?.died ?? v?.left ?? 0; if (gone < at) no('dead', `${w.pid} is at ${s} at ${hm(at)} on day ${day / DAY}, and went on day ${(gone / DAY).toFixed(2)}`); } }
    for (const p of living) { const v = spot.get(p); if (!v) { if ((t.person(p)?.born ?? 0) <= at && !newHere(t, p, at)) no('twice', `${p} is nowhere at ${hm(at)} on day ${day / DAY}`); } }
    for (let i = 0; i < 60; i++) { const p = living[d(living.length)], w = t.whereabouts(p, at); if (spot.has(p) && spot.get(p) !== w.spot) no('twice', `${p} is seen at ${spot.get(p)} and says they are at ${w.spot}, ${hm(at)} on day ${day / DAY}`); if (w.since > at || w.until <= at) no('twice', `${p} is there from ${hm(w.since)} to ${hm(w.until)}, and it is ${hm(at)}`); }
    count('minutes'); count('sightings', spot.size);
  }
  // Everybody in the last minute of the night before and the first one of this day. Each day is laid out by itself, and this is where they have to meet.
  const eve = new Map<number, Whereabouts>(), first = new Map<number, Whereabouts>(); for (const s of ALL) { for (const w of t.present(s, day - 1, Infinity)) eve.set(w.pid, w); for (const w of t.present(s, day + 1, Infinity)) first.set(w.pid, w); }
  for (const [p, a] of eve) { const b = first.get(p); count('midnights'); if (!b || a.spot === b.spot || WET.has(a.spot) || WET.has(b.spot)) continue; const far = walkMinutes(a.spot, b.spot); if (far <= 3) continue; if (uprooted(t, p, day - DAY) || uprooted(t, p, day)) count('jumps on a day they moved house or were taken to the clinic'); else no('day', `${p} is ${a.doing} at ${a.spot} at 23:59 on day ${day / DAY - 1}${a.note ? ` (${a.note})` : ''}, and ${b.doing} at ${b.spot} at 0:01${b.note ? ` (${b.note})` : ''}, ${far === Infinity ? 'over the water' : `${far} minutes’ walk away`}`); }
  // Every boat: who is aboard, how many it holds, and whether they were there to catch it.
  for (const r of runs) {
    count('runs'); count('riders', r.riders); count('left behind', r.left); if (r.riders > r.seats) no('boats', `${r.riders} on ${r.seats} seats at ${hm(r.at)} on day ${day / DAY}`); if (r.id >= 16) continue;
    const deck: SpotId = r.seats === 12 ? 'launch' : 'ferry', deckhands = t.present(deck, day + r.at, Infinity).filter(w => w.doing === 'working').length, aboard = (m: number): number[] => t.present(deck, day + m, Infinity).filter(w => w.doing !== 'working').map(w => w.pid), on = aboard(r.at), late = aboard(r.arrives - 1).filter(p => !on.includes(p)), before = new Set(t.present(r.from, day + r.at - 1, Infinity).map(w => w.pid));
    if (r.riders > on.length + deckhands) count('counted as riders and not aboard', r.riders - on.length - deckhands); if (on.length > r.seats) no('boats', `${on.length} aboard the ${hm(r.at)} on day ${day / DAY}, and it has ${r.seats} seats`);
    // Somebody taken ill at work, or back from the clinic, or moving house, goes by a boat that was counted at dawn.
    if (r.riders < on.length || r.riders > on.length + deckhands) { const sick = on.filter(p => uprooted(t, p, day) || uprooted(t, p, day - DAY) || t.day(p, day).some(s => /ill in bed|at the clinic/.test(s.note ?? ''))).length; if (sick) count('aboard and never counted, on a day they were ill or moved house', sick); if (r.riders < on.length - sick || r.riders > on.length + deckhands) no('boats', `${on.length} aboard the ${hm(r.at)} on day ${day / DAY}, and it says ${r.riders}`); } for (const p of late) no('boats', `${p} got on the ${hm(r.at)} on day ${day / DAY} after it left`); for (const p of on) if (!before.has(p)) { const w = t.whereabouts(p, day + r.at - 1); if (w.doing === 'commuting' && walkMinutes(w.spot, r.from) <= 1) count('stepped aboard in the very minute it left'); else no('boats', `${p} was not at ${r.from} a minute before the ${hm(r.at)} on day ${day / DAY}`); }
    const turned = trips.filter(j => j.missed === r.at && j.from !== j.to && SPOTS[j.from].bank === SPOTS[r.from].bank && j.why === 'no seat').length; if (turned) count('no seat', turned); if (turned && r.riders < r.seats) no('boats', `the ${hm(r.at)} on day ${day / DAY} turned ${turned} away with ${r.seats - r.riders} seats free`);
  }
  for (const a of boats) for (const b of boats) if (a.id < b.id && a.seats === b.seats && a.from !== b.from && a.at < b.arrives && b.at < a.arrives) no('boats', `one boat, two crossings: ${hm(a.at)} and ${hm(b.at)} on day ${day / DAY}`);
  // Whole days: everybody who crosses the water to work, and some who do not.
  for (const p of living) {
    const v = t.person(p)!, over = v.job && v.home && SPOTS[v.job.spot].bank !== SPOTS[v.home.spot].bank; if (!over && d(90)) continue; const l = t.day(p, day); count('days followed'); if (!l.length) continue;
    const say = (i: number): string => `${p} on day ${day / DAY}: ${l.slice(Math.max(0, i - 2), i + 2).map(s => `${hm(s.from)}-${hm(s.until)} ${s.spot} ${s.doing}${s.note ? ` (${s.note})` : ''}`).join(', ')}`;
    if (l[0].from !== day || l[l.length - 1].until !== day + DAY) no('day', `it starts or stops in the wrong place, ${say(0)}`); let last = l[0].doing === 'commuting' ? { ...l[0], until: l[0].from } : l[0];
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i]; if (b.from !== a.until || b.until <= b.from) no('day', `a hole, ${say(i)}`); const round = (a.note ?? '').includes('long way around') || (b.note ?? '').includes('long way around');
      if (WET.has(b.spot) && a.spot !== b.spot && b.doing !== 'working' && !round) { count('boardings'); const wait = b.from - (a.doing === 'waiting' ? a.from : b.from); if (wait <= 1) count('boardings with a minute or less to spare'); if (!runs.some(r => r.at + day === b.from && (r.from === a.spot || walkMinutes(r.from, a.spot as SpotId) <= 1))) { const it = b.note === 'the launch, as a favor' ? favour(t, runs, day, v.age, a.spot as SpotId, b) : 'nothing leaves then'; if (it) no('boats', `${it}, ${say(i)}`); else count('children run home in the launch, as a favor'); } }
      if (b.doing === 'commuting' || WET.has(b.spot)) { if (WET.has(b.spot) || round) last = { ...b, spot: 'ferry' }; continue; }
      if (last.spot !== b.spot && !WET.has(last.spot) && !(v.car && (last.spot === 'station' || b.spot === 'station')) && !round) { const need = walkMinutes(last.spot as SpotId, b.spot as SpotId); if (b.from - last.until < need - 1 && uprooted(t, p, day)) count('jumps on a day they moved house or were taken to the clinic'); else if (need === Infinity) no('day', `over the water with nothing under them, ${say(i)}`); else if (b.from - last.until < need - 1) no('day', `${need} minutes’ walk in ${b.from - last.until}, ${say(i)}`); } last = b;
    }
  }
}
/** The one crossing that is not on the board: when nothing is left to take the children home from school, somebody runs them over. What is wrong with this one, or nothing. */
function favour(t: Town, runs: ReturnType<Town['runs']>, day: number, age: number, from: SpotId, b: { from: number; until: number; spot: string }): string {
  const at = b.from - day, still = runs.filter(r => r.id < 16 && SPOTS[r.from].bank === SPOTS[from].bank && r.at >= at && r.riders < r.seats), aboard = t.present('launch', b.from, Infinity).length;
  if (b.spot !== 'launch' || b.until - b.from !== 16) return 'a favour that is not the launch'; if (age > 19) return `a favour for somebody of ${age}`; if (at < 15 * 60 || at > 16 * 60) return 'a favour long after school'; if (still.length) return `a favour, with room on the ${hm(still[0].at)}`;
  if (runs.some(r => r.id < 16 && r.seats === 12 && r.at < at + 16 && r.arrives > at)) return 'a favour from a launch that is somewhere else'; return aboard > 12 ? `${aboard} aboard the launch, as a favor` : '';
}
/** Something happened that day that puts somebody somewhere else from one minute to the next: a new home, a birth, an accident. The rest of a day like that is patched together, and is only counted. */
const uprooted = (t: Town, p: number, day: number): boolean => t.events({ who: p, since: day, until: day + DAY }).some(e => UPROOT.has(e.kind)) || (t.person(p)?.household ?? []).some(q => q !== p && t.events({ who: q, since: day, until: day + DAY, kinds: ['moved', 'evicted'] }).length > 0);
/** Born, or come to Bellwether, later that same day. */
const newHere = (t: Town, p: number, at: number): boolean => t.events({ who: p, kinds: ['arrived', 'born', 'left', 'died'], since: at - DAY }).some(e => e.t > at) || t.now - DAY < at && t.events({ who: p, kinds: ['arrived', 'born'], since: at - DAY }).length > 0;

// ---- who knows what, and since when
interface Snap { now: number; n: number; fact: Int32Array; root: Int32Array; from: Int32Array; at: Int32Array; ties: Int32Array; house: Int32Array; fate: Uint8Array }
const snap = (t: Town): Snap => { const P = inside(t).people, m = (P.n + 1) * BELIEFS; return { now: t.now, n: P.n, fact: P.bFact.slice(0, m), root: P.bRoot.slice(0, m), from: P.bFrom.slice(0, m), at: P.bAt.slice(0, m), ties: P.tTo.slice(0, (P.n + 1) * TIES), house: Int32Array.from({ length: P.n + 1 }, (_, i) => P.house[i]), fate: Uint8Array.from({ length: P.n + 1 }, (_, i) => P.fate[i]) }; };
const holds = (k: Snap, p: number, root: number): number => { if (p > k.n) return -1; for (let i = p * BELIEFS, z = i + BELIEFS; i < z; i++) if (k.fact[i] && k.root[i] === root) return i; return -1; };
/** Everything anybody has come to believe since yesterday, and how they could have. Now and then, where they both were when it was said. */
function gossip(t: Town, was: Snap, where: boolean, no: Say, count: Count): Snap {
  const now = snap(t);
  for (let p = 1; p <= now.n; p++) for (let i = p * BELIEFS, z = i + BELIEFS; i < z; i++) {
    const f = now.fact[i]; if (!f || now.at[i] <= was.now) continue; const root = now.root[i], had = holds(was, p, root); if (had >= 0 && was.fact[had] === f) { count('heard again'); continue; }
    const fact = t.fact(f), e = t.event(root), at = now.at[i], from = now.from[i], day = (at / DAY).toFixed(2); if (!fact || !e) { no('told', `${p} believes something that never was (${f})`); continue; } if (fact.root !== root || fact.t > at || e.t > at) no('told', `${p} knew of ${e.kind} ${root} on day ${day}, before it happened`);
    if (from) {
      count('told'); if (from === p) no('told', `${p} told themselves`); const gone = t.person(from)?.died ?? t.person(from)?.left; if (gone !== undefined && gone < at) no('dead', `${from} told ${p} something ${Math.round((at - gone) / DAY)} days after going`);
      const their = holds(was, from, root), later = holds(now, from, root); if (their < 0 && later < 0) count('teller has forgotten since'); else if (their < 0 && now.at[later] > at && now.from[later]) count('teller heard it again later that day');
      const near = (k: Snap): boolean => { if (from > k.n) return false; for (let x = from * TIES, y = x + TIES; x < y; x++) if (k.ties[x] === p) return true; return false; }; if (!near(was) && !near(now)) no('told', `${from} told ${p} about ${e.kind} ${root}, and does not know them`);
      if (where) { count('told, and looked at closely'); const a = t.whereabouts(from, at), b = t.whereabouts(p, at); count(a.spot === b.spot ? 'told face to face' : 'told while apart'); if (SPOTS[a.spot]?.bank !== SPOTS[b.spot]?.bank) count('told across the water'); if (a.doing === 'sleeping' || b.doing === 'sleeping') count('told while asleep'); if (a.doing === 'away' || b.doing === 'away') count('told while away'); }
    } else {
      count('saw'); const same = (k: Snap): boolean => p <= k.n && e.who.some(q => q <= k.n && k.house[q] && k.house[q] === k.house[p]); if (e.who.includes(p)) count('saw it because it was them');
      else if (!same(was) && !same(now)) { count(`saw it from another house: ${e.kind}`); }
      if (where && !e.who.includes(p) && e.spot) { const w = t.whereabouts(p, e.t - 1); count(w.spot === e.spot ? 'saw it and was there' : 'saw it and was somewhere else'); if (w.doing === 'sleeping') count('saw it asleep'); }
    }
  }
  return now;
}
function seen(t: Town, no: Say, count: Count): void { for (const p of t.living()) for (const b of t.beliefs(p)) { count('beliefs at the end'); const f = t.fact(b.fact); if (!f || f.root !== b.root || b.t < f.t || b.t > t.now) no('told', `${p} believes ${b.fact} out of order`); if (b.from && !t.person(b.from)) no('told', `${p} had it from nobody`); } }

// ---- at the end
/** Every cause there, earlier in the list and no later in the day. */
export function causes(l: readonly TownEvent[], no: Say, count: Count): void {
  let last = -Infinity; for (const [i, e] of l.entries()) {
    if (e.id !== i + 1) no('cause', `event ${i + 1} is called ${e.id}`); if (e.t < last) no('cause', `${e.kind} ${e.id} comes before the one before it`); last = e.t; if (new Set(e.who).size !== e.who.length) no('cause', `${e.kind} ${e.id} has the same person in it twice`);
    for (const w of e.why) { count('causes'); const c = l[w - 1]; if (!c || w >= e.id || c.t > e.t) { no('cause', `${e.kind} ${e.id} because of ${w}, which is not earlier`); continue; } const ago = e.t - c.t; if (ago > YEAR) count('causes over a year old'); if (ago > 5 * YEAR) count('causes over five years old'); if (ago > 5 * YEAR && e.kind === 'rentshort') count('rent short because of something over five years old'); }
    if (!e.why.length) count('events without a cause');
  }
}
const AFTER = new Set(['rentshort', 'told']);
/** One death each, and nothing after it. */
export function afterwards(t: Town, l: readonly TownEvent[], no: Say, count: Count): void {
  const died = new Map<number, number>(), here = new Set(t.living());
  for (const e of l) {
    for (const p of e.who) { const at = died.get(p); if (at !== undefined && e.kind !== 'died') { if (AFTER.has(e.kind)) count('dead, and mentioned: ' + e.kind); else no('dead', `${p} died on day ${(at / DAY).toFixed(1)} and ${e.kind} (${e.note ?? ''}) on day ${(e.t / DAY).toFixed(1)}`); } }
    if (e.kind === 'died') { count('deaths'); const p = e.who[0]; if (e.who.length !== 1 || died.has(p)) no('dead', `${p} died twice`); died.set(p, e.t); }
  }
  let nth = 0; for (const [p, at] of died) {
    const v = t.person(p); if (!v) { no('dead', `${p} died and is not remembered`); continue; } if (here.has(p) || v.died !== at) no('dead', `${p} died and is still counted`); if (v.job || v.home || v.cash || v.household.length) no('dead', `${p} died and still has a job, a home or money`);
    for (const b of t.beliefs(p)) if (b.t > at) no('dead', `${p} learnt something ${Math.round((b.t - at) / DAY)} days after they died`); for (const m of v.memories) if (m.t > at) no('dead', `${p} remembers something from after they died`); for (const x of v.ties) if (x.met > at) no('dead', `${p} met ${x.to} after they died`);
    if (t.whereabouts(p, t.now).doing !== 'gone') no('dead', `${p} died and is ${t.whereabouts(p, t.now).doing}`); if (nth++ % 12 === 0) { const w = t.whereabouts(p, at + 1); if (w.doing !== 'gone') no('dead', `${p} is ${w.doing} a minute after dying`); }
  }
  for (const v of t.applications()) { const at = died.get(v.who); if (at !== undefined && (v.t > at || (v.decided ?? 0) > at && v.state === 'accepted')) no('dead', `${v.who} was taken on for training after they died`); if (v.decided !== undefined && v.decided < v.t) no('cause', `application ${v.id} was answered before it was made`); }
}
/** The works keeps its own books. They have to add up by themselves, and be the other side of what the town says. */
const IN = ['deposits', 'balances', 'drawn', 'lent', 'capital', 'sales'] as const, OUT = ['wages', 'parts', 'rent', 'running', 'upkeep', 'rides', 'hired', 'interest', 'refunds', 'repaid', 'returned', 'owners'] as const;
function books(t: Town, opened: ReturnType<Town['works']['books']>, held: number, no: Say): void {
  const b = t.works.books(), m = b.moved as unknown as Record<string, number>, was = opened.moved as unknown as Record<string, number>, of = (l: readonly string[]): number => l.reduce((n, k) => n + m[k] - was[k], 0);
  for (const k of [...IN, ...OUT]) if (!Number.isSafeInteger(m[k]) || m[k] < 0) no('works', `${k} is ${m[k]}`); if (b.cash - opened.cash !== of(IN) - of(OUT)) no('works', `cash went up by ${b.cash - opened.cash} and the books say ${of(IN) - of(OUT)}`);
  // Everything that has passed between the works and people who live here, from both sides.
  const town = t.money().works - held, works = of(['lent']) - of(['wages', 'returned', 'owners']); if (town !== works) no('works', `the town says ${town} went to the works and the works says ${works}`);
  const l = t.works.ledger(1000); for (const [i, x] of l.entries()) { const into = Object.values(x.in).reduce((n, v) => n + v, 0), out = Object.values(x.out).reduce((n, v) => n + v, 0); if (x.opening + into - out !== x.closing) no('works', `month ${i} opens with ${x.opening}, takes ${into}, spends ${out} and closes with ${x.closing}`); if (i && l[i - 1].closing !== x.opening) no('works', `month ${i} opens with ${x.opening} and the one before closed with ${l[i - 1].closing}`); }
}
/** Family, from the tables: nobody above themselves, nobody married to blood, every birth to somebody who was there. */
export function descent(t: Town, l: readonly TownEvent[], no: Say, count: Count): void {
  const P = inside(t).people, up = (p: number): number[] => [P.mother[p], P.father[p]].filter(Boolean);
  for (let p = 1; p <= P.n; p++) { let line = up(p); for (let g = 0; g < 8 && line.length; g++) { if (line.includes(p)) { no('kin', `${p} is their own ancestor`); break; } line = [...new Set(line.flatMap(up))]; } for (const m of up(p)) if (P.born[p] - P.born[m] < 15 * YEAR) no('born', `${p} is ${((P.born[p] - P.born[m]) / YEAR).toFixed(1)} years younger than their parent ${m}`); if (P.mother[p] && P.mother[p] === P.father[p]) no('kin', `${p} has one person for both parents`); }
  for (const e of l) {
    if (e.kind === 'born') { const c = e.who[0], v = t.person(c)!; if (v.born !== e.t && Math.abs(v.born - e.t) > DAY) no('born', `${c} was born on another day than their birthday`); for (const m of up(c)) { const at = t.person(m)?.died; if (at !== undefined && at < e.t - (m === P.father[c] ? YEAR : 0)) no('born', `${c} was born after ${m} died`); } }
    if (e.kind === 'partnered') {
      count('couples'); const [a, b] = e.who, ua = up(a), ub = up(b), ga = ua.flatMap(up), gb = ub.flatMap(up), shared = (x: number[], y: number[]): boolean => x.some(q => y.includes(q));
      const how = a === b ? 'themselves' : ua.includes(b) || ub.includes(a) ? 'a parent' : shared(ua, ub) ? 'a brother or sister' : ga.includes(b) || gb.includes(a) ? 'a grandparent' : shared(ua, gb) || shared(ub, ga) ? 'an aunt or uncle' : ''; if (how) no('kin', `${a} is with ${b}, who is ${how}`); else if (shared(ga, gb)) count('couples who are cousins');
      const g = Math.min(t.person(a)!.born, t.person(b)!.born), young = Math.max(t.person(a)!.born, t.person(b)!.born); if (e.t - young < 18 * YEAR) no('kin', `${a} and ${b}, one of them ${((e.t - young) / YEAR).toFixed(1)}`); if (young - g > 30 * YEAR) count('couples thirty years apart');
    }
  }
}
