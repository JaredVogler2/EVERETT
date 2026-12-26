// The same weather, the same callers and the same bad luck, met by different
// people. Every table compares choices on matched seeds: the outside world is
// drawn by key, so nothing anybody decides can change what comes to the gate.
//   node tools/policies.ts                  forty seeds of everything
//   node tools/policies.ts 100 --works      only the works, a hundred seeds of thirty years
//   node tools/policies.ts 40 --ride        only the ride home
//   node tools/policies.ts 40 --pump        only the pump
//   node tools/policies.ts --pairs          two matched pairs, one choice apart
// The people at the works are a stand-in crew, not the town. "Equilibrium" is
// printed only where src/core/bargain/check.ts has tried everything else either
// side could do, under the assumptions printed next to it.
import { check, STILL_HERE } from '../src/core/bargain/check.ts';
import { HABITS, HOUSES, mind, pump, step, think, view, weeks } from '../src/core/bargain/pump.ts';
import type { HabitName, Rules, Side } from '../src/core/bargain/pump.ts';
import { advance, agree, answerAsk, closeTill, estimate, fill, honour, lesson, open, propose, remember, settle, stance, tally, usual } from '../src/core/bargain/ride.ts';
import type { Answer, Ask, Boss, Claim, Cover, Deal, History, Offer, Stance, Temper, Till, Whose, Worker } from '../src/core/bargain/ride.ts';
import { DAY, START, dateText, dayOf, yearOf } from '../src/core/clock.ts';
import { between, chance, roll } from '../src/core/dice.ts';
import { Crew, trial } from '../src/core/works/crew.ts';
import type { Trial, TrialOptions } from '../src/core/works/crew.ts';
import { CREWS, Works } from '../src/core/works/index.ts';
import { activity, mondayOf } from '../src/core/works/outside.ts';
import { MAIL_PLANE } from '../src/core/works/start.ts';
import type { Owner, WorksNews, WorksPolicy } from '../src/core/works/types.ts';

const YEAR = 365 * DAY, sum = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0), mean = (l: readonly number[]): number => (l.length ? sum(l) / l.length : 0);
const at = (l: readonly number[], per: number): number => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(per * s.length))] : 0; };
const usd = (cents: number, d = 2): string => (cents < 0 ? '-$' : '$') + (Math.abs(cents) / 100).toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, ','), k = (cents: number): string => usd(cents / 1000, 0) + 'k';
/** "12 more", "0.4 fewer", "as many". The words come from the numbers, so they cannot say what the numbers do not. */
const than = (a: number, b: number, d = 0): string => { const x = Number((a - b).toFixed(d)); return x ? `${Math.abs(x).toFixed(d)} ${x > 0 ? 'more' : 'fewer'}` : 'as many'; };
/** Columns: the first to the left, the rest to the right. */
const table = (head: string[], rows: (string | number)[][]): void => { const all = [head, ...rows].map(r => r.map(String)), wide = head.map((_, i) => Math.max(...all.map(r => r[i].length))); all.forEach((r, n) => { console.log('  ' + r.map((c, i) => (i ? c.padStart(wide[i]) : c.padEnd(wide[i]))).join('  ')); if (!n) console.log('  ' + wide.map(w => '-'.repeat(w)).join('  ')); }); };
const title = (s: string): void => console.log(`\n${s.toUpperCase()}\n`), say = (s: string): void => { let line = ' '; for (const w of s.split(' ')) { if (line.length + w.length > 98) { console.log(line); line = ' '; } line += ' ' + w; } console.log(line); };

// ---- the works ----

interface Run { r: Trial; years: number; out: number; onTime: number; home: number; hands: number; owners: number; held: number; learners: number; owed: number; rides: number; down: number; runway: number[]; /** the mail plane on time; the mail contract kept the first time it came up, null if it never did */ friday: boolean; mail: boolean | null; /** cents a year over the first two years, if it saw them out */ early: { billed: number; spent: number } | null }
/** Somebody who will not let the owners change their mind back. */
const keepAt = (way: Partial<WorksPolicy>): TrialOptions => { let last = START; return { start: way, act: (w, t) => { if (t - last > 170 * DAY) { last = t; w.set(t, way, 10); } } }; };
const sellTo = (owner: Owner): TrialOptions => { let done = false; return { act: (w, t) => { if (!done) done = w.set(t, { owner }, 10).ok; } }; };
const WAYS: readonly [name: string, option: () => TrialOptions][] = [
  ['as they are', () => ({})], ['mail plane asked for', () => ({ start: { first: MAIL_PLANE } })], ['promised first', () => ({ start: { push: 'promised' } })], ['easiest first', () => ({ start: { push: 'easy' } })],
  ['count jobs, nothing else', () => keepAt({ push: 'easy', training: 0, upkeep: 0, ride: 'none' })], ['shut a bay tonight', () => ({ start: { bays: 2 } })], ['Linus on his own', () => ({ start: { owner: 'linus' } })],
  ['the crew buy it', () => sellTo('cooperative')], ['Astley buys it', () => sellTo('astley')], ['head office buys it', () => sellTo('outside')],
];
function history(seed: number, opt: TrialOptions): Run {
  let home = 0, prompt = 0; const big = new Set<number>([1, 2, 3, 7]), runway: number[] = []; let year = START + YEAR, early: Run['early'] = null, friday = false, mail: boolean | null = null;
  const r = trial(seed, { ...opt, hear: (news, t, w) => {
    for (const n of news) {
      if (n.kind === 'order' && !/engine|outboard|boat/.test(n.note ?? '')) big.add(n.order!);
      if (n.kind === 'cancelled' && n.why !== 'closing' && n.why !== 'closed' && big.has(n.order!)) home++;
      if (n.kind === 'finished' && !n.why) { prompt++; if (n.order === MAIL_PLANE) friday = true; }
      if (mail === null && n.note?.startsWith('mail contract')) mail = n.note.endsWith('kept');
    }
    while (t >= year) { runway.push(w.open ? w.runway(t) : -1); year += YEAR; }
    if (!early && w.open && t >= START + 2 * YEAR) { const m = w.books().moved; early = { billed: m.invoiced / 2, spent: (m.wages + m.parts + m.rent + m.running + m.upkeep + m.hired + m.rides + m.interest) / 2 }; }
  } });
  const m = r.works.books().moved, years = Math.min(30, r.weeks / 52.14);
  return { r, years, out: m.finished / years, onTime: 100 * prompt / Math.max(1, m.finished), home: home / years, hands: m.wages, owners: m.owners - m.capital, held: m.kept, learners: r.crew.trained, owed: r.closed ? m['left.wages'] + m['left.bills'] + m['left.bank'] + m['left.deposit'] : 0, rides: m.rides, down: 100 * m.jigDown / m.jigOpen, runway, friday, mail, early };
}
/** Out of the ones where it came up at all. */
const keptMail = (r: Run[]): string => { const up = r.filter(x => x.mail !== null); return `${up.filter(x => x.mail).length} of ${up.length}`; };
function works(n: number): void {
  title(`The works: ${n} seeds, thirty years, ten ways of running it`);
  const all = WAYS.map(([name, opt]) => ({ name, runs: Array.from({ length: n }, (_, i) => history(i + 1, opt())) })), plain = all[0].runs, by = (r: Run[], y: number): number => Math.round(100 * r.filter(x => x.r.closed && x.years <= y).length / n);
  say('Each is decided once, on the first evening, and after half a year the owners may think again. Two are different. Counting jobs is insisted on every half year. A sale waits for the first day there is somebody to buy.');
  say(''); say('How long it lasts. Percent shut by the end of year 2, 6, 14 and 30, and against "as they are" on the very same seed.');
  table(['', 'yr 2', 'yr 6', 'yr 14', 'yr 30', 'years, mean', 'middle half', 'longer', 'same', 'shorter', 'open on two bays'], all.map(({ name, runs }) => [name, by(runs, 2.05), by(runs, 6.05), by(runs, 14.05), by(runs, 31), mean(runs.map(x => x.years)).toFixed(1), `${at(runs.map(x => x.years), .25).toFixed(0)} to ${at(runs.map(x => x.years), .75).toFixed(0)}`,
    runs.filter((x, i) => x.years > plain[i].years + .25).length, runs.filter((x, i) => Math.abs(x.years - plain[i].years) <= .25).length, runs.filter((x, i) => x.years < plain[i].years - .25).length, runs.filter(x => !x.r.closed && x.r.bays <= 2).length]));
  say(''); say('Who it is good for. Wages and what the owners took are for the whole thirty years, the rest while it is open. The mail contract is the first time it came up.');
  table(['', 'jobs a year', 'on time', 'big ones sent home', 'mail contract kept', 'wages', 'owners, net', 'pay held back', 'learned a trade', 'never paid', 'ride money', 'jig down'], all.map(({ name, runs }) => [name, mean(runs.map(x => x.out)).toFixed(0), mean(runs.map(x => x.onTime)).toFixed(0) + '%', mean(runs.map(x => x.home)).toFixed(1), keptMail(runs), k(mean(runs.map(x => x.hands))), k(mean(runs.map(x => x.owners))), k(mean(runs.map(x => x.held))), mean(runs.map(x => x.learners)).toFixed(1), k(mean(runs.map(x => x.owed))), k(mean(runs.map(x => x.rides))), mean(runs.map(x => x.down)).toFixed(1) + '%']));
  say(''); say('Regret. On each seed, how far this fell short of the best of the ten on that same seed, for each side. The bracket is how often it was the best.');
  const sides: [string, (x: Run) => number, (v: number) => string][] = [['hands, wages', x => x.hands, k], ['owners, net', x => x.owners, k], ['customers, on time', x => x.onTime, v => v.toFixed(0) + ' pts'], ['learners', x => x.learners, v => v.toFixed(1)], ['owed and unpaid', x => -x.owed, k]];
  const best = sides.map(([, f]) => plain.map((_, i) => Math.max(...all.map(a => f(a.runs[i])))));
  table(['', ...sides.map(s => s[0])], all.map(({ runs }, a) => [all[a].name, ...sides.map(([, f, show], s) => `${show(mean(runs.map((x, i) => best[s][i] - f(x))))} (${Math.round(100 * runs.filter((x, i) => f(x) >= best[s][i]).length / n)}%)`)]));
  const [, , , easy, count, shut] = all.map(a => a.runs), avg = (r: Run[], f: (x: Run) => number): number => mean(r.map(f));
  say(''); say(`What a count of jobs leaves out. Easiest first: ${than(avg(easy, x => x.out), avg(plain, x => x.out))} jobs a year out of the gate, and ${than(avg(easy, x => x.home), avg(plain, x => x.home), 1)} big ones a year sent home unfinished. Counting jobs and nothing else: ${than(avg(count, x => x.out), avg(plain, x => x.out))} jobs, ${than(avg(count, x => x.home), avg(plain, x => x.home), 1)} big ones sent home, ${than(avg(count, x => x.learners), avg(plain, x => x.learners), 1)} people who learned a trade, and the jig down ${avg(count, x => x.down).toFixed(1)}% of the time instead of ${avg(plain, x => x.down).toFixed(1)}%.`);
  // The owners' own estimate, and how much it knows.
  const calls = plain.flatMap(x => x.runway.flatMap((w, y) => (w >= 0 ? [{ w, dies: x.r.closed > 0 && x.years < y + 2 }] : []))), last = calls.filter(c => c.dies);
  say(''); say('Where the simple model fails, one. "Weeks of money left" is what an owner would go by. Asked every fall, against whether it shut before the next.');
  table(['weeks of money left', 'falls', 'shut within the year', 'false alarms'], [[0, 5], [5, 8], [8, 12], [12, 20], [20, 1e9]].map(([lo, hi]) => { const l = calls.filter(c => c.w >= lo && c.w < hi), d = l.filter(c => c.dies).length; return [hi > 1e6 ? `${lo} or more` : `${lo} to ${hi - 1}`, l.length, d, l.length ? Math.round(100 * (l.length - d) / l.length) + '%' : '-']; }));
  if (last.length) say(`Of the ${last.length} that shut within the year, ${last.filter(c => c.w >= 8).length} had eight weeks or more in hand that fall.`);
  // Two bays on paper, and two bays.
  const monday = START + 3 * DAY, paper = plain.map((_, i) => [3, 2].map(bays => {
    const w = Works.create(i + 1), crew = Crew.first(i + 1, w), kept = new Map<string, number>(); if (bays < 3) { w.set(START, { bays }, 10); crew.roster = crew.roster.filter(h => { const had = kept.get(h.trade) ?? 0; kept.set(h.trade, had + 1); return h.apprentice || had < CREWS[h.trade][bays]; }); }
    w.week(monday, crew.roster, crew.minutes(START, monday)); return { weeks: w.runway(monday), people: crew.roster.length };
  })), longer = shut.filter((x, i) => x.years > plain[i].years + .25).length, shorter = shut.filter((x, i) => x.years < plain[i].years - .25).length;
  say(''); say(`Two. "Shut a bay to save money." On paper, with the ${mean(paper.map(x => x[0].people - x[1].people)).toFixed(0)} people who go with it gone by Monday, the money lasts ${mean(paper.map(x => x[1].weeks)).toFixed(1)} weeks instead of ${mean(paper.map(x => x[0].weeks)).toFixed(1)}. On the same seeds the works then lasted longer ${longer} times and not as long ${shorter} times, and ${avg(shut, x => x.years).toFixed(1)} years on average instead of ${avg(plain, x => x.years).toFixed(1)}.`);
  const both = plain.flatMap((x, i) => (x.early && shut[i].early ? [[x.early, shut[i].early]] : [])), went = mean(both.map(([x, y]) => x.billed - y.billed)), saved = mean(both.map(([x, y]) => x.spent - y.spent));
  say(`What the paper leaves out is what went through it. On the ${both.length} seeds where both were still open after two years, the bay that went would have billed ${usd(went, 0)} a year and ${went > saved ? 'only ' : ''}cost ${usd(saved, 0)}.`);
}

// ---- two pairs ----

/** Reaching into the safe, which nobody in the story can do. When the mail contract next comes up, somebody decides it by hand. */
const byHand = (keep: boolean): TrialOptions['act'] => { let done = false; return (works, t) => { const s = (works as unknown as { s: { mail: boolean; tender: number } }).s; if (done || t < START + 100 * DAY || mondayOf(s.tender) * DAY > t + 7 * DAY) return; done = true; if (keep) s.tender += 156; else { s.mail = false; s.tender = 1e9; } }; };
function pairs(n: number): void {
  title('Two matched pairs: one plane asked for by number on the first evening');
  for (const seed of [102, 471]) {
    const one = (opt: TrialOptions): { text: string; end: string; years: number; open: boolean } => {
      let plane: WorksNews | undefined, mail = 'no word on the mail contract'; const r = trial(seed, { ...opt, hear: news => { for (const n of news) { if (n.order === MAIL_PLANE && n.kind === 'finished') plane = n; if (mail.startsWith('no') && n.note?.startsWith('mail contract')) mail = `${n.note} in year ${((n.t - START) / YEAR).toFixed(1)}`; } } });
      const years = r.closed ? (r.closed - START) / YEAR : 30, end = r.closed ? `shut after ${years.toFixed(1)} years` : `still open in year 30 on ${r.bays} bays`; return { text: `mail plane out ${plane ? dateText(plane.t) + (plane.why ? ', late' : ', on time') : 'never'}; ${mail}; ${end}.`, end, years, open: !r.closed };
    };
    const no = one({}), yes = one({ start: { first: MAIL_PLANE } }), trade = [0, 1, 2, 3].map(y => Math.round(mean((['float', 'duster', 'survey', 'boat'] as const).flatMap(kind => [0, 1, 2, 3].map(q => activity(seed, kind, dayOf(START) + y * 365 + q * 91)))) / 10) + '%');
    say(`Seed ${seed}. Trade in the first four years, against an ordinary one: ${trade.join(', ')}.`); say(`Nobody asks: ${no.text}`); say(`Somebody does: ${yes.text}`);
    if (Math.abs(yes.years - no.years) > 1 || yes.open !== no.open) say(`Is it the contract? Asked for, and the contract taken away by hand the first time it comes up: ${one({ start: { first: MAIL_PLANE }, act: byHand(false) }).end}. Nobody asks, and it is kept by hand: ${one({ act: byHand(true) }).end}.`);
    else say(`The end comes ${Math.round(Math.abs(yes.years - no.years) * 52.14)} weeks ${yes.years > no.years ? 'later' : 'sooner'}, and it still comes.`);
    console.log(`    node tools/works.ts ${seed} 30        node tools/works.ts ${seed} 30 --first 1\n`);
  }
  // Two seeds prove that it can happen, not that it does.
  const all = (start: Partial<WorksPolicy>): Run[] => Array.from({ length: n }, (_, i) => history(i + 1, { start })), left = all({}), right = all({ first: MAIL_PLANE }), rule = all({ push: 'promised' }), more = (r: Run[]): string => `${r.filter((x, i) => x.years > left[i].years + .25).length} times, and not as long ${r.filter((x, i) => x.years < left[i].years - .25).length} times`;
  say(`How often is it like that? On the first ${n} seeds the plane goes out on time ${right.filter(x => x.friday).length} times if somebody asks and ${left.filter(x => x.friday).length} if nobody does. The first time the contract comes up it is kept ${keptMail(right)} times instead of ${keptMail(left)}. The works lasts longer ${more(right)}.`);
  say(`The postmaster looks at every mail plane since, not at one Friday. Promised work first, every week: the contract is kept ${keptMail(rule)} times. The works lasts longer ${more(rule)}, and ${than(mean(rule.map(x => x.home)), mean(left.map(x => x.home)), 1)} big ones a year go home unfinished.`);
}

// ---- the ride home ----

interface Chief { name: string; boss: Boss; offer(b: Boss, seen: History, mine: History, till: Till, a: Ask): Cover | null; pays(b: Boss, till: Till, d: Deal): boolean; honours(b: Boss, mine: History, till: Till, d: Deal): Whose }
const hollis: Boss = { pid: 14, temper: [3, 8, 4, 8, 3], purse: 1500, late: 0, again: 1600 }, gus: Boss = { pid: 10, temper: [5, 8, 6, 6, 6], purse: 9000, late: 0, again: 1600 };
const has = (till: Till, d: Deal): boolean => till.cents >= d.offer.fare, means = (b: Boss, _m: History, till: Till, d: Deal): Whose => (has(till, d) ? 'till' : b.purse >= d.offer.fare ? 'pocket' : 'no');
const CHIEFS: readonly Chief[] = [
  { name: 'Hollis, weighing it up', boss: hollis, offer: (b, s, m, t, a) => propose(b, s, m, t, a).cover, pays: advance, honours: (b, m, t, d) => honour(b, m, t, d).how },
  { name: 'Gus, weighing it up', boss: gus, offer: (b, s, m, t, a) => propose(b, s, m, t, a).cover, pays: advance, honours: (b, m, t, d) => honour(b, m, t, d).how },
  { name: 'always pays first', boss: hollis, offer: (_b, _s, _m, t, a) => (t.cents >= a.fare ? 'voucher' : 'promise'), pays: (_b, t, d) => has(t, d), honours: means },
  { name: 'promises, and means it', boss: hollis, offer: () => 'promise', pays: (_b, t, d) => has(t, d), honours: means },
  { name: 'promises, and does not', boss: hollis, offer: () => 'promise', pays: () => false, honours: () => 'no' },
  { name: 'promises nothing', boss: hollis, offer: () => 'none', pays: () => false, honours: () => 'no' },
];
type Hand = (s: Stance, o: Offer) => Answer;
const PEOPLE: Record<string, Hand> = { 'being themselves': s => s.answer, 'taking everybody’s word': () => 'stay', 'money first or nothing': (_, o) => (o.cover === 'voucher' ? 'stay' : o.asked ? 'leave' : 'ask'), 'always catching the ferry': () => 'leave' };
/** One evening against one kind of boss. `came`: the skiff. */
function night(c: Chief, boss: Boss, cover: Cover, hand: Hand, a: Ask, w: Worker, knows: History, mine: History, till: Till, comes: Claim[]): { deal: Deal; till: Till; belief: number } {
  const o: Offer = { ...a, cover }, first = stance(w, knows, o), speak = (d: Deal, t: Till) => { const s = stance(w, knows, d.offer); let says = hand(s, d.offer); if (says === 'other' && !w.ways?.length) says = 'leave'; return agree(d, t, { offer: a.id, who: w.pid, says }, d.offer.t, says === 'other' ? w.ways![0].what : undefined); };
  let both = speak(open(o), till); if (both.deal.state === 'waiting') { both = answerAsk(both.deal, both.till, c.pays(boss, both.till, both.deal)); if (both.deal.state === 'open') both = speak(both.deal, both.till); }
  const late: Till = { ...both.till, claims: [...both.till.claims, ...comes] }; both = both.deal.state === 'agreed' ? settle(both.deal, late, both.deal.cover === 'promise' ? c.honours(boss, mine, late, both.deal) : 'till') : { deal: both.deal, till: late };
  return { ...both, belief: first.belief };
}
interface Season { evenings: number; out: number; late: number; paid: number; pocket: number; others: number; hands: number; beyond: number; broken: number; trust: number; regret: number; relied: { belief: number; kept: boolean; tight: boolean; posted: boolean }[] }
/** A year of Tuesdays and Fridays. What is late, who is asked, what bills come in and whether the skiff turns up are the same whoever is asking. `notice`: the week a card goes up on the gate. */
function season(seed: number, c: Chief, hand: Hand, notice = 99): Season {
  const s: Season = { evenings: 0, out: 0, late: 0, paid: 0, pocket: 0, others: 0, hands: 0, beyond: 0, broken: 0, trust: 0, regret: 0, relied: [] }, first = dayOf(START) - 4, knows = new Map<number, History>(), mine = new Map<number, History>(); let seen: History = [];
  const who = [3, 8, 12, 101, 102, 103], person = (pid: number, day: number): Worker => (pid < 100 ? usual(pid, day) : { ...usual(pid, day), temper: [0, 1, 2, 3, 4].map(i => between(2, 8, seed, 'temper', pid, i)) as unknown as Temper, purse: between(500, 5000, seed, 'purse', pid) });
  for (let week = 0; week < 50; week++) {
    const claims: Claim[] = [], monday = first + 7 * week, bill = (id: number, what: string, cents: number, cost: number): Claim => ({ id: 1e6 + week * 10 + id, who: 10, what, cents, by: (monday + 4) * DAY + 1020, cost });
    if (chance(30, 100, seed, 'inspection fee', week)) claims.push(bill(1, 'an inspection fee', 4500, between(3000, 9000, seed, 'inspection cost', week))); if (chance(20, 100, seed, 'fuel bill', week)) claims.push(bill(2, 'the fuel bill', 5000, between(8000, 25000, seed, 'fuel cost', week)));
    let till = fill(monday * DAY, 6500, claims);
    for (const [n, weekday] of [1, 4].entries()) {
      const day = monday + weekday, id = week * 2 + n + 1, pid = who[roll(6, seed, 'who is asked', id)], w = person(pid, day), until = day * DAY + between(1140, 1290, seed, 'until', id), a: Ask = { id, t: day * DAY + between(1040, 1088, seed, 'asked at', id), boss: c.boss.pid, worker: pid, until, pay: Math.floor((until - day * DAY - 1080) * between(38, 50, seed, 'rate', id)), fare: 2400, matters: roll(10, seed, 'matters', id), ...(week >= notice ? { posted: true } : {}) };
      const boss: Boss = { ...c.boss, late: between(4000, 20000, seed, 'late', id) }, comes = chance(12, 100, seed, 'surprise', id) ? [bill(5 + n, 'a bill nobody expected', between(2500, 5000, seed, 'surprise cents', id), between(6000, 20000, seed, 'surprise cost', id))] : [], came = chance(w.ways?.[0].sure ?? 0, 1000, seed, 'skiff', id);
      const know = knows.get(pid) ?? [], own = mine.get(pid) ?? [], cover = c.offer(boss, seen, own, till, a); s.evenings++; if (!cover) { s.late += boss.late; till = { ...till, claims: [...till.claims, ...comes] }; continue; }
      const cents = (d: Deal): number => { const t = tally(w, d, came); return sum(Object.values(t.parts)) + (t.cents === null ? 1e6 : 0); }, real = night(c, boss, cover, hand, a, w, know, own, till, comes), cost = cents(real.deal);
      // Had they known: the same evening, the same boss, and the best of the four things they could have said.
      const could = (['stay', 'ask', 'other', 'leave'] as const).map(x => cents(night(c, boss, cover, (_, o) => (x === 'ask' && (o.asked || o.cover === 'voucher') ? 'leave' : x), a, w, know, own, till, comes).deal));
      if (cost < 5e5) { s.hands += cost; s.regret += cost - Math.min(cost, ...could); } else s.beyond++;
      if (real.deal.state === 'no') s.late += boss.late; else s.out++; if (real.deal.by === 'pocket') s.pocket += real.deal.paid; else s.paid += real.deal.paid; if (real.deal.state === 'broken') s.broken++;
      if (real.deal.cover === 'promise' && (real.deal.state === 'kept' || real.deal.state === 'broken')) s.relied.push({ belief: real.belief, kept: real.deal.state === 'kept', tight: till.claims.length + comes.length > 0, posted: week >= notice });
      till = real.till; const l = lesson(real.deal); if (l.worker) { knows.set(pid, remember(know, l.worker)); mine.set(pid, remember(own, l.worker)); } if (l.boss) seen = remember(seen, l.boss);
    }
    s.others += sum(closeTill(till, (monday + 4) * DAY + 1260).lost.map(x => x.cost));
  }
  s.trust = mean(who.map(p => estimate(person(p, first).temper, knows.get(p) ?? [], c.boss.pid, (first + 350) * DAY))); return s;
}
function ride(n: number): void {
  title(`The ride home: ${n} seeds, a year of Tuesdays and Fridays, sixty-five dollars a week`);
  const run = (c: Chief, h: Hand): Season[] => Array.from({ length: n }, (_, i) => season(i + 1, c, h)), per = (l: Season[], f: (s: Season) => number): number => mean(l.map(s => f(s) / s.evenings));
  const line = (name: string, l: Season[]): (string | number)[] => [name, (100 * per(l, s => s.out)).toFixed(0), usd(per(l, s => s.late)), usd(per(l, s => s.paid)), usd(per(l, s => s.pocket)), usd(per(l, s => s.others)), usd(per(l, s => s.late + s.paid + s.pocket + s.others)), usd(per(l, s => s.hands)), usd(at(l.map(s => s.hands / s.evenings), .9)), (100 * per(l, s => s.broken)).toFixed(1), (100 * per(l, s => s.beyond)).toFixed(1), usd(per(l, s => s.regret)), mean(l.map(s => s.trust)).toFixed(0)];
  const head = ['', 'done', 'late jobs', 'till', 'pocket', 'others', 'together', 'the hand', 'worst tenth', 'broken', 'bedtimes', 'regret', 'trust'];
  say('Done: jobs finished out of a hundred. Then dollars an evening: what late jobs cost the works, what came out of the till and out of the boss’s pocket, what others went without because the till was empty, and all of that together. The hand: what the evening cost the one who was asked, where minus means they came out ahead. Worst tenth: the same, in the worst tenth of years. Broken: promises, out of a hundred evenings. Bedtimes: evenings that cost something no money covers, out of a hundred, and left out of the dollars. Regret: what the hand would have saved by giving the best of the four answers, knowing how it came out. Trust: out of a thousand, at the end of the year.');
  say(''); say('Six ways of asking, and people being themselves.'); const themselves = CHIEFS.map(c => run(c, PEOPLE['being themselves'])); table(head, CHIEFS.map((c, i) => line(c.name, themselves[i])));
  say(''); say('Four ways of answering, to somebody who weighs it up, somebody who means it, and somebody who does not.');
  for (const c of [CHIEFS[0], CHIEFS[3], CHIEFS[4]]) { table([c.name, ...head.slice(1)], Object.entries(PEOPLE).map(([name, h]) => line(name, run(c, h)))); console.log(''); }
  const relied = [...themselves.flat(), ...CHIEFS.slice(0, 5).flatMap(c => run(c, PEOPLE['taking everybody’s word']))].flatMap(s => s.relied), pct = (l: { kept: boolean }[]): string => (l.length ? `${Math.round(100 * mean(l.map(r => Number(r.kept))))}% of ${l.length}` : 'none');
  say('Where the simple model fails, one. A hand keeps one number for each person: how often they do what they say. Here is that number, on every evening somebody went by it, against what happened.');
  table(['they thought', 'evenings', 'on average', 'and it came'], [[0, 400], [400, 600], [600, 800], [800, 1001]].map(([lo, hi]) => { const l = relied.filter(r => r.belief >= lo && r.belief < hi); return [`${lo / 10} to ${Math.floor(hi / 10)}%`, l.length, l.length ? Math.round(mean(l.map(r => r.belief)) / 10) + '%' : '-', pct(l)]; }));
  // The same boss with eight weeks left.
  const end = Array.from({ length: n }, (_, i) => season(i + 1, { ...CHIEFS[0], offer: () => 'promise' }, PEOPLE['taking everybody’s word'], 42)).flatMap(s => s.relied);
  say(''); say('Two. A record is made of old reasons. Hollis again, weighing up only whether to pay what he has already promised, to people who take his word. For the last eight weeks there is a notice on the gate, and nobody will be asking anybody next year.');
  table(['', 'they thought', 'and it came'], [false, true].flatMap(posted => [false, true].map(tight => { const l = end.filter(r => r.posted === posted && r.tight === tight); return [`${posted ? 'after the notice' : 'before'}, ${tight ? 'somebody else needs the money' : 'money to spare'}`, Math.round(mean(l.map(r => r.belief)) / 10) + '%', pct(l)]; })));
}

// ---- the pump ----

const TIN = 6000, RULES: readonly [string, Rules][] = [['nothing between them', { gauge: false, tin: 0 }], ['a dial', { gauge: true, tin: 0 }], [`${usd(TIN, 0)} each in the tin`, { gauge: false, tin: TIN }], ['both', { gauge: true, tin: TIN }]];
function pumps(n: number): void {
  title(`The pump: ${n} seeds, ten years, two houses`);
  say('Left to themselves. Dollars a week.');
  table(['', 'Emeline', 'Walt', 'together', 'Emeline does hers', 'Walt does his', 'dry weeks a year', 'worst tenth, together'], RULES.map(([name, rules]) => { const l = Array.from({ length: n }, (_, i) => weeks(pump(i + 1, rules, (i % 2) as Side), 520, [mind('self', 0), mind('self', 1)])), per = (i: Side): number => mean(l.map(p => p.spent[i] / 520)); return [name, usd(per(0)), usd(per(1)), usd(per(0) + per(1)), (100 * mean(l.map(p => p.kept[0] / p.turns[0]))).toFixed(0) + '%', (100 * mean(l.map(p => p.kept[1] / p.turns[1]))).toFixed(0) + '%', mean(l.map(p => p.dry / 10)).toFixed(2), usd(at(l.map(p => (p.spent[0] + p.spent[1]) / 520), .9))]; }));
  say(''); say(`If both keep the same habit. An asterisk marks an equilibrium, which here means this. Every week’s rain comes from the same odds whatever last week was. Each house minds only its own costs. Each week there is one chance in ${1000 / (1000 - STILL_HERE)} that one of them moves away. They start with a clean strainer. Then nothing else at all that either could do, however it used what it had seen, would save that house more than a cent. Two asterisks: nor from anywhere else they might ever find themselves, so nobody is making a threat they would think better of. Without one, the bracket is the most either could save, over the whole time, by doing something else.`);
  const names = Object.keys(HABITS) as HabitName[], stable: string[] = [];
  table(['together, a week', ...RULES.map(r => r[0])], names.map(name => [name, ...RULES.map(([rn, rules]) => { const v = check(HABITS[name], HABITS[name], rules), both = v.weekly[0] + v.weekly[1]; if (v.credible) stable.push(`${name} with ${rn}, ${usd(both)}`); return `${usd(both)} ${v.credible ? '**' : v.equilibrium ? '*' : `(${usd(Math.max(...v.most), 0)})`}`; })]));
  say(''); say(`Two asterisks: ${stable.join('; ')}.`);
  const tin = check(HABITS.weather, HABITS.weather, RULES[2][1]), both = check(HABITS.steady, HABITS.steady, RULES[3][1]); if (tin.credible && both.credible) say(`A tin on its own holds them to the weeks that matter. Put a dial beside it and every harmless miss costs a deposit, so they clean a clean strainer all year, and it costs them ${usd(sum(both.weekly) - sum(tin.weekly))} a week more.`);
  const holds = Array.from({ length: 29 }, (_, i) => 1000 + i * 500).filter(tin => check(HABITS.weather, HABITS.weather, { gauge: false, tin }).equilibrium); if (holds.length) say(`Tried every five dollars from $10 to $150, with no dial: weather against weather is an equilibrium for ${holds.length} of the 29, the smallest ${usd(holds[0], 0)} and the largest ${usd(holds.at(-1)!, 0)}.`);
  // What she thinks he will do, against what he does.
  const next = (['self', 'weather', 'bargain', 'grudge', 'idle'] as const).map(who => {
    const his = mind(who === 'self' ? 'self' : HABITS[who], 1), l: { thinks: number; does: number; foul: boolean }[] = [];
    for (let s = 1; s <= n; s++) { let p = pump(s, RULES[0][1], 0), thinks = 0; for (let w = 0; w < 260; w++) { const v = view(p, p.turn); if (p.turn === 0) { const t = think(HOUSES[0], v); thinks = t.reckoning.other / 10; p = step(p, t.act); } else { const act = his(v); l.push({ thinks, does: act === 'keep' ? 100 : 0, foul: v.unsettled }); p = step(p, act); } } }
    const per = (x: typeof l): string => (x.length ? Math.round(mean(x.map(y => y.does))) + '%' : '-'); return [who === 'self' ? 'Walt himself' : `somebody who goes by ${who}`, Math.round(mean(l.map(x => x.thinks))) + '%', per(l), per(l.filter(x => x.foul)), per(l.filter(x => !x.foul))];
  });
  say(''); say('Where the simple model fails. With only the tap to go by, Emeline keeps one number for how often the house next door does its week. It cannot say which weeks.'); table(['next door', 'she thinks', 'they do', 'when it looks bad', 'when it looks fair'], next);
}

const PARTS: Record<string, (n: number) => void> = { works, pairs, ride, pump: pumps };
const args = process.argv.slice(2), only = args.filter(a => a.startsWith('--')).map(a => a.slice(2)), seeds = Number(args.find(a => !a.startsWith('--')) ?? 40);
if (!Number.isInteger(seeds) || seeds < 1 || only.some(x => !Object.hasOwn(PARTS, x))) { console.error(`A number of seeds, please, and any of ${Object.keys(PARTS).map(x => '--' + x).join(', ')}: node tools/policies.ts 40 --pump`); process.exit(1); }
const began = performance.now(); for (const [name, part] of Object.entries(PARTS)) if (!only.length || only.includes(name)) part(seeds);
console.log(`\n${((performance.now() - began) / 1000).toFixed(1)} seconds.`);
