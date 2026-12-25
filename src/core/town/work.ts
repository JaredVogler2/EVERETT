// Places on people's books. Somebody has to be able to do the job, get there
// before it starts and get home after it ends, or the place stays empty and
// the reason is written down.
import { castId } from '../cast.ts';
import { DAY, dayOf, YEAR } from '../clock.ts';
import { bits, chance, roll, word } from '../dice.ts';
import type { Hand, Trade, WorksNews } from '../works/types.ts';
import { TRADES } from '../works/types.ts';
import { AT, BODY, FIRM, FIRMS, HERE, hm, JOB, KIND, SKILL, TIE, WAKE, WANT, WEEKDAYS_ONLY, weekday } from './codes.ts';
import { DAY_SHIFT, LEARN_SHIFT, NIGHT_SHIFT, OWNED, TRADE_ROLE, TRADE_SKILL, TRADE_SPOT } from './firms.ts';
import { gapAt, replan, tonight } from './plan.ts';
import { homeSpot } from './roof.ts';
import { OUTSIDE, THE_WORKS, TIES_EACH } from './state.ts';
import type { State } from './state.ts';
import { news as tellTown } from './talk.ts';
import { both, feel, remember } from './ties.ts';
import { NOTHING, trip, wayOver, why as half, YARD_SIDE } from './travel.ts';
import { newcomer } from './life.ts';
import { clear } from './money.ts';
import { holiday } from './day.ts';

const SOON = word('hire soon'), NOISE = word('hire noise'), WHO_ELSE = word('who else'), REFUSE = word('refuse'), FIRST_BACK = word('first to go'), TEND = word('tide'), LEVEL = word('level'), COAST = word('up the coast'), TEMPLATE = word('new place'), LEARN = word('learners'), ANSWER = word('answer'), COURSE = word('course'), CO_OP = word('open it again');
/** Ten in the morning, some days from now, on a day people work. */
export function morning(s: State, days: number, minute = hm(10)): number { let d = dayOf(s.now) + days; while (weekday(d) > 4 || holiday(d)) d++; return d * DAY + minute; }
const heavy = (s: State, j: number): boolean => s.posts.trade[j] > 0 || s.posts.firm[j] === FIRM.crab;
export const started = (s: State, j: number): boolean => { const p = s.posts.who[j]; return p > 0 && s.people.post[p] === j; };

// ---- finding somebody
export const UNSKILLED = -1, UNFIT = -2, UNREACHED = -3;
/** How well p would suit a place. Below zero, why not. */
export function suits(s: State, p: number, j: number, key: number): number {
  const P = s.people, J = s.posts, need = J.skill[j] - 1, a = s.age(p), able = need < 0 || (P.skills[p] >> need & 1) === 1;
  if (!able && J.role[j]) return UNSKILLED; if (a < 16 || a > 71 || P.limit[p] === 3 || P.limit[p] === 2 && heavy(s, j) || J.learner[j] && a > 40) return UNFIT;
  const h = P.house[p]; if (!h) return UNFIT; const spot = homeSpot(s, h), t = trip(spot, J.spot[j], J.start[j], J.end[j], false, s.mask);
  if (!t.ok) { if (!s.houses.car[h] || !trip(spot, J.spot[j], J.start[j], J.end[j], true, s.mask).ok) return UNREACHED; }
  const way = t.ok ? J.start[j] - t.leave + (t.idle >> 2) + Math.min(45, 4 * (s.packed(t.out) + s.packed(t.back))) : 70; if (way > 130) return UNREACHED;
  let friend = 0; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i]; if (q && P.tWarm[i] > 48 && P.post[q] && J.firm[P.post[q]] === J.firm[j]) { friend = 9; break; } }
  return Math.max(0, 56 - Math.floor(way / 3) + (need >= 0 && able ? 22 : 0) - P.late[p] * 5 + friend - (a > 58 ? 12 : 0) + (P.seek[p] ? Math.min(12, Math.floor((s.now - P.seek[p]) / (30 * DAY))) : 0) - (J.learner[j] ? Math.max(0, a - 20) * 3 : 0) + roll(24, s.seed, NOISE, p, j, key));
}
/** Somebody is needed at place j. */
export function openUp(s: State, j: number, why = 0, soon = 3 + roll(16, s.seed, SOON, j, s.posts.rev[j])): void {
  const J = s.posts; J.who[j] = 0; J.open[j] = s.now; J.tries[j] = 0; J.why[j] = why; J.rev[j]++; if (!J.shut[j]) s.diary.add(morning(s, soon), JOB, WAKE.hire, j, 0, J.rev[j]);
}
/** The wake-up: somebody goes through the names. */
export function recruit(s: State, j: number): void {
  const P = s.people, J = s.posts; if (J.shut[j] || J.who[j]) return;
  if (J.learner[j]) { learners(s, j); return; }
  const n = J.tries[j]++, key = J.rev[j] * 16 + n; let best = 0, top = 34 - n * 3, stuck = 0, stuckTop = 40;
  const see = (p: number, extra: number): void => { if (P.coming[p] || p === best) return; const v = suits(s, p, j, key); if (v === UNREACHED) { if (roll(100, s.seed, REFUSE, p, j) > stuckTop) { stuckTop = roll(100, s.seed, REFUSE, p, j); stuck = p; } return; } if (v < 0) return; if (v + extra > top) { top = v + extra; best = p; } };
  const L = s.seekers, all = L.length <= 40; for (let i = 0; i < Math.min(40, L.length); i++) see(L[all ? i : roll(L.length, s.seed, WHO_ELSE, j, key, i)], 0);
  // People with a job who would rather have this one.
  for (let i = 0; i < 14; i++) { const o = 1 + roll(J.n, s.seed, WHO_ELSE, j, key, i + 60), p = J.who[o]; if (!p || !started(s, o) || o === j || s.now - J.since[o] < 300 * DAY || p < 64 && (p === 10 || p === 11 || J.role[o] && J.wage[o] === 0) || s.chief[J.firm[o]] === p) continue; const rise = J.wage[j] - J.wage[o]; if (rise < J.wage[o] / 9 && P.want[p] !== WANT.better) continue; see(p, Math.min(26, Math.floor(rise / 5000)) - 14 + (P.want[p] === WANT.better ? 16 : 0)); }
  if (best) { take(s, j, best, J.why[j] ? [J.why[j]] : []); return; }
  // A place nobody can get to. Written down once, against the person who would have had it.
  if (stuck && n === 0) { const e = s.tell(KIND.refused, [stuck], { spot: J.spot[j], say: `${s.words.list[J.name[j]]}: no way there ${half(homeSpot(s, P.house[stuck]), J.spot[j], J.start[j], s.mask) === 'there' ? 'before it starts' : 'home after it ends'}`, why: [s.boatWhy, J.why[j]] }); remember(s, stuck, e, -30, 0); P.want[stuck] = WANT.move; }
  if (n >= 1 && J.firm[j] !== FIRM.works || n >= 2) { const p = newcomer(s, j); if (p) { take(s, j, p, J.why[j] ? [J.why[j]] : []); return; } }
  if (n >= 9 && J.firm[j] !== FIRM.works && !(OWNED.has(J.firm[j]) && !s.chief[J.firm[j]])) { J.shut[j] = 1; J.rev[j]++; return; }
  s.diary.add(morning(s, 16 + roll(18, s.seed, SOON, j, key, 5)), JOB, WAKE.hire, j, 0, J.rev[j]);
}
/** Yes from both sides. They start on a Monday. */
export function take(s: State, j: number, p: number, why: number[], when = 0): number {
  const P = s.people, J = s.posts, had = P.post[p]; J.who[j] = p; P.coming[p] = j; J.rev[j]++;
  const e = s.tell(KIND.hired, [p], { spot: J.spot[j], n: J.wage[j], say: s.words.list[J.name[j]], why }); J.why[j] = e; remember(s, p, e, 40, s.chief[J.firm[j]]);
  let t = when; if (!t) { let d = dayOf(s.now) + (had ? 14 : 5); while (weekday(d) !== 0 || holiday(d)) d++; t = d * DAY; } if (!had) s.look(p, false);
  s.diary.add(t, FIRST_STEP, WAKE.start, p, j, 0, p); return e;
}
const FIRST_STEP = BODY;
/** The wake-up: midnight before the first shift. */
export function begin(s: State, p: number, j: number): void {
  const P = s.people, J = s.posts; if (P.coming[p] !== j || J.who[j] !== p) return; P.coming[p] = 0;
  if (!s.here(p) || J.shut[j]) { if (!J.shut[j]) openUp(s, j, J.why[j]); if (s.here(p) && !P.post[p]) s.look(p, true); return; }
  const why = J.why[j]; if (P.post[p]) leaveJob(s, p, 'quit', [why], 'for a better place', true, false);
  P.post[p] = j; P.rWork[p]++; J.since[j] = s.now; J.open[j] = 0; P.retired[p] = 0; P.own[p] = 0; s.look(p, false); P.early[p] = 0; if (P.want[p] === WANT.work || P.want[p] === WANT.better || P.want[p] === WANT.train) P.want[p] = J.learner[j] ? WANT.train : WANT.rest;
  if (!s.chief[J.firm[j]] || !s.here(s.chief[J.firm[j]]) || J.role[j] && J.wage[j] > 0 && ['depot manager', 'head teacher', 'county manager', 'dock manager', 'bus foreman'].includes(s.words.list[J.name[j]])) setChief(s, J.firm[j], p);
  if (s.chief[J.firm[j]] !== p) both(s, p, s.chief[J.firm[j]], TIE.colleague, 45, 34); replan(s, P.house[p], s.now);
}
/** Stopping. Returns the event, or 0 when leaving town or this world says it already. */
export function leaveJob(s: State, p: number, how: 'quit' | 'letgo' | 'retired' | 'silent', why: number[], say = '', reopen = true, plan = true): number {
  const P = s.people, J = s.posts, j = P.post[p], c = P.coming[p]; if (c && (how === 'silent' || how === 'retired')) { P.coming[p] = 0; openUp(s, c, why[0] ?? 0); } if (!j) return 0;
  if (!J.wage[j]) reopen = false;                                          // nobody is taken on to own half of a place
  const f = J.firm[j], boss = s.chief[f]; J.who[j] = 0; P.post[p] = 0; P.rWork[p]++; let e = 0;
  if (how !== 'silent') { e = s.tell(KIND[how], how === 'letgo' && boss && boss !== p ? [p, boss] : [p], { spot: J.spot[j], say: say || s.words.list[J.name[j]], why }); P.why[p] = e; remember(s, p, e, how === 'letgo' ? -55 : how === 'retired' ? 30 : 5, boss); }
  if (how === 'letgo') { if (boss) feel(s, p, boss, -10, -8, 12); if (!why[0] || s.kindOf(why[0]) !== KIND.closed) tellTown(s, e, p, 'was let go', 5, boss ? [p, boss] : [p]); }
  if (how === 'retired') P.retired[p] = 1; else if (how !== 'silent' && s.age(p) < 68 && P.limit[p] < 3 && !P.coming[p]) { s.look(p, true); P.want[p] = WANT.work; }
  if (reopen && !J.shut[j]) openUp(s, j, e || why[0] || 0); else if (!reopen) J.shut[j] = 1;
  if (boss === p) { s.chief[f] = 0; nextChief(s, f); } if (plan && P.house[p]) replan(s, P.house[p], tonight(s.now)); return e;
}
function setChief(s: State, f: number, p: number): void {
  if (s.chief[f] === p) return; s.chief[f] = p; const J = s.posts, P = s.people, done = new Set<number>();
  for (let j = 1; j <= J.n; j++) if (J.firm[j] === f && started(s, j)) { const h = P.house[J.who[j]]; if (h && !done.has(h)) { done.add(h); replan(s, h, tonight(s.now)); } }
  if (f === FIRM.school) for (let h = 1; h <= s.houses.n; h++) if (s.houses.home[h] && !done.has(h) && s.members(h).some(q => { const a = s.age(q); return a >= 3 && a < 19; })) replan(s, h, tonight(s.now));
}
/** Whoever has been there longest among those paid the most. */
function nextChief(s: State, f: number): void {
  const J = s.posts; let best = 0, top = -1; for (let j = 1; j <= J.n; j++) if (J.firm[j] === f && started(s, j) && !J.learner[j]) { const v = J.wage[j] * 1000 + Math.min(999, Math.floor((s.now - J.since[j]) / (YEAR / 12))); if (v > top || v === top && bits(s.seed, FIRST_BACK, J.who[j]) > bits(s.seed, FIRST_BACK, best)) { top = v; best = J.who[j]; } }
  if (best) setChief(s, f, best);
}

// ---- the works, seen from the town
/** Everyone on the books there, lowest number first. */
export function roster(s: State): Hand[] {
  const J = s.posts, out: Hand[] = []; for (let j = 1; j <= J.n; j++) if (J.trade[j] && started(s, j)) out.push({ pid: J.who[j], trade: TRADES[J.trade[j] - 1], shift: J.night[j] ? 'night' : 'day', wage: J.wage[j], apprentice: J.learner[j] === 1, since: J.since[j] });
  return out.sort((a, b) => a.pid - b.pid);
}
/** Saturday morning. Last week's hours go in, and what they came to comes back. */
export function worksWeek(s: State): void {
  const J = s.posts, minutes = { airframe: 0, engine: 0, electrical: 0, inspect: 0, machine: 0, paint: 0, stores: 0 } as Record<Trade, number>, last = dayOf(s.now) - 1;
  for (let j = 1; j <= J.n; j++) {
    if (!J.trade[j] || !started(s, j)) continue; const p = J.who[j], k = J.trade[j] - 1, lost = Math.min(300, s.slack[k]);
    for (let d = s.worked + 1; d <= last; d++) if (weekday(d) < 5 && !holiday(d) && d * DAY >= J.since[j] && !gapAt(s, p, d * DAY + J.start[j])) minutes[TRADES[k]] += 540 - lost;
  }
  s.worked = last; worksNews(s, s.works.week(s.now, roster(s), minutes)); if (s.works.open) staff(s);
}
export function payday(s: State): void {
  if (!s.works.open) return; const hands = roster(s), r = s.works.payday(s.now, hands), P = s.people;
  for (const { pid, cents } of r.paid) fromWorks(s, pid, cents); worksNews(s, r.news);
  const done = new Set<number>(); for (const { pid } of r.paid) { const h = P.house[pid]; if (h && !done.has(h)) { done.add(h); clear(s, h); } } if (s.works.open) staff(s);
}
/** Money out of the works, to a door, wherever the person is now. */
function fromWorks(s: State, p: number, cents: number): void { s.account[THE_WORKS] -= cents; const h = s.people.house[p]; if (h && s.houses.home[h]) s.houses.cash[h] += cents; else s.account[OUTSIDE] += cents; }
const owners = (): [number, number] => [castId('gus'), castId('linus')];
export function worksNews(s: State, list: readonly WorksNews[]): void {
  const [gus, linus] = owners();
  for (const n of list) {
    if (n.pid && n.kind === 'paid') { fromWorks(s, n.pid, n.cents ?? 0); continue; }
    if (n.kind === 'paid') { const to = s.works.policy.owner === 'astley' ? -1 : s.works.policy.owner === 'linus' ? [linus] : [gus, linus].filter(p => s.here(p)); if (to === -1) { s.account[THE_WORKS] -= n.cents!; s.account[FIRM.astley] += n.cents!; } else if (to.length) to.forEach((p, i) => fromWorks(s, p, Math.floor(n.cents! / to.length) + (i < n.cents! % to.length ? 1 : 0))); else { s.account[THE_WORKS] -= n.cents!; s.account[OUTSIDE] += n.cents!; } continue; }
    if (n.kind === 'sold' && n.cents && (n.note === 'astley' || n.note === 'outside')) { const from = n.note === 'astley' ? FIRM.astley : OUTSIDE; const to = [gus, linus].filter(p => s.here(p) && s.people.house[p]); s.account[from] -= n.cents; if (to.length) to.forEach((p, i) => { s.houses.cash[s.people.house[p]] += Math.floor(n.cents! / to.length) + (i < n.cents! % to.length ? 1 : 0); }); else s.account[OUTSIDE] += n.cents; }
    if (n.kind === 'shortpay') { const hands = roster(s).map(h => h.pid), e = s.tell(KIND.works, hands.slice(0, 8), { spot: AT.office, n: n.cents, say: 'wages paid short', why: [s.worksWhy] }); s.worksWhy = e; for (const p of hands) { P_strain(s, p); s.people.why[p] = e; } }
    else if (n.kind === 'breakdown' || n.kind === 'mended') s.tell(KIND.works, [], { spot: AT.floor, n: n.cents, say: n.kind === 'mended' ? 'the big machine is mended' : n.why === 'run down' ? 'the big machine has given out' : 'the big machine is down' });
    else if (n.kind === 'policy' && !n.pid) s.tell(KIND.policy, [], { spot: AT.office, say: n.note, why: [s.worksWhy] });
    else if (n.kind === 'notice' && !n.pid) { s.worksWhy = s.tell(KIND.works, [], { spot: AT.gate, say: n.note === 'closing' ? 'notice given at the works' : n.note === 'suppliers' ? 'the suppliers want paying first' : n.note ?? '', why: [s.worksWhy] }); }
    else if (n.kind === 'sold' && !n.pid && n.note === 'jig') s.tell(KIND.works, [], { spot: AT.floor, n: n.cents, say: 'the big machine is sold', why: [s.worksWhy] });
    else if (n.kind === 'closed') shutWorks(s, n.why ?? '');
  }
}
const P_strain = (s: State, p: number): void => { const [gus] = owners(); if (gus !== p) feel(s, p, gus, -5, -4, 6); };
/** The doors shut, and everybody who was inside is told. */
function shutWorks(s: State, why: string): void {
  if (!s.worksOpen) return; s.worksOpen = 0; s.talked = 0; if (why === 'worth more empty') s.shutBy |= 1; if (why === 'head office') s.shutBy |= 2; const J = s.posts, say = { wages: 'the works cannot meet the wages', bills: 'the works is shut for its debts', careful: 'the works is shut, with everyone paid', 'worth more empty': 'the works is shut, and the building to let', 'head office': 'head office has shut the works', decided: 'the owners shut the works' }[why] ?? 'the works is shut';
  const hands = roster(s).map(h => h.pid), e = s.tell(KIND.closed, hands.slice(0, 8), { spot: AT.gate, say, why: [s.worksWhy] }); s.worksWhy = e; tellTown(s, e, hands[0] ?? 0, 'the works is shut', 10, hands.slice(0, 5));
  for (let j = 1; j <= J.n; j++) if (J.trade[j] && !J.shut[j]) { J.shut[j] = 1; if (J.who[j]) { const p = J.who[j]; if (s.people.coming[p] === j) { s.people.coming[p] = 0; J.who[j] = 0; s.look(p, true); } else leaveJob(s, p, 'letgo', [e], '', false); } J.rev[j]++; }
  for (const p of owners()) if (s.here(p) && s.people.post[p]) leaveJob(s, p, 'retired', [e], '', false);
  s.diary.add(morning(s, 60 + roll(110, s.seed, CO_OP, s.worksRev)), JOB, WAKE.reopen, 0, 0, ++s.worksRev);
}
/** While one bus a day is all there is, a day's work on the yard side has to fit between its coming and its going. */
export function fit(s: State, j: number): void {
  const J = s.posts, a = J.start[j], z = J.end[j], first = hm(7, 45), last = hm(17, 35); if (!YARD_SIDE[J.spot[j]] || z > hm(20) || z - a > last - first) return;
  const by = a < first ? first - a : z > last ? last - z : 0; J.moved[j] = by; J.start[j] += by; J.end[j] += by;
}
/** Fits the books to what the works says it needs. */
export function staff(s: State): void {
  const J = s.posts, P = s.people, list = s.works.openings(s.now, roster(s)), left = new Map<number, number[]>(), code = (t: number, night: number, learner: number): number => t * 4 + night * 2 + learner;
  for (let j = 1; j <= J.n; j++) if (J.trade[j] && !J.shut[j] && !started(s, j)) { const k = code(J.trade[j], J.night[j], J.learner[j]), l = left.get(k) ?? []; l.push(j); left.set(k, l); }
  const drop = (l: number[], n: number): void => { for (const j of l.filter(x => !J.who[x]).slice(0, n)) { J.shut[j] = 1; J.rev[j]++; } };
  for (const o of list) {
    const t = TRADES.indexOf(o.trade) + 1, night = o.shift === 'night' ? 1 : 0, k = code(t, night, o.apprentice ? 1 : 0), l = left.get(k) ?? []; left.delete(k);
    for (const j of l) if (!J.who[j]) J.wage[j] = o.wage;
    if (o.change < 0) { drop(l, l.length); sack(s, t, night, o.apprentice, -o.change); continue; }
    if (l.length > o.change) drop(l, l.length - o.change);
    for (let i = l.length; i < o.change; i++) {
      const j = J.add(), [a, z] = o.apprentice ? LEARN_SHIFT : night ? NIGHT_SHIFT : DAY_SHIFT; J.firm[j] = FIRM.works; J.role[j] = o.apprentice ? 0 : 1; J.name[j] = s.words.id(o.apprentice ? `apprentice ${TRADE_ROLE[o.trade]}` : TRADE_ROLE[o.trade]); J.spot[j] = TRADE_SPOT[o.trade]; J.start[j] = a; J.end[j] = z; J.days[j] = WEEKDAYS_ONLY; J.wage[j] = o.wage; J.skill[j] = TRADE_SKILL[o.trade] + 1; J.trade[j] = t; J.night[j] = night; J.learner[j] = o.apprentice ? 1 : 0; if (wayOver(s.mask) === NOTHING) fit(s, j); openUp(s, j, s.worksWhy);
    }
  }
  for (const l of [...left].sort((a, b) => a[0] - b[0]).map(x => x[1])) drop(l, l.length);
  // Anybody owed a place whose place has gone.
  for (let p = 1; p <= P.n; p++) if (P.coming[p] && J.shut[P.coming[p]]) { const c = P.coming[p]; P.coming[p] = 0; J.who[c] = 0; if (!P.post[p]) s.look(p, true); }
}
/** Newest first, with a mark against anybody who keeps missing the boat. */
function sack(s: State, trade: number, night: number, learner: boolean, n: number): void {
  const J = s.posts, P = s.people, l: number[] = []; for (let j = 1; j <= J.n; j++) if (J.trade[j] === trade && J.night[j] === night && !!J.learner[j] === learner && started(s, j) && J.who[j] !== castId('hollis')) l.push(j);
  const stay = (j: number): number => Math.floor((s.now - J.since[j]) / (30 * DAY)) - P.late[J.who[j]] * 8;
  l.sort((a, b) => stay(a) - stay(b) || bits(s.seed, FIRST_BACK, J.who[a], s.now) - bits(s.seed, FIRST_BACK, J.who[b], s.now)); for (const j of l.slice(0, n)) leaveJob(s, J.who[j], 'letgo', [s.worksWhy], '', false);
}
/** Whoever is left of the owners decides what comes after them. */
export function ownerGone(s: State, p: number, why: number): void {
  const [gus, linus] = owners(), o = s.works.policy.owner; if (!s.works.open || p !== gus && p !== linus || o !== 'partners' && o !== 'linus') return;
  const other = p === gus ? linus : gus, able = s.here(other) && s.age(other) < 82; if (o === 'partners' && p === gus && able) { hand(s, 'linus', linus, why); return; } if (o === 'linus' && p !== linus) return; if (o === 'partners' && p === linus && able) return;
  const by = s.chief[FIRM.works] || gus; for (const to of chance(60, 100, s.seed, CO_OP, p) ? ['cooperative', 'astley', 'outside', 'nobody'] as const : ['astley', 'cooperative', 'outside', 'nobody'] as const) if (hand(s, to, to === 'cooperative' ? by : to === 'astley' ? castId('corvin') : by, why)) return;
}
function hand(s: State, to: 'linus' | 'cooperative' | 'astley' | 'outside' | 'nobody', by: number, why: number): boolean {
  if (!s.works.set(s.now, { owner: to }, by).ok) return false;
  s.worksWhy = s.tell(KIND.works, by ? [by] : [], { spot: AT.office, say: { linus: 'Linus has the works to himself', cooperative: 'the hands own the works now', astley: 'Astley has bought the works', outside: 'the works is sold to people from outside', nobody: 'notice given at the works' }[to], why: [why, s.worksWhy] }); return true;
}
/** The wake-up: a shut works, and somebody who would like it open. */
export function reopen(s: State): void {
  if (s.works.open || s.worksOpen) return; const P = s.people, n = s.worksRev; s.diary.add(morning(s, 130 + roll(260, s.seed, CO_OP, n, 9)), JOB, WAKE.reopen, 0, 0, ++s.worksRev);
  const list = mates(s, n); if (!list.length || !chance(62, 100, s.seed, CO_OP, n, 1)) return; const known = (p: number): number => { let v = 0; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) if (P.tTo[i]) v += P.tWarm[i] + P.tTrust[i]; return v; };
  const lead = list.reduce((a, b) => known(b) > known(a) ? b : a); let r: { ok: true } | { ok: false; why: string } = { ok: false, why: '' }, by = [lead], to = 'cooperative';
  // As many bays as there are hands and money for. The money is lent, and it may not come back.
  for (const bays of [4, 3, 2, 1]) {
    if (bays * 9 > list.length + 9) continue; r = s.works.set(s.now, { owner: 'cooperative', bays }, lead); if (r.ok) break;
    const m = /take \$([\d,]+).*There is \$([\d,]+)/.exec(r.why), cents = (x: string): number => Number(x.replace(/,/g, '')) * 100; if (!m) break;
    const need = cents(m[1]) - cents(m[2]) + 100, seen = new Set<number>(), lend: { p: number; c: number }[] = []; let sum = 0;
    for (const p of list) { const h = P.house[p]; if (!h || seen.has(h) || sum >= need || s.houses.cash[h] < 180000) continue; seen.add(h); const c = Math.min(Math.floor(s.houses.cash[h] * 4 / 10), need - sum); lend.push({ p, c }); sum += c; }
    if (sum < need) continue;
    for (const x of lend) if (s.works.loan(s.now, x.c, x.p).ok) { s.houses.cash[P.house[x.p]] -= x.c; s.account[THE_WORKS] += x.c; }
    r = s.works.set(s.now, { owner: 'cooperative', bays }, lead); by = [lead, ...lend.map(x => x.p).filter(p => p !== lead)].slice(0, 7); break;
  }
  // Somebody with money, if there is one left who has not tried it.
  if (!r.ok) for (const x of chance(50, 100, s.seed, CO_OP, n, 2) ? ['astley', 'outside'] as const : ['outside', 'astley'] as const) {
    if (r.ok || s.shutBy & (x === 'astley' ? 1 : 2) || x === 'astley' && !s.here(castId('corvin'))) continue;
    to = x; by = [x === 'astley' ? castId('corvin') : lead]; r = s.works.set(s.now, { owner: x, bays: list.length > 26 ? 4 : list.length > 15 ? 3 : 2 }, by[0]);
  }
  if (!r.ok) { const say = s.words.id(`they talked about opening the works again. ${r.why.replace(/ There is \$.*/, '')}`); if (say !== s.talked) s.tell(KIND.works, [lead], { spot: AT.hall, say: s.words.list[say], why: [s.worksWhy] }); s.talked = say; return; }
  s.worksOpen = 1; s.worksWhy = s.tell(KIND.opened, by, { spot: AT.gate, say: to === 'cooperative' ? 'the works is open again, and the hands own it' : to === 'astley' ? 'Astley has opened the works' : 'the works is open again under new people', why: [s.worksWhy] }); s.worked = dayOf(s.now) - 1; staff(s); muster(s, list);
}
/** Everybody within reach who knows one of the trades and has nothing better, and some who have. */
export function mates(s: State, key: number): number[] {
  const P = s.people, out = new Set<number>(); for (const p of s.seekers) if (P.skills[p] & WORKS_SKILLS) out.add(p);
  for (let i = 0; i < 40; i++) { const p = 64 + roll(P.n - 63, s.seed, CO_OP, key, i + 20); if (s.here(p) && P.skills[p] & WORKS_SKILLS && s.age(p) > 25 && s.age(p) < 64) out.add(p); } return [...out].sort((a, b) => a - b);
}
/** Whoever talked it into opening is there on the first Monday. */
export function muster(s: State, who: readonly number[]): void {
  const P = s.people, J = s.posts; for (let j = 1; j <= J.n; j++) {
    if (!J.trade[j] || J.shut[j] || J.who[j] || J.learner[j]) continue; let best = 0, top = 0;
    for (const p of who) { if (P.coming[p] || !s.here(p) || p === s.chief[s.posts.firm[P.post[p]]]) continue; const v = suits(s, p, j, s.worksRev); if (v > top) { top = v; best = p; } } if (best) take(s, j, best, [s.worksWhy]);
  }
}
const WORKS_SKILLS = 1 << SKILL.airframe | 1 << SKILL.engine | 1 << SKILL.electrical | 1 << SKILL.inspect | 1 << SKILL.machine | 1 << SKILL.paint | 1 << SKILL.stores;

// ---- learning a trade
/** Every place to learn is asked for in writing. Every no has its reason. */
export function ask(s: State, p: number, firm: number, skill: number, why: number[] = []): number {
  const A = s.asks, a = A.add(); A.who[a] = p; A.firm[a] = firm; A.skill[a] = skill + 1; A.t[a] = s.now; A.event[a] = s.tell(KIND.applied, [p], { spot: firm === FIRM.works ? AT.office : AT.station, n: a, say: LEARNS[skill] ?? '', why }); return a;
}
const LEARNS: Record<number, string> = { [SKILL.airframe]: 'an airframe apprenticeship', [SKILL.engine]: 'an engine apprenticeship', [SKILL.electrical]: 'an electrical apprenticeship', [SKILL.inspect]: 'learning inspection', [SKILL.machine]: 'a machinist’s apprenticeship', [SKILL.paint]: 'a painter’s apprenticeship', [SKILL.stores]: 'learning the stores', [SKILL.care]: 'the nursing course', [SKILL.teach]: 'the teaching course', [SKILL.office]: 'the office course', [SKILL.cook]: 'the cooking course', [SKILL.drive]: 'the driving course', [SKILL.boat]: 'the boat ticket', [SKILL.build]: 'the building course', [SKILL.farm]: 'the growing course', [SKILL.trade]: 'the shopkeeping course', [SKILL.music]: 'the music course' };
export function answer(s: State, a: number, yes: boolean, say: string, why: number[]): number {
  const A = s.asks, p = A.who[a]; A.state[a] = yes ? 1 : 2; A.decided[a] = s.now; A.say[a] = s.words.id(say); A.because[a] = why.find(w => w > 0) ?? 0;
  const e = A.answer[a] = s.tell(yes ? KIND.accepted : KIND.refused, [p], { spot: A.firm[a] === FIRM.works ? AT.office : AT.station, n: a, say, why: [A.event[a], ...why] }); if (s.here(p)) { remember(s, p, e, yes ? 65 : -48, 0); s.people.why[p] = e; } return e;
}
/** Everyone who would jump at a place in this trade. */
function hopefuls(s: State, skill: number, key: number, n: number): number[] {
  const P = s.people, out: number[] = []; const seen = (p: number, any: boolean): void => { if (out.length >= n || out.includes(p) || !s.here(p) || P.post[p] && P.want[p] !== WANT.train && P.want[p] !== WANT.better || P.coming[p]) return; const a = s.age(p); if (a < 16 || a > 27 || P.skills[p] >> skill & 1 || P.limit[p] === 3) return; if (P.aim[p] === skill + 1 || any && !P.aim[p]) out.push(p); };
  for (const p of s.seekers) seen(p, false); for (let i = 0; i < 260 && out.length < n; i++) seen(64 + roll(P.n - 63, s.seed, LEARN, key, i), i > 180); return out.sort((a, b) => a - b);
}
function learners(s: State, j: number): void {
  const J = s.posts, skill = J.skill[j] - 1, n = J.tries[j]++, l = hopefuls(s, skill, j * 8 + n, 5); if (!l.length) { s.diary.add(morning(s, 30), JOB, WAKE.hire, j, 0, J.rev[j]); return; }
  for (const p of l) ask(s, p, FIRM.works, skill, [J.why[j]]); s.diary.add(morning(s, 8 + roll(8, s.seed, ANSWER, j, n), hm(14)), JOB, WAKE.answer, j, 0, J.rev[j], j);
}
/** The wake-up: the foreman has read them all. */
export function choose(s: State, j: number): void {
  const J = s.posts, A = s.asks, skill = J.skill[j] - 1, list: number[] = []; for (let a = A.n; a > 0 && s.now - A.t[a] < 60 * DAY; a--) if (!A.state[a] && A.firm[a] === FIRM.works && A.skill[a] === skill + 1) list.push(a);
  if (J.shut[j] || J.who[j]) { for (const a of list) answer(s, a, false, s.works.open ? 'no place after all' : 'the works is shut', [s.worksWhy]); return; }
  let best = 0, top = 0; const v = new Map<number, number>(); for (const a of list) { const p = A.who[a], x = s.here(p) ? suits(s, p, j, a) : UNFIT, w = x < 0 ? x : x + s.temperOf(p, 4) * 3 + s.temperOf(p, 0); v.set(a, w); if (w > top) { top = w; best = a; } }
  for (const a of list.sort((x, y) => x - y)) { if (a === best) continue; const w = v.get(a)!; if (w === UNREACHED) answer(s, a, false, 'no boat gets them there in time', [s.boatWhy]); else if (w === UNFIT) answer(s, a, false, 'not work they are able to do', []); else answer(s, a, false, s.people.late[A.who[a]] > 2 ? 'late too often this year' : 'the place went to somebody else', []); }
  if (!best) { s.diary.add(morning(s, 40), JOB, WAKE.hire, j, 0, J.rev[j]); return; }
  const p = A.who[best]; if (s.people.post[p]) leaveJob(s, p, 'quit', [], 'for the apprenticeship', true, false); answer(s, best, true, 'taken on to learn', []); take(s, j, p, [A.answer[best]]); s.diary.add(s.now + 3 * YEAR - 20 * DAY + roll(40 * DAY, s.seed, LEARN, p, j), JOB, WAKE.qualify, p, j, 0, p);
}
/** The wake-up: an apprentice of three years, or a course at its end. */
export function qualify(s: State, p: number, j: number): void {
  const P = s.people, J = s.posts; if (!s.here(p)) return;
  if (j) {
    if (J.who[j] !== p || !started(s, j)) return; const skill = J.skill[j] - 1; P.skills[p] |= 1 << skill; P.aim[p] = 0; P.want[p] = WANT.rest; const t = J.trade[j] - 1, e = s.tell(KIND.qualified, [p], { spot: J.spot[j], say: TRADE_ROLE[TRADES[t]] }); remember(s, p, e, 80, s.chief[FIRM.works]); P.why[p] = e;
    J.learner[j] = 0; J.role[j] = 1; J.name[j] = s.words.id(TRADE_ROLE[TRADES[t]]); J.wage[j] = s.works.openings(s.now, []).find(o => !o.apprentice && o.trade === TRADES[t])?.wage ?? 330000; J.end[j] = DAY_SHIFT[1]; replan(s, P.house[p]); return;
  }
  const skill = P.aim[p] - 1; if (skill < 0) return; P.skills[p] |= 1 << skill; P.aim[p] = 0; const e = s.tell(KIND.qualified, [p], { spot: AT.station, say: LEARNS[skill] }); remember(s, p, e, 60, 0); if (!P.post[p] && !P.retired[p]) { s.look(p, true); P.want[p] = WANT.work; } else if (P.want[p] === WANT.train) P.want[p] = WANT.better;
}
/** Late August. The county runs a few courses at the depot end, and not enough of them. */
export function courses(s: State): void {
  const P = s.people, by = new Map<number, number[]>(); s.diary.add(morning(s, 365 - (dayOf(s.now) % 365 - 232)), JOB, WAKE.courses, 0);
  for (let p = 64; p <= P.n; p++) { if (P.fate[p] !== HERE || !P.aim[p] || TRAINED_HERE & 1 << P.aim[p] - 1) continue; const a = s.age(p); if (a < 17 || a > 34 || P.want[p] === WANT.train && P.post[p]) continue; if (!chance(a < 20 ? 70 : 40, 100, s.seed, COURSE, p, dayOf(s.now))) continue; const l = by.get(P.aim[p]) ?? []; l.push(p); by.set(P.aim[p], l); }
  for (const [aim, l] of [...by].sort((a, b) => a[0] - b[0])) {
    const seats = 2 + roll(4, s.seed, COURSE, aim, dayOf(s.now), 1), first = l.map(p => ({ p, v: s.temperOf(p, 4) * 4 + roll(40, s.seed, COURSE, p, dayOf(s.now), 2) - P.late[p] * 6, ok: trip(homeSpot(s, P.house[p]), AT.station, hm(9), hm(16), s.houses.car[P.house[p]] > 0, s.mask).ok })).sort((a, b) => b.v - a.v || a.p - b.p); let k = 0;
    for (const x of first) { const a = ask(s, x.p, FIRM.county, aim - 1); if (!x.ok) answer(s, a, false, 'no boat gets them there in time', [s.boatWhy]); else if (k++ >= seats) answer(s, a, false, 'no places left', []); else { answer(s, a, true, 'a place on the course', []); P.want[x.p] = WANT.train; s.diary.add(s.now + 300 * DAY + roll(420 * DAY, s.seed, COURSE, x.p, 5), JOB, WAKE.qualify, x.p, 0, 0, x.p); } }
  }
}
/** Somebody who has set their heart on the works asks at the office, whether or not there is a place. */
export function tryWorks(s: State, p: number): void {
  const P = s.people, J = s.posts, skill = P.aim[p] - 1; if (skill < 0 || !(WORKS_SKILLS >> skill & 1) || P.coming[p] || P.want[p] === WANT.train) return;
  const a = ask(s, p, FIRM.works, skill); for (let j = 1; j <= J.n; j++) if (J.learner[j] && !J.shut[j] && !J.who[j] && J.skill[j] === skill + 1) return;
  if (!s.works.open) answer(s, a, false, 'the works is shut', [s.worksWhy]); else answer(s, a, false, s.works.policy.training ? 'no place in that trade this year' : 'nobody is being taken on to learn', [s.worksWhy]);
}
/** The trades nobody but the works can teach. */
const TRAINED_HERE = WORKS_SKILLS;

// ---- how trade is
/** A slow tide in and out for each firm, the same for a seed whoever is watching. */
const tide = (s: State, f: number, amp: number): number => { const q = Math.floor(s.now / (YEAR * 3)), a = roll(2 * amp + 1, s.seed, TEND, f, q) - amp, b = roll(2 * amp + 1, s.seed, TEND, f, q + 1) - amp, x = s.now - q * YEAR * 3; return a + Math.floor((b - a) * x / (YEAR * 3)); };
const SWING = FIRMS.map(f => ({ works: 0, crossing: 0, buses: 40, parcels: 170, bait: 60, grocer: 70, hall: 0, school: 0, clinic: 30, repair: 60, club: 60, kitchen: 80, scrap: 120, astley: 60, crab: 200, county: 50 })[f]);
/** How things are up and down the coast, from -100 to 100. It takes years to turn. */
export const region = (s: State): number => { const wide = YEAR * 8, q = Math.floor(s.now / wide), a = roll(201, s.seed, COAST, q) - 100, b = roll(201, s.seed, COAST, q + 1) - 100; return a + Math.trunc((b - a) * (s.now - q * wide) / wide); };
export function levels(s: State): void {
  FIRMS.forEach((_, f) => { if (f === FIRM.works) return; const amp = SWING[f], goal = 1000 + (amp ? tide(s, f, amp) + Math.trunc(region(s) * 8 / 10) : 0) - (!s.worksOpen && (f === FIRM.kitchen || f === FIRM.scrap) ? 420 : 0); s.level[f] += Math.trunc((goal - s.level[f]) / 6) + (amp ? roll(25, s.seed, LEVEL, f, Math.floor(s.now / DAY)) - 12 : 0); });
}
/** Four times a year each firm looks at its books and its people. */
export function quarter(s: State): void {
  const J = s.posts, count = new Int32Array(FIRMS.length), open: number[][] = FIRMS.map(() => []); for (let j = 1; j <= J.n; j++) if (!J.shut[j]) { count[J.firm[j]]++; if (!J.who[j]) open[J.firm[j]].push(j); }
  for (let f = 0; f < FIRMS.length; f++) {
    if (f === FIRM.works) continue; const want = Math.max(1, Math.round(s.aimed[f] * Math.min(1200, Math.max(400, s.level[f])) / 1000)), over = count[f] - want, slack = Math.max(1, Math.floor(want / 40));
    if (over > slack) { let k = Math.min(over, Math.max(1, Math.floor(want / 25))); for (const j of open[f]) if (k > 0) { J.shut[j] = 1; J.rev[j]++; k--; } if (k > 0) { const l: number[] = []; for (let j = 1; j <= J.n; j++) if (J.firm[j] === f && started(s, j) && J.who[j] !== s.chief[f]) l.push(j); l.sort((a, b) => J.since[b] - J.since[a] || bits(s.seed, FIRST_BACK, J.who[a]) - bits(s.seed, FIRST_BACK, J.who[b])); const e = l.length ? s.tell(KIND.policy, s.chief[f] ? [s.chief[f]] : [], { spot: J.spot[l[0]], n: k, say: `fewer hands at the ${NAMES[f]}` }) : 0; for (const j of l.slice(0, k)) leaveJob(s, J.who[j], 'letgo', [e], '', false); } }
    else if (over < -slack) for (let k = 0; k < Math.min(-over, 3); k++) { const from: number[] = []; for (let j = 1; j <= J.n; j++) if (J.firm[j] === f && !J.trade[j] && J.wage[j] && J.who[j] !== s.chief[f]) from.push(j); if (!from.length) break; const o = from[roll(from.length, s.seed, TEMPLATE, f, Math.floor(s.now / DAY), k)], j = J.add(); for (const c of ['firm', 'role', 'name', 'spot', 'start', 'end', 'days', 'wage', 'skill'] as const) J[c][j] = J[c][o]; openUp(s, j); }
  }
}
export const NAMES = FIRMS.map(f => ({ works: 'works', crossing: 'crossing', buses: 'bus garage', parcels: 'parcel depot', bait: 'bait shop', grocer: 'grocer', hall: 'hall', school: 'school', clinic: 'clinic', repair: 'repair shop', club: 'lifting club', kitchen: 'union kitchen', scrap: 'scrap yard', astley: 'Astley office', crab: 'crab dock', county: 'county office' })[f]);
