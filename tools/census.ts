#!/usr/bin/env node
// Counts Bellwether, times it, and lets you look one person, one pair or one queue in the eye.
//   node tools/census.ts --seed 7 --years 30                 thirty years of one town: how many, how they lived, what it cost
//   node tools/census.ts --seeds 1-12 --years 30             one line for each of twelve towns, and the ranges
//   node tools/census.ts --seed 7 --years 10 --who 140       one resident: who they are, who they know, what has happened, yesterday
//   node tools/census.ts --seed 7 --years 10 --tie 140,212   one pair, from both sides
//   node tools/census.ts --seed 7 --years 10 --queue 30      the next thirty things in the diary, or one kind of thing: --queue evict
//   node tools/census.ts --seed 7 --years 10 --sample 30     thirty people yesterday and a year ago, then again after their lives have changed
//   node tools/census.ts --seed 7 --years 10 --hours         what everybody is doing, hour by hour, on a weekday, a Saturday and a Sunday
//   node tools/census.ts --seed 7 --years 10 --pairs         partners living apart and their next appointments
//   node tools/census.ts --seed 7 --years 30 --watches       sample one weekday and one weekend day per month on the boats
//   node tools/census.ts --seed 7 --years 30 --launches      check every scheduled late launch, including cancellations and passenger counts
//   node tools/census.ts --seed 7 --years 3 --late 5         the last five times a boat missed on one bank was somebody else's trouble on the other
//   --on thu looks at the last Thursday and not at yesterday (with --who, --tie and --sample). --whole prints the whole day of everybody in a sample.
//   --residents 240 makes a small town. --way bridge|call|none and --nights 3 change how people get over the water on the first morning.
import { DAY, dateText, START, YEAR } from '../src/core/clock.ts';
import { FERRY_CHANGE, FERRY_OFF, LAUNCH_CHANGE, LAUNCH_OFF } from '../src/core/cast.ts';
import { RESIDENTS, Town } from '../src/core/town/index.ts';
import { AT, DO, FIRM } from '../src/core/town/codes.ts';
import { Looker, T_RUN1, T_RUN2, WIDE } from '../src/core/town/day.ts';
import { State } from '../src/core/town/state.ts';
import { FERRY_SEATS, LAUNCH, LAUNCH_OVER, LAUNCH_SEATS } from '../src/core/town/travel.ts';
import { Works } from '../src/core/works/index.ts';
import { SPOTS, type SpotId } from '../src/core/places.ts';
import type { Belief, TownEventKind } from '../src/core/town/types.ts';

const args = process.argv.slice(2), flag = (k: string): string | undefined => { const i = args.indexOf(`--${k}`); return i < 0 ? undefined : args[i + 1] ?? ''; }, num = (k: string, d: number): number => { const v = Number(flag(k) ?? d); if (!Number.isFinite(v)) { console.error(`--${k} wants a number.`); process.exit(1); } return v; };
const known = ['seed', 'seeds', 'years', 'who', 'tie', 'queue', 'sample', 'hours', 'pairs', 'watches', 'launches', 'late', 'on', 'whole', 'residents', 'way', 'nights', 'help']; for (const a of args) if (a.startsWith('--') && !known.includes(a.slice(2))) { console.error(`There is no ${a}. There is ${known.map(k => `--${k}`).join(' ')}.`); process.exit(1); }
if (flag('help') !== undefined) { console.log('See the first lines of tools/census.ts.'); process.exit(0); }
const seed = num('seed', 7), years = num('years', 30), residents = num('residents', RESIDENTS);

const pad = (v: unknown, n: number): string => String(v).padStart(n), dollars = (c: number): string => `$${Math.round(c / 100).toLocaleString('en-US')}`, clock = (t: number): string => { const m = ((t % DAY) + DAY) % DAY, h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
/** Years since the story starts, then the day. */
const when = (t: number): string => `year ${Math.floor((t - START) / YEAR)}, ${dateText(t).replace(/^(\w{3})\w*, (\w{3})\w*/, '$1 $2')}, ${clock(t)}`;
const time = (f: () => void): number => { const a = performance.now(); f(); return performance.now() - a; }, best = (n: number, f: () => void): string => `${Math.min(...Array.from({ length: n }, () => time(f))).toFixed(1)} ms`;
const name = (t: Town, p: number): string => { const v = t.person(p); return v ? `${v.first} ${v.last} (${p}, ${v.age}${v.died !== undefined ? ', dead' : v.left !== undefined ? ', gone' : ''})` : `nobody (${p})`; };
const tally = (t: Town): Map<TownEventKind, number> => { const m = new Map<TownEventKind, number>(); for (const e of t.events({ limit: Infinity })) m.set(e.kind, (m.get(e.kind) ?? 0) + 1); return m; };
const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], weekday = (d: number): number => (Math.floor(d / DAY) + 5) % 7;
/** Yesterday, or the last day of that name that is over. */
function past(t: Town, want = flag('on')): number {
  let d = Math.floor(t.now / DAY) * DAY - DAY; if (want === undefined) return d; const i = WEEK.indexOf(want.toLowerCase().slice(0, 3)); if (i < 0) { console.error(`--on wants a day of the week, like thu.`); process.exit(1); } while (weekday(d) !== i) d -= DAY; return d;
}
function make(n: number): Town {
  const t = Town.create(n, { residents }), way = flag('way'); if (!way) return t;
  const r = t.tell({ k: 'crossing', way: way as 'boats', nights: flag('nights') === undefined ? undefined : num('nights', 0), by: t.living().find(p => t.person(p)!.age > 30)! }); if (!r.ok) { console.error(r.why); process.exit(1); } return t;
}

/** One town, year by year. */
function one(): void {
  let t!: Town; const first = time(() => { t = make(seed); }), all = t.money().all, slow: number[] = []; console.log(`Seed ${seed}\n\n year  people  homes  empty  works  looks  child  retired  alone  behind  boats  the works  diary  events     MB`);
  const row = (y: number): void => { const c = t.census(), s = t.stats(), behind = t.living().filter(p => t.person(p)!.short > 0).length; console.log(`${pad(y, 5)}${pad(c.living, 8)}${pad(c.homes, 7)}${pad(c.vacant, 7)}${pad(c.working, 7)}${pad(c.seeking, 7)}${pad(c.children, 7)}${pad(c.retired, 9)}${pad(c.solitary, 7)}${pad(behind, 8)}${pad(c.crossing === 'boats' ? c.sailings : c.crossing, 7)}${pad(c.worksOpen ? 'open' : 'shut', 11)}${pad(s.pending, 7)}${pad(s.events, 8)}${pad((s.bytes / 1048576).toFixed(1), 7)}`); };
  row(0); for (let y = 1; y <= years; y++) { slow.push(time(() => { t.advance(START + y * YEAR); })); if (y === years || y % Math.max(1, Math.round(years / 10)) === 0) row(y); }
  const m = tally(t), s = t.stats(), c = t.census(), box = t.pack(), q = new Map<string, number>(); for (const x of t.queue(Infinity)) q.set(x.what, (q.get(x.what) ?? 0) + 1);
  console.log(`\nWhat happened\n  ${[...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  console.log(`\nHow they hold together\n  ${c.meanTies.toFixed(1)} ties each, ${c.bridges} people who join two circles, ${c.everLived} who have ever lived here, ${s.facts} things known, ${s.promises} promises, ${s.applications} applications to learn a trade`);
  console.log(`\nMoney\n  ${Object.entries(t.money()).map(([k, v]) => `${k} ${dollars(v)}`).join(', ')}. It has ${Math.abs(t.money().all - all) < 1 ? 'all been accounted for' : `lost track of ${dollars(t.money().all - all)}`}.`);
  console.log(`\nThe diary\n  ${s.pending} waiting, ${s.deepest} at the deepest, ${s.done} done. ${[...q].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  console.log(`\nMemory\n  ${(s.bytes / 1048576).toFixed(1)} MB: tables ${(s.tables / 1048576).toFixed(1)}, sheets ${(s.logs / 1048576).toFixed(1)} (${s.events} events, ${s.rows} routines, ${s.gaps} days off), diary ${(s.diary / 1048576).toFixed(2)}`);
  const live = t.living(), noon = t.now - 3 * DAY - t.now % DAY + 720; let k = 0;
  console.log(`\nTime\n  made in ${first.toFixed(0)} ms cold and ${best(5, () => { Town.create(seed, { residents }); })} warm, ${years} years in ${slow.reduce((a, b) => a + b, 0).toFixed(0)} ms (slowest year ${Math.max(...slow).toFixed(0)} ms)\n  copied in ${best(9, () => { t.clone(); })}, packed in ${best(5, () => { t.pack(); })}, unpacked in ${best(5, () => { Town.unpack(box); })}, summed up in ${best(5, () => { t.digest(); })}\n  where somebody is: ${best(9, () => { t.whereabouts(live[k * 7], noon - 9 * DAY * ++k); })} on a day nobody has asked about, ${best(9, () => { t.whereabouts(live[k * 7], noon + ++k); })} at another minute of one that has been, ${best(9, () => { t.whereabouts(live[++k * 3], noon); })} for somebody else at the same minute`);
  console.log(`\nDigest ${t.digest()}`);
}

/** Many towns, a line each. */
function many(list: number[]): void {
  console.log(' seed  start    end  fewest   most  born  died    in   out  paired  parted  trained  asked  taken  boats cut  back  now  the works        MB  30 years'.replace('30 years', `${years} years`)); const cols: number[][] = [], shut: number[] = [];
  for (const n of list) {
    const t = make(n), from = t.census().living; let low = from, high = from, ms = 0; for (let y = 1; y <= years; y++) { ms += time(() => { t.advance(START + y * YEAR); }); const c = t.census().living; low = Math.min(low, c); high = Math.max(high, c); }
    const m = tally(t), g = (k: TownEventKind): number => m.get(k) ?? 0, asks = t.applications({}), boards = t.events({ kinds: ['timetable'], limit: Infinity }), gone = boards.filter(e => /^no /.test(e.note ?? '')).length, c = t.census(), works = t.events({ kinds: ['closed', 'opened'], limit: Infinity }).sort((a, b) => a.id - b.id), closed = works.filter(e => e.kind === 'closed').length;
    const people = (k: TownEventKind): number => t.events({ kinds: [k], limit: Infinity }).reduce((a, e) => a + e.who.length, 0), v = [from, c.living, low, high, g('born'), g('died'), people('arrived'), people('left'), g('partnered'), g('parted'), g('qualified'), asks.length, asks.filter(a => a.state === 'accepted').length, gone, boards.length - gone, c.sailings]; cols.push(v); shut.push(closed);
    console.log(`${pad(n, 5)}${pad(v[0], 7)}${pad(v[1], 7)}${pad(v[2], 8)}${pad(v[3], 7)}${pad(v[4], 6)}${pad(v[5], 6)}${pad(v[6], 6)}${pad(v[7], 6)}${pad(v[8], 8)}${pad(v[9], 8)}${pad(v[10], 9)}${pad(v[11], 7)}${pad(v[12], 7)}${pad(v[13], 11)}${pad(v[14], 6)}${pad(v[15], 5)}  ${(works.length ? works.map(e => `${e.kind === 'closed' ? 'shut' : 'open'} y${Math.floor((e.t - START) / YEAR)}`).join(' ') : 'never shut').padEnd(14)}${pad((t.stats().bytes / 1048576).toFixed(1), 5)}${pad(`${ms.toFixed(0)} ms`, 10)}`);
  }
  if (cols.length > 1) console.log(`\n${['start', 'end', 'fewest', 'most', 'born', 'died', 'in', 'out', 'paired', 'parted', 'trained', 'asked', 'taken', 'boats cut', 'boats back', 'boats now'].map((k, i) => { const l = cols.map(c => c[i]); return `${k} ${Math.min(...l)}–${Math.max(...l)}`; }).join(', ')}. The works shut at least once in ${shut.filter(n => n).length} of ${cols.length}.`);
}

/** A notice can come to a household without anybody seeing what happened.
 * Older records name a teller at most. Leave the means of contact open. */
function source(t: Town, b: Belief): string {
  if (b.via === 'notice') return 'by notice';
  if (!b.from) return 'no teller recorded';
  const from = name(t, b.from);
  return b.via === 'phone' ? `by phone from ${from}` : b.via === 'room' ? `in person from ${from}` : `from ${from}`;
}

/** One resident. */
function who(t: Town, p: number): void {
  const v = t.person(p); if (!v) { console.log(`Nobody goes by ${p}.`); return; } const o = t.plate(p), sign = (n: number): string => n > 0 ? `+${n}` : String(n);
  console.log(`${v.first} ${v.last}, ${v.pron}, ${v.died !== undefined ? `died at ${v.age}, ${when(v.died)}` : v.left !== undefined ? `left at ${v.age}, ${when(v.left)}` : v.age}\n  ${v.home ? `${v.home.name}, ${v.home.rooms} rooms, ${v.home.owner === p ? 'theirs' : `${dollars(v.home.rent)} a month`}. ${dollars(v.cash)} in the house${v.short ? `, ${dollars(v.short)} behind` : ''}. ${v.car ? 'A car.' : 'No car.'}` : 'No home here.'} With ${v.household.filter(q => q !== p).map(q => name(t, q)).join(', ') || 'nobody'}`);
  console.log(`  ${v.job ? `${v.job.role}, ${v.job.firm}, ${clock(v.job.start)} to ${clock(v.job.end)} at ${v.job.spot}, ${dollars(v.job.wage)} a month, since ${when(v.job.since)}` : 'no job'}. Can do: ${v.skills.join(', ') || 'nothing on paper'}. Wants: ${v.want.kind}. Patience, pride, warmth, caution, curiosity: ${v.temper.join(' ')}. Health ${v.health}.`);
  console.log(`\nTies\n${v.ties.map(x => `  ${(x.former ? 'former ' + x.former : x.kind).padEnd(20)}${name(t, x.to).padEnd(40)} trust ${pad(x.trust, 3)}  warmth ${pad(x.warmth, 3)}  strain ${pad(x.strain, 3)}  last met ${when(x.met)}`).join('\n') || '  none'}`);
  console.log(`\nWhat stays with them\n${v.memories.map(m => { const e = t.event(m.event)!; return `  ${pad(sign(m.tone), 4)}  ${when(m.t)}  ${e.kind} ${e.note ?? ''}${m.with ? `, ${name(t, m.with)}` : ''}`; }).join('\n') || '  nothing much'}`);
  console.log(`\nWhat they know\n${t.beliefs(p).map(b => { const f = t.fact(b.fact)!; return `  ${pad(b.sure, 3)}% sure that ${name(t, f.subject)} ${f.what}, ${source(t, b)}, ${when(b.t)}`; }).join('\n') || '  no news'}`);
  if (o) console.log(`\nOn their mind\n  ${[...o.promises.map(x => `${x.from === p ? 'they promised' : 'they were promised'} ${x.what} by ${when(x.due)}`), ...o.starting ? [`starting as ${o.starting.role}, ${when(o.starting.from)}`] : [], ...o.lookingTogether ? [`looking for a home with ${name(t, o.lookingTogether.with)}, ${when(o.lookingTogether.t)}`] : [], ...o.applied.map(a => `waiting to hear about ${a.trade}`), ...o.short ? [`${dollars(o.short)} behind on the rent`] : [], ...o.ill.map(q => `${name(t, q)} is ill`), ...o.leaving ? [`leaving ${when(o.leaving.t)}, ${o.leaving.why}`] : []].join('\n  ') || 'nothing in particular'}`);
  console.log(`\nWhat has happened\n${t.events({ who: p, limit: 60 }).slice().sort((a, b) => a.id - b.id).map(e => `  ${when(e.t).padEnd(34)} ${e.kind.padEnd(10)}${e.note ?? ''}${e.who.length > 1 ? `, with ${e.who.filter(q => q !== p).map(q => name(t, q)).join(', ')}` : ''}${e.why.length ? `  because of ${e.why.map(w => { const x = t.event(w)!; return `${x.kind}${x.note ? ` (${x.note})` : ''}`; }).join(' and ')}` : ''}`).join('\n')}`);
  const day = past(t); console.log(`\n${dateText(day)}\n${t.day(p, day).map(x => `  ${clock(x.from).padStart(8)}  ${x.doing.padEnd(10)}${x.spot}${x.note ? `, ${x.note}` : ''}${x.expectedBy ? `, ${t.person(x.expectedBy)!.first} expects them` : ''}`).join('\n')}`);
}

/** One pair. */
function pair(t: Town, a: number, b: number): void {
  for (const [p, q] of [[a, b], [b, a]]) { const x = t.person(p)?.ties.find(k => k.to === q); console.log(x ? `${name(t, p)} holds ${name(t, q)} as ${x.former ? 'former ' + x.former : x.kind}: trust ${x.trust}, warmth ${x.warmth}, strain ${x.strain}, last met ${when(x.met)}` : `${name(t, p)} has no tie to ${name(t, q)}`); }
  const both = t.events({ who: a, limit: Infinity }).filter(e => e.who.includes(b)).sort((x, y) => x.id - y.id); console.log(both.map(e => `  ${when(e.t)}  ${e.kind} ${e.note ?? ''}`).join('\n') || '  Nothing has happened between them that anybody wrote down.');
  const day = past(t), mine = t.day(a, day), theirs = t.day(b, day), met = mine.flatMap(x => theirs.filter(y => y.spot === x.spot && y.from < x.until && x.from < y.until).map(y => ({ spot: x.spot, from: Math.max(x.from, y.from), until: Math.min(x.until, y.until) }))).filter(x => t.whereabouts(a, x.from).with.includes(b)); console.log(`\n${dateText(day)}\n${met.map(x => `  ${clock(x.from)} to ${clock(x.until)}, ${x.spot}`).join('\n') || '  They did not meet.'}`);
}

/** The next things to happen. */
function queue(t: Town, want: string): void {
  const l = t.queue(Infinity), n = Number(want), some = want && !Number.isFinite(n) ? l.filter(x => x.what === want) : l.slice(0, n || 40); console.log(`${l.length} waiting, ${l.filter(x => x.stale).length} of them called off already`);
  for (const x of some.slice(0, 200)) console.log(`  ${when(x.t).padEnd(34)} ${x.what.padEnd(10)}${['hire', 'answer', 'rent', 'evict', 'arrive', 'vow', 'books'].includes(x.what) ? `number ${x.who}` : t.person(x.who)?.first ? name(t, x.who) : ''}${x.stale ? '  (called off)' : ''}`);
}

/** Whether last year is still what it was, once everybody asked has a different life. */
function sample(t: Town, n: number): void {
  const live = t.living(), list = Array.from({ length: n }, (_, k) => live[Math.floor((k + .5) * live.length / n)]), yesterday = past(t), days = [yesterday, yesterday - YEAR + (flag('on') === undefined ? 0 : DAY)].filter(d => d >= START), at = [430, 725, 1095, 1290], ask = (): string[][] => days.map(d => list.map(p => at.map(m => { const w = t.whereabouts(p, d + m); return `${w.doing}@${w.spot}`; }).join('  '))), was = ask();
  days.forEach((d, i) => { console.log(`\n${dateText(d)}, year ${Math.floor((d - START) / YEAR)}, at ${at.map(clock).join(', ')}`); list.forEach((p, k) => console.log(`  ${name(t, p).padEnd(36)} ${was[i][k]}`)); });
  const whole = (): string[] => list.map(p => t.day(p, yesterday).map(x => `    ${clock(x.from).padStart(8)}  ${x.doing.padEnd(10)}${x.spot}${x.note ? `, ${x.note}` : ''}`).join('\n')), full = whole(); if (flag('whole') !== undefined) { console.log(`\nThe whole of ${dateText(yesterday)}`); list.forEach((p, k) => console.log(`  ${name(t, p)}\n${full[k]}`)); }
  let moved = 0; for (const p of list) { const v = t.person(p)!; if (v.age < 16) continue; if (v.job) t.tell({ k: 'quit', who: p }); if (t.tell({ k: 'hire', who: p, firm: 'grocer', role: 'shop assistant', spot: 'grocer', start: 600, end: 1080, wage: 160_000 }).ok) moved++; } t.advance(t.now + 200 * DAY);
  const now = ask(), wrong = now.flat().filter((x, k) => x !== was.flat()[k]).length + whole().filter((x, k) => x !== full[k]).length; console.log(`\n${moved} of them have since been given another job, and two hundred days have gone by. ${wrong ? `${wrong} answers have CHANGED.` : 'Every answer is the same as it was.'}`); if (wrong) process.exitCode = 1;
}

/** What everybody is doing, hour by hour. Everybody is counted once in every row, or it says so. */
function hours(t: Town): void {
  const kinds = ['sleeping', 'home', 'working', 'school', 'caring', 'out', 'visiting', 'shopping', 'waiting', 'commuting', 'away'];
  for (const d of ['thu', 'sat', 'sun'].map(w => past(t, w))) {
    console.log(`\n${dateText(d)}\n  hour  people${kinds.map(k => pad(k, 10)).join('')}   out of the house   in how many places`);
    for (let h = 0; h < 24; h++) {
      const n = new Map<string, number>(), who = new Set<number>(), at = new Set<string>(); let all = 0; for (const s of Object.keys(SPOTS) as SpotId[]) for (const w of t.present(s, d + h * 60 + 30, Infinity)) { all++; who.add(w.pid); n.set(w.doing, (n.get(w.doing) ?? 0) + 1); if (w.doing !== 'home' && w.doing !== 'sleeping') at.add(s); }
      const other = [...n].filter(([k]) => !kinds.includes(k)), about = all - (n.get('home') ?? 0) - (n.get('sleeping') ?? 0); console.log(`  ${pad(h, 2)}:30${pad(all, 7)}${kinds.map(k => pad(n.get(k) ?? 0, 10)).join('')}${pad(`${(100 * about / all).toFixed(0)}%`, 19)}${pad(at.size, 21)}${other.length ? `  ${other.map(([k, v]) => `${k} ${v}`).join(' ')}` : ''}${who.size === all ? '' : `  SOMEBODY IS IN TWO PLACES (${all - who.size})`}`); if (who.size !== all) process.exitCode = 1;
    }
  }
}

/** A couple counts once. A memory of an old partner is not a current relationship. */
function pairs(t: Town): void {
  const P = t.pack().tables.people.cols, live = new Set(t.living()), dates = t.queue(Infinity).filter(e => e.what === 'couple' && e.arg < 0 && !e.stale);
  let apart = 0, together = 0, missed = 0;
  for (const p of live) {
    const q = P.partner[p]; if (q <= p || !live.has(q)) continue;
    if (P.house[p] === P.house[q]) { together++; continue; }
    apart++;
    const a = t.plate(p)?.lookingTogether, b = t.plate(q)?.lookingTogether;
    const shared = a?.with === q && b?.with === p && a.t === b.t;
    if (!shared) missed++;
    console.log(`  ${name(t, p)} and ${name(t, q)}. ${shared ? 'Looking together in ' + when(a.t) : 'No shared appointment.'}`);
  }
  console.log(`${together} pairs together, ${apart} apart, ${dates.length} appointments, ${missed} without a shared date.`);
}

/** Check dated routines at both ends of each watch. A shift on somebody's
 * employment record is no guarantee that they actually turned up. */
function watches(t: Town): void {
  // Ask about everyone who ever worked the crossing, including people who
  // have left. Looking one person up avoids rebuilding a town-wide crowd
  // for every minute in the sample.
  const s = State.open(t.pack(), p => Works.unpack(p as ReturnType<Works['pack']>)), look = new Looker(s);
  const staff: number[] = [];
  for (let p = 1; p <= s.people.n; p++) if (t.routines(p).some(r => r.firm === FIRM.crossing)) staff.push(p);
  const samples = new Map<string, { ordinary: number; relief: number; gap: number; overlap: number }>();
  const gaps: string[] = [];
  let skipped = 0;
  for (let m = 1; m <= years * 12; m++) {
    for (const weekend of [false, true]) {
      let d = START + Math.floor(m * YEAR / 12 / DAY) * DAY - DAY; while ((weekday(d) > 4) !== weekend) d -= DAY;
      const day = look.day(d / DAY);
      if (!day.list.some(r => r.seats === FERRY_SEATS)) { skipped++; continue; }
      const watch = (spots: SpotId[], from: number, until: number): void => {
        for (const spot of spots) {
          const workers = (minute: number) => staff.filter(p => look.one(p, d + minute) === (AT[spot] << 8 | DO.working));
          const a = workers(from + 10), b = workers(until - 10), crew = a.filter(p => b.includes(p));
          const key = `${spot} ${clock(from)}–${clock(until)}`, counts = samples.get(key) ?? { ordinary: 0, relief: 0, gap: 0, overlap: 0 };
          if (!crew.length) {
            counts.gap++;
            // Losing a whole watch and leaving a scheduled sailing without
            // its crew are different questions. Check the two ends again.
            const seats = spot === 'launch' ? LAUNCH_SEATS : FERRY_SEATS;
            const runs = t.runs(d).filter(r => r.seats === seats && r.at >= from && r.at < until);
            const missed = runs.filter(r => {
              const returning = workers(r.arrives - 1);
              return !workers(r.at).some(p => returning.includes(p));
            });
            const riders = missed.reduce((n, r) => n + r.riders, 0);
            gaps.push(`  ${when(d + from)}, ${spot}. No common crew member at departure and arrival on ${missed.length} of ${runs.length} sailings (${riders} passenger ${riders === 1 ? 'trip' : 'trips'}).`);
          } else if (crew.every(p => day.cover?.has(p))) counts.relief++;
          else counts.ordinary++;
          if (spot !== 'ferry' && (a.length > 1 || b.length > 1)) counts.overlap++;
          samples.set(key, counts);
        }
      };
      if (weekend) watch(['wheelhouse', 'ferry'], 470, 1120);
      else {
        watch(['wheelhouse', 'ferry'], 375, FERRY_CHANGE); watch(['wheelhouse', 'ferry'], FERRY_CHANGE, FERRY_OFF);
        watch(['launch'], 360, LAUNCH_CHANGE); watch(['launch'], LAUNCH_CHANGE, LAUNCH_OFF);
      }
    }
  }
  console.log(`Ten minutes inside each end of the watch, with ${skipped} days skipped because no ferry was scheduled.\n  watch                          regular  relief     gap  two pilots`);
  for (const [label, c] of samples) console.log(`  ${label.padEnd(30)}${pad(c.ordinary, 7)}${pad(c.relief, 8)}${pad(c.gap, 8)}${pad(c.overlap, 12)}`);
  for (const gap of gaps) console.log(gap);
}

/** The watch sample can miss an interruption in the middle of a shift.
 * Follow both legs independently and reconcile the manifest with the
 * passengers' own journeys, even on days the county didn't count. */
function launches(t: Town): void {
  const sum = t.digest();
  const s = State.open(t.pack(), p => Works.unpack(p as ReturnType<Works['pack']>)), look = new Looker(s);
  const crew: number[] = [];
  for (let p = 1; p <= s.people.n; p++) if (t.routines(p).some(r => r.firm === FIRM.crossing)) crew.push(p);
  const wheel = (at: number) => crew.filter(p => look.one(p, at) === (AT.launch << 8 | DO.working));
  let offered = 0, tied = 0, carried = 0, relief = 0, faults = 0;
  for (let d = START; d + DAY <= t.now; d += DAY) {
    const day = look.day(d / DAY), first = day.byId[LAUNCH_OVER], last = day.byId[LAUNCH];
    if (!first || !last) continue;
    offered += 2;
    const list = day.list.filter(r => r.id === LAUNCH || r.id === LAUNCH_OVER);
    const trip = (id: number) => {
      let n = 0;
      for (let o = 0; o < day.n * WIDE; o += WIDE)
        if (day.rec[o + T_RUN1] === id + 1 || day.rec[o + T_RUN2] === id + 1) n++;
      return n;
    };
    const out = trip(LAUNCH_OVER), back = trip(LAUNCH);
    const at = [first.at, first.arr - 1, last.at, last.arr - 1].map(m => wheel(d + m));
    const same = at.every(a => a.length === 1 && a[0] === at[0][0]);
    const manifest = out === day.riders[LAUNCH_OVER] && back === day.riders[LAUNCH];
    const valid = manifest && (list.length === 2 ? same : !list.length && !out && !back && !same);
    if (!valid) faults++;
    if (!list.length) tied += 2;
    if (same && day.cover?.has(at[0][0])) relief += 2;
    carried += out + back;
    if (!list.length || !valid) console.log('day', d / DAY, list.length, 'sailed, riders', out, back, 'wheel', at, valid ? 'tied up' : 'check');
  }
  console.log({ offered, tied, carried, relief, faults, digest: sum });
  if (t.digest() !== sum) throw Error('Checking a sailing changed the town');
  if (faults) process.exitCode = 1;
}

/** A boat missed in one place, and who found out about it in another. */
function late(t: Town, n: number): void {
  const all = t.events({ kinds: ['late'], limit: Infinity }).sort((a, b) => b.id - a.id), missed = t.events({ kinds: ['missed'], limit: Infinity }); console.log(`${missed.length} times in ${years} years somebody missed a boat or a bus they needed. ${all.length} times that made somebody else late or left somebody waiting.`);
  for (const e of all.filter(e => e.why.length && t.event(e.why[0])!.spot !== e.spot).slice(0, n)) {
    const m = t.event(e.why[0])!, kid = e.who.at(-1)!, w = t.whereabouts(kid, e.t - 1); console.log(`\n  ${when(m.t)}, ${m.spot}: ${m.kind}, ${m.who.map(p => name(t, p)).join(', ')}${m.note ? `, ${m.note}` : ''}\n  ${when(e.t)}, ${e.spot}: ${e.kind}, ${e.who.map(p => name(t, p)).join(', ')}${e.note ? `, ${e.note}` : ''}\n    a minute before that ${t.person(kid)!.first} was at ${w.spot}, ${w.doing}${w.note ? `, ${w.note}` : ''}, since ${clock(w.since)}`);
    const more = t.led?.(e.id); if (more && more.events > 1) console.log(`    and after that ${more.events - 1} more thing${more.events === 2 ? '' : 's'}, for ${more.everybody} people, up to ${when(Math.max(e.t, ...more.places.map(x => x.t)))}`);
  }
}

const range = flag('seeds'); if (range) { const [a, b = a] = range.split('-').map(Number); if (!(a >= 0 && b >= a)) { console.error('--seeds wants a range, like 1-12.'); process.exit(1); } many(Array.from({ length: b - a + 1 }, (_, k) => a + k)); }
else if (['who', 'tie', 'queue', 'sample', 'hours', 'late', 'watches', 'launches', 'pairs'].some(k => flag(k) !== undefined)) {
  const t = make(seed);
  t.advance(START + Math.round(years * YEAR) + 600); console.log(`Seed ${seed}, ${when(t.now)}\n`);
  if (flag('watches') !== undefined) watches(t);
  if (flag('launches') !== undefined) launches(t);
  if (flag('pairs') !== undefined) pairs(t);
  if (flag('who') !== undefined) who(t, num('who', 0)); if (flag('tie') !== undefined) { const [a, b] = flag('tie')!.split(',').map(Number); pair(t, a, b); } if (flag('queue') !== undefined) queue(t, flag('queue')!); if (flag('sample') !== undefined) sample(t, num('sample', 30) || 30); if (flag('hours') !== undefined) hours(t); if (flag('late') !== undefined) late(t, num('late', 5) || 5);
} else one();
