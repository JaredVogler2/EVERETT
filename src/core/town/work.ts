// Places on people's books. Somebody has to be able to do the job, get there
// before it starts and get home after it ends, or the place stays empty and
// the reason is written down.
import { castId } from '../cast.ts';
import { DAY, dayOf, monthOf, YEAR } from '../clock.ts';
import { bits, chance, roll, word } from '../dice.ts';
import type { Hand, Owner, Trade, WorksNews } from '../works/types.ts';
import { TRADES } from '../works/types.ts';
import { storm, weekNo } from '../works/outside.ts';
import { AT, BODY, DEAD, FIRM, FIRMS, HERE, hm, JOB, KIND, SKILL, TIE, WAKE, WANT, WEEKDAYS_ONLY, weekday } from './codes.ts';
import { DAY_SHIFT, LEARN_SHIFT, NIGHT_SHIFT, OWNED, TRADE_FOUND, TRADE_ROLE, TRADE_SKILL, TRADE_SPOT, WORKS_TRADE } from './firms.ts';
import { COURSE_IN, COURSE_OUT, gapAt, LEARNS, replan, tonight } from './plan.ts';
import { homeSpot, some } from './roof.ts';
import { OUTSIDE, THE_WORKS, TIES_EACH } from './state.ts';
import type { State } from './state.ts';
import { news as tellTown } from './talk.ts';
import { both, feel, heirs, remember } from './ties.ts';
import { BRIDGE, NOTHING, trip, wayOver, why as half, YARD_SIDE } from './travel.ts';
import { IF_IDLE, newcomer } from './life.ts';
import { clear } from './money.ts';
import { keeps, used, yard } from './walls.ts';
import { LOT, USE } from './lots.ts';
import { holiday } from './day.ts';
import { machine, mail, noted, order, troubles, unpaid } from './trouble.ts';
import { keptBack, offered } from './hands.ts';

const SCARCE = word('hard to find'), MADE = word('a place made'), DAYS_OFF = word('days off'), SOON = word('hire soon'), NOISE = word('hire noise'), WHO_ELSE = word('who else'), REFUSE = word('refuse'), FIRST_BACK = word('first to go'), TEND = word('tide'), LEVEL = word('level'), COAST = word('up the coast'), TEMPLATE = word('new place'), LEARN = word('learners'), ANSWER = word('answer'), COURSE = word('course'), CO_OP = word('open it again');
/** Some days from now, on a day people work, while there is somebody in the office. */
export function morning(s: State, days: number, key = 0): number { let d = dayOf(s.now) + days; while (weekday(d) > 4 || holiday(d)) d++; return s.office(d, key); }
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
  const friend = inThere(s, p, J.firm[j]) < 0 ? 0 : 9;
  return Math.max(0, 56 - Math.floor(way / 3) + (need >= 0 && able ? 22 : 0) - P.late[p] * 5 + friend - (a > 58 ? 12 : 0) + (P.seek[p] ? Math.min(12, Math.floor((s.now - P.seek[p]) / (30 * DAY))) : 0) - (J.learner[j] ? Math.max(0, a - 20) * 3 : 0) + roll(24, s.seed, NOISE, s.lot(p), s.desk(j), key));
}
/** Where p keeps somebody they like who works there already, and would say a word for them. Or -1. */
function inThere(s: State, p: number, f: number): number { const P = s.people, J = s.posts; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i]; if (q && P.tWarm[i] > 48 && P.post[q] && J.firm[P.post[q]] === f) return i; } return -1; }
/** Somebody is needed at place j. A place to learn anywhere but the works was made for one person, and goes when they do. */
export function openUp(s: State, j: number, why = 0, soon = 3 + roll(16, s.seed, SOON, s.desk(j), dayOf(s.now))): void {
  const J = s.posts; J.who[j] = 0; J.open[j] = s.now; J.tries[j] = 0; J.given[j] = 0; J.why[j] = why; J.rev[j]++; if (J.learner[j] && !J.trade[j]) J.shut[j] = 1; if (!J.shut[j]) s.diary.add(morning(s, soon, s.desk(j)), JOB, WAKE.hire, j, 0, J.rev[j]);
}
/** The third time through the names with nobody on them, whoever wants the work done says so. */
const NOTICED = 2;
/** The wake-up: somebody goes through the names. */
export function recruit(s: State, j: number): void {
  const P = s.people, J = s.posts; if (J.shut[j] || J.who[j]) return;
  if (J.learner[j]) { learners(s, j); return; }
  const n = J.tries[j]++, key = dayOf(s.now), own = s.desk(j); let best = 0, top = 34 - n * 3, next = 0, second = top, stuck = 0, stuckTop = 40;
  const see = (p: number, extra: number): void => { if (P.coming[p] || p === best) return; const v = suits(s, p, j, key); if (v === UNREACHED) { if (roll(100, s.seed, REFUSE, s.lot(p), own) > stuckTop) { stuckTop = roll(100, s.seed, REFUSE, s.lot(p), own); stuck = p; } return; } if (v < 0) return; const w = v + extra; if (w > top) { next = best; second = top; top = w; best = p; } else if (w > second) { second = w; next = p; } };
  const L = s.seekers, all = L.length <= 40; for (const p of L) if (all || roll(L.length, s.seed, WHO_ELSE, own, key, s.lot(p)) < 40) see(p, 0);
  // People with a job who would rather have this one.
  for (let i = 0; i < 30; i++) { const p = s.anybody(WHO_ELSE, own, key, i + 60), o = P.post[p]; if (!o || !started(s, o) || o === j || s.now - J.since[o] < 300 * DAY || !J.wage[o] || s.chief[J.firm[o]] === p) continue; const rise = J.wage[j] - J.wage[o]; if (rise < J.wage[o] / 9 && P.want[p] !== WANT.better) continue; see(p, Math.min(26, Math.floor(rise / 5000)) - 14 + (P.want[p] === WANT.better ? 16 : 0)); }
  // Somebody who would have had it, if they had not just found something else.
  const had: [number, number][] = []; for (let i = 1, R = s.taken; i < R.length; i += 2) { const p = R[i]; if (!p || p === best || !s.here(p) || J.who[j] === p || !s.lately(R[i + 1], 60)) continue; const v = suits(s, p, j, key); if (v > top) had.push([v, R[i + 1]]); } const gone = some(had);
  if (best) { const e = take(s, j, best, [J.why[j], ...gone]); if (next) P.lost[next] = e; return; }
  // A place nobody can get to. Written down once, against the person who would have had it.
  if (stuck && n === 0) { const e = s.tell(KIND.refused, [stuck], { spot: J.spot[j], say: `${s.words.list[J.name[j]]}: no way there ${half(homeSpot(s, P.house[stuck]), J.spot[j], J.start[j], s.mask) === 'there' ? 'before it starts' : 'home after it ends'}`, why: [s.boatWhy, J.why[j]] }); remember(s, stuck, e, -30, 0); P.want[stuck] = WANT.move; }
  // Then somebody new to the town, if there is such a person. A works can be a year without an inspector.
  if (n >= 1 && J.firm[j] !== FIRM.works || n >= 2 && (!J.trade[j] || chance(TRADE_FOUND[TRADES[J.trade[j] - 1]], 100, s.seed, SCARCE, own, key))) { const p = newcomer(s, j); if (p) { take(s, j, p, [J.why[j], ...gone]); return; } }
  if (n === NOTICED) J.why[j] = s.tell(KIND.nobody, [s.chief[J.firm[j]]].filter(b => b && s.here(b)), { spot: J.spot[j], say: `nobody has come about the job: ${s.words.list[J.name[j]]}`, why: [J.why[j], ...gone, J.firm[j] === FIRM.works ? s.worksWhy : 0] });
  if (n >= 9 && J.firm[j] !== FIRM.crossing && J.firm[j] !== FIRM.works && !(OWNED.has(J.firm[j]) && !s.chief[J.firm[j]])) { J.shut[j] = 1; J.rev[j]++; return; }
  s.diary.add(morning(s, 16 + roll(18, s.seed, SOON, own, key, 5), own), JOB, WAKE.hire, j, 0, J.rev[j]);
}
/** What has somebody looking for work. Not everything that happens to people does. */
const LOOKS = new Set<number>([KIND.letgo, KIND.quit, KIND.retired, KIND.qualified, KIND.parted, KIND.moved, KIND.arrived, KIND.refused, KIND.well, KIND.evicted, KIND.rentshort, KIND.died]);
export const looking = (s: State, p: number): number => { const e = s.people.why[p]; return s.people.seek[p] && LOOKS.has(s.kindOf(e)) ? e : 0; };
/** Yes from both sides. They start on a Monday. */
export function take(s: State, j: number, p: number, why: number[], when = 0): number {
  const P = s.people, J = s.posts, had = P.post[p]; if (P.coming[p]) declines(s, p); J.who[j] = p; P.coming[p] = j; J.rev[j]++;
  const k = inThere(s, p, J.firm[j]), e = s.tell(KIND.hired, [p], { spot: J.spot[j], n: J.wage[j], say: s.words.list[J.name[j]], why: [...why, looking(s, p), s.lately(P.lost[p], 400), k < 0 ? 0 : P.got[P.tTo[k]], k < 0 ? 0 : P.tWhy[k], k < 0 ? 0 : P.tLast[k], P.got[p]] }); J.why[j] = e; P.lost[p] = 0; if (P.seek[p]) s.latest(s.taken, p, e); remember(s, p, e, 40, s.chief[J.firm[j]]);
  let t = when; if (!t) { let d = dayOf(s.now) + (had ? 14 : 5); while (weekday(d) !== 0 || holiday(d)) d++; t = d * DAY; } if (!had) s.look(p, false);
  s.diary.add(t, FIRST_STEP, WAKE.start, p, j, 0, p); return e;
}
const FIRST_STEP = BODY;
/** The wake-up: midnight before the first shift. */
export function begin(s: State, p: number, j: number): void {
  const P = s.people, J = s.posts; if (P.coming[p] !== j || J.who[j] !== p) return; P.coming[p] = 0;
  if (!s.here(p) || J.shut[j]) { if (!J.shut[j]) openUp(s, j, J.why[j]); if (s.here(p) && !P.post[p]) s.look(p, true); return; }
  const why = J.why[j]; if (P.post[p]) leaveJob(s, p, 'quit', [why], 'for a better place', true, false);
  P.post[p] = j; P.got[p] = why; P.rWork[p]++; J.since[j] = s.now; J.open[j] = 0; P.retired[p] = 0; P.own[p] = 0; s.look(p, false); P.early[p] = 0; if (J.learner[j]) P.course[p] = 0; if (P.want[p] === WANT.work || P.want[p] === WANT.better || P.want[p] === WANT.train) P.want[p] = J.learner[j] ? WANT.train : WANT.rest;
  if (!s.chief[J.firm[j]] || !s.here(s.chief[J.firm[j]]) || J.role[j] && J.wage[j] > 0 && ['depot manager', 'principal', 'county manager', 'dock manager', 'bus foreman'].includes(s.words.list[J.name[j]])) setChief(s, J.firm[j], p, why);
  if (s.chief[J.firm[j]] !== p) both(s, p, s.chief[J.firm[j]], TIE.colleague, 45, 34); replan(s, P.house[p], s.now);
}
/** Rings up and says they have changed their mind. */
export function declines(s: State, p: number): number {
  const P = s.people, J = s.posts, j = P.coming[p], e = s.tell(KIND.quit, [p], { spot: J.spot[j], say: 'changed their mind', why: [J.why[j]] });
  P.coming[p] = 0; openUp(s, j, e); if (!P.post[p]) { s.look(p, true); P.want[p] = WANT.work; } return e;
}
/** Which of the works' trades a role belongs to. If the name does not say, whatever they can do, or want to learn. */
function tradeFor(s: State, p: number, role: string, learner: boolean): number {
  const named = WORKS_TRADE[role] ?? TRADES.find(t => role.includes(TRADE_ROLE[t])), t = named ? TRADES.indexOf(named) : TRADES.findIndex(x => learner ? s.people.aim[p] === TRADE_SKILL[x] + 1 : (s.people.skills[p] >> TRADE_SKILL[x] & 1) === 1);
  return (t < 0 ? TRADES.indexOf('stores') : t) + 1;
}
const ONE_WHEEL = 'there is one wheel, and somebody else has it now';
/** A place for somebody because a scene says so: the one they have, an empty one like it, or one made for them. A boat has one wheel, so whoever had that hands it over. */
export function place(s: State, p: number, firm: number, role: string, spot: number, start: number, end: number, wage: number, learner: boolean, when: number): { e: number; j: number } {
  const P = s.people, J = s.posts, name = s.words.id(role), trade = firm === FIRM.works ? tradeFor(s, p, role, learner) : 0, night = trade && start >= hm(12) ? 1 : 0;
  // An empty morning watch does not entitle a new pilot to the afternoon one.
  const wheel = spot === AT.wheelhouse || spot === AT.launch;
  const like = (k: number): boolean => J.firm[k] === firm && (wheel
    ? J.spot[k] === spot && J.days[k] === WEEKDAYS_ONLY && J.start[k] < end && J.end[k] > start
    : trade ? J.trade[k] === trade : J.name[k] === name);
  const said = P.coming[p] ? declines(s, p) : 0, set = (k: number): void => { J.start[k] = start; J.end[k] = end; J.moved[k] = J.cut[k] = 0; J.spot[k] = spot; J.wage[k] = wage; }; let j = P.post[p];
  if (j && like(j) && !J.learner[j] === !learner) { set(j); replan(s, P.house[p], tonight(s.now)); return { e: said || s.tell(KIND.hired, [p], { spot, n: wage, say: role, why: [P.got[p]] }), j }; }
  let gap = 1e9, kind = 0; j = 0; for (let k = 1; k <= J.n; k++) { if (!like(k)) continue; kind ||= k; if (J.shut[k] || J.who[k] || !J.learner[k] !== !learner || J.night[k] !== night || J.days[k] !== WEEKDAYS_ONLY) continue; const d = Math.abs(J.start[k] - start) + Math.abs(J.end[k] - end); if (d < gap) { gap = d; j = k; } }
  let had = 0; if (!j && wheel) for (let k = 1; k <= J.n && !j; k++) if (like(k) && !J.shut[k] && J.who[k]) { j = k; had = J.who[k]; }
  if (!j) { j = J.add(); J.lot[j] = s.luck(MADE, s.lot(p), dayOf(s.now)); J.firm[j] = firm; J.days[j] = WEEKDAYS_ONLY; J.open[j] = s.now; J.learner[j] = learner ? 1 : 0; J.trade[j] = trade; J.night[j] = night; J.role[j] = trade ? learner ? 0 : 1 : J.role[kind]; J.skill[j] = trade ? TRADE_SKILL[TRADES[trade - 1]] + 1 : J.skill[kind]; }
  J.name[j] = name; set(j); const e = take(s, j, p, [said], when);
  if (had) if (P.coming[had] === j) { P.coming[had] = 0; P.why[had] = s.tell(KIND.letgo, [had], { spot, say: ONE_WHEEL, why: [e] }); if (!P.post[had]) { s.look(had, true); P.want[had] = WANT.work; } } else leaveJob(s, had, 'letgo', [e], ONE_WHEEL);
  if (trade) J.given[j] = when + YEAR; if (learner) s.diary.add(when + 3 * YEAR - 20 * DAY + roll(40 * DAY, s.seed, LEARN, s.lot(p), s.desk(j)), JOB, WAKE.qualify, p, j, 0, p); return { e, j };
}
/** Stopping. Returns the event, or 0 when leaving town or this world says it already. */
export function leaveJob(s: State, p: number, how: 'quit' | 'letgo' | 'retired' | 'silent', why: number[], say = '', reopen = true, plan = true): number {
  const P = s.people, J = s.posts, j = P.post[p], c = P.coming[p]; if (c && (how === 'silent' || how === 'retired')) { P.coming[p] = 0; openUp(s, c, why[0] ?? 0); } if (!j) return 0;
  if (!J.wage[j]) reopen = false;                                          // nobody is taken on to own half of a place
  const f = J.firm[j], boss = s.chief[f], theirs = J.who[j] === p; if (theirs) J.who[j] = 0; P.post[p] = 0; P.rWork[p]++; let e = 0;
  if (how !== 'silent') { e = s.tell(KIND[how], how === 'letgo' && boss && boss !== p ? [p, boss] : [p], { spot: J.spot[j], say: say || s.words.list[J.name[j]], why: [...why, P.got[p]] }); P.why[p] = e; remember(s, p, e, how === 'letgo' ? -55 : how === 'retired' ? 30 : 5, boss); }
  if (how === 'letgo') { if (boss) feel(s, p, boss, -10, -8, 12); if (!why[0] || s.kindOf(why[0]) !== KIND.closed) tellTown(s, e, p, 'was let go', 5, boss ? [p, boss] : [p]); }
  if (how === 'retired') P.retired[p] = 1; else if (how !== 'silent' && s.age(p) < 68 && P.limit[p] < 3 && !P.coming[p]) { s.look(p, true); P.want[p] = WANT.work; }
  if (theirs) if (reopen && !J.shut[j]) openUp(s, j, e || why[0] || 0); else if (!reopen) J.shut[j] = 1;
  P.got[p] = 0; if (boss === p) { s.chief[f] = 0; nextChief(s, f, e || why[0] || 0, p); } if (plan && P.house[p]) replan(s, P.house[p], tonight(s.now)); return e;
}
function setChief(s: State, f: number, p: number, e: number, was = s.chief[f]): void {
  if (s.chief[f] === p) return; s.chief[f] = p; keeps(s, f, was, p, e); const J = s.posts, P = s.people, done = new Set<number>();
  for (let j = 1; j <= J.n; j++) if (J.firm[j] === f && started(s, j)) { const h = P.house[J.who[j]]; if (h && !done.has(h)) { done.add(h); replan(s, h, tonight(s.now)); } }
  if (f === FIRM.school) for (let h = 1; h <= s.houses.n; h++) if (s.houses.home[h] && !done.has(h) && s.members(h).some(q => { const a = s.age(q); return a >= 3 && a < 19; })) replan(s, h, tonight(s.now));
}
/** Whoever has been there longest among those paid the most. */
function nextChief(s: State, f: number, e: number, was: number): void {
  const J = s.posts; let best = 0, top = -1; for (let j = 1; j <= J.n; j++) if (J.firm[j] === f && started(s, j) && !J.learner[j]) { const v = J.wage[j] * 1000 + Math.min(999, Math.floor((s.now - J.since[j]) / (YEAR / 12))); if (v > top || v === top && bits(s.seed, FIRST_BACK, s.lot(J.who[j])) > bits(s.seed, FIRST_BACK, s.lot(best))) { top = v; best = J.who[j]; } }
  if (best) setChief(s, f, best, e, was); else keeps(s, f, was, 0, e);
}

// ---- the works, seen from the town
/** Every place at the works there has ever been, in the order they were made. Worked out again after a copy. */
const floors = new WeakMap<State, { n: number; l: number[] }>();
function benches(s: State): readonly number[] { const J = s.posts; let k = floors.get(s); if (!k || k.n > J.n) floors.set(s, k = { n: 0, l: [] }); while (k.n < J.n) if (J.trade[++k.n]) k.l.push(k.n); return k.l; }
/** Everyone on the books there, lowest number first. */
export function roster(s: State): Hand[] {
  const J = s.posts, out: Hand[] = []; for (const j of benches(s)) if (started(s, j)) out.push({ pid: J.who[j], lot: s.lot(J.who[j]), trade: TRADES[J.trade[j] - 1], shift: J.night[j] ? 'night' : 'day', wage: J.wage[j], apprentice: J.learner[j] === 1, since: J.since[j] });
  return out.sort((a, b) => a.pid - b.pid);
}
/** Saturday morning. Last week's hours go in, and what they came to comes back. */
export function worksWeek(s: State): void {
  const J = s.posts, minutes = { airframe: 0, engine: 0, electrical: 0, inspect: 0, machine: 0, paint: 0, stores: 0 } as Record<Trade, number>, last = dayOf(s.now) - 1;
  for (const j of benches(s)) {
    if (!started(s, j)) continue; const p = J.who[j], k = J.trade[j] - 1, lost = Math.min(300, s.slack[k]);
    for (let d = s.worked + 1; d <= last; d++) if (weekday(d) < 5 && !holiday(d) && d * DAY >= J.since[j] && !gapAt(s, p, d * DAY + J.start[j])) minutes[TRADES[k]] += 540 - lost;
  }
  // What nobody writes down: a week at the shore in August, a child sent home from school, the tide over the road.
  const w = weekNo(last), off = (storm(s.seed, w) ? 60 : 0) + (monthOf(last * DAY) === 7 ? 90 : 0) + (last % 365 > 355 ? 400 : 0); TRADES.forEach((k, i) => { minutes[k] -= Math.floor(minutes[k] * (off + 15 + roll(51, s.seed, DAYS_OFF, i, w)) / 1000); });
  s.worked = last; worksNews(s, s.works.week(s.now, roster(s), minutes)); if (s.works.open) staff(s); yard(s, s.worksWhy);
}
export function payday(s: State): void {
  if (!s.works.open) return; const far = s.works.policy.owner === 'outside', hands = roster(s), r = s.works.payday(s.now, hands), P = s.people;
  for (const { pid, cents } of r.paid) fromWorks(s, pid, cents); worksNews(s, r.news); if (far) { const c = quietly(s); s.account[THE_WORKS] -= c; s.account[OUTSIDE] += c; }
  const done = new Set<number>(); for (const { pid } of r.paid) { const h = P.house[pid]; if (h && !done.has(h)) { done.add(h); clear(s, h); } } if (s.works.open) staff(s);
}
const owners = (): [number, number] => [castId('gus'), castId('linus')];
const OWNERS: readonly Owner[] = ['partners', 'linus', 'cooperative', 'astley', 'outside', 'nobody'];
/** Money for somebody, wherever they are by now: in at their own door, to whoever they left things to, or away after them. */
function reaches(s: State, p: number, cents: number): void { const P = s.people, h = P.house[P.fate[p] === DEAD ? heirs(s, p)[0] ?? 0 : p]; if (h && s.houses.home[h]) s.houses.cash[h] += cents; else s.account[OUTSIDE] += cents; }
function fromWorks(s: State, p: number, cents: number): void { s.account[THE_WORKS] -= cents; reaches(s, p, cents); }
/** The people it belongs to, or belonged to a minute ago. Nobody, when it is Astley's or somebody's from outside. */
function whose(s: State, owner: Owner): number[] {
  const [gus, linus] = owners(), E = s.events; if (owner === 'linus') return [linus]; if (owner === 'partners') { const l = [gus, linus].filter(p => s.here(p)); return l.length ? l : [gus, linus]; } if (owner !== 'cooperative') return [];
  // Once notice is given the hands go home a trade at a time. It was theirs as well.
  const l = roster(s).map(h => h.pid), gone: number[] = []; for (let e = E.n; e > 0 && s.now - E.get(e, 0) < 2 * YEAR; e--) { const k = s.kindOf(e), say = s.words.list[E.get(e, 3)]; if ((k === KIND.works || k === KIND.policy) && say.includes(NOTICE)) { for (const p of gone) if (!l.includes(p)) l.push(p); break; } if (k === KIND.letgo && ROLES.test(say)) gone.push(s.cast.get(E.get(e, 4), 0)); } return l.sort((a, b) => a - b);
}
const NOTICE = 'notice given at the works', HAS_IT: Record<string, string> = { partners: 'Gus and Linus have the works between them', linus: 'Linus has the works to himself', cooperative: 'the hands own the works now', astley: 'Astley has bought the works', outside: 'the works is sold to people from outside', nobody: NOTICE };
const SPOKEN: Record<string, (v: string) => string> = {
  owner: v => HAS_IT[v], bays: v => ['every bay shut', 'one bay open', 'two bays open', 'three bays open', 'all four bays open'][Number(v)], night: v => v === 'true' ? 'a night shift' : 'no night shift', training: v => v === '0' ? 'nobody taken on to learn' : `room for ${v === '1' ? 'one learner' : `${v} learners`}`, first: v => `order ${v} before everything else`,
  upkeep: v => ['nothing spent on the big machine', 'the big machine looked after', 'the big machine put right'][Number(v)], push: v => ({ oldest: 'the oldest job first', easy: 'the easy jobs first', promised: 'whatever was promised first' })[v] ?? v, ride: v => ({ none: 'no more rides home', promise: 'rides home on somebody’s word', voucher: 'rides home paid for' })[v] ?? v,
};
/** "bays 2, night false", the way somebody would say it. */
export const spoken = (note: string): string => note.split(', ').map(x => { const at = x.indexOf(' '); return SPOKEN[x.slice(0, at)]?.(x.slice(at + 1)) ?? x; }).join(', ');
const ROLES = new RegExp(`^(apprentice .*|${[...Object.values(TRADE_ROLE), ...Object.keys(WORKS_TRADE)].join('|')})$`);
/** What is for the owners goes to the owners. Astley keeps his with the rents, and head office is a long way from here. */
function toOwners(s: State, owner: Owner, who: readonly number[], cents: number): void {
  if (!who.length) s.account[owner === 'astley' ? FIRM.astley : OUTSIDE] += cents; who.forEach((p, i) => reaches(s, p, Math.floor(cents / who.length) + (i < cents % who.length ? 1 : 0)));
}
/** Who that was in the end: whoever is still alive, and for the others whoever they left it to. */
const got = (s: State, who: readonly number[]): number[] => [...new Set(who.map(p => s.people.fate[p] === DEAD ? heirs(s, p)[0] ?? 0 : p).filter(p => p))].slice(0, 8);
/** Head office takes a little of every bill, and says nothing about it. It is in the books. */
const quietly = (s: State): number => { const m = s.works.books().moved; return m.wages + m.returned + m.owners - m.lent + s.account[THE_WORKS]; };
export function worksNews(s: State, list: readonly WorksNews[]): void {
  for (const n of list) {
    if (n.pid && n.kind === 'paid') { fromWorks(s, n.pid, n.cents ?? 0); continue; }
    if (n.kind === 'paid') { const o = n.to ?? OWNERS[s.owned]; s.account[THE_WORKS] -= n.cents!; toOwners(s, o, whose(s, o), n.cents!); continue; }
    if (n.kind === 'reopened') s.owned = OWNERS.indexOf(n.note as Owner);
    // Whoever had it until now is paid by whoever has it next.
    if (n.kind === 'sold' && n.note !== 'jig') { const had = OWNERS[s.owned], who = whose(s, had); s.owned = OWNERS.indexOf(n.note as Owner); if (n.cents) { s.account[n.note === 'astley' ? FIRM.astley : OUTSIDE] -= n.cents; toOwners(s, had, who, n.cents); { const names = got(s, who); if (names.length) s.tell(KIND.gave, names, { spot: AT.office, n: n.cents, say: 'for the works', why: [s.worksWhy] }); } } continue; }
    if (n.kind === 'closed') { const o = n.to ?? OWNERS[s.owned], who = whose(s, o); s.owned = OWNERS.indexOf('nobody'); shutWorks(s, n.why ?? ''); if (n.cents) { s.account[THE_WORKS] -= n.cents; toOwners(s, o, who, n.cents); { const names = got(s, who); if (names.length) s.tell(KIND.gave, names, { spot: AT.office, n: n.cents, say: 'what was left when the works shut', why: [s.worksWhy] }); } } continue; }
    if (n.kind === 'shortpay') { const hands = roster(s).map(h => h.pid), e = s.tell(KIND.works, hands.slice(0, 8), { spot: AT.office, n: n.cents, say: 'wages paid short', why: [s.worksWhy, ...troubles(s, 400)] }); s.worksWhy = e; for (const p of hands) { P_strain(s, p); s.people.why[p] = e; } }
    else if (n.kind === 'held') keptBack(s, n); else if (n.kind === 'offer') offered(s, n);
    else if (n.kind === 'breakdown' || n.kind === 'mended') machine(s, n);
    else if (n.kind === 'late' || n.kind === 'cancelled') order(s, n);
    else if (n.kind === 'policy' && !n.pid) noted(s, n.note ?? '', s.tell(KIND.policy, [], { spot: AT.office, say: spoken(n.note ?? ''), why: [s.worksWhy, ...(n.why === 'money' || n.why === 'waiting' ? troubles(s, 300, 3) : [])] }));
    else if (n.kind === 'notice' && !n.pid) { s.worksWhy = s.tell(KIND.works, [], { spot: AT.gate, say: n.note === 'closing' ? NOTICE : n.note === 'suppliers' ? 'the suppliers want paying first' : `the ${n.note}`, why: [s.worksWhy, ...(n.note === 'mail contract lost' ? mail(s) : n.note === 'mail contract kept' ? [] : troubles(s, 700))] }); if (n.note === 'suppliers') unpaid(s, s.worksWhy); }
    else if (n.kind === 'sold' && !n.pid && n.note === 'jig') s.tell(KIND.works, [], { spot: AT.floor, n: n.cents, say: 'the big machine is sold', why: [s.worksWhy] });
  }
}
const P_strain = (s: State, p: number): void => { const [gus, linus] = owners(), o = s.works.policy.owner, to = o === 'partners' ? gus : o === 'linus' ? linus : s.chief[FIRM.works]; if (to && to !== p && s.here(to)) feel(s, p, to, -5, -4, 6); };
/** The doors shut, and everybody who was inside is told. */
function shutWorks(s: State, why: string): void {
  if (!s.worksOpen) return; s.worksOpen = 0; s.talked = 0; if (why === 'worth more empty') s.shutBy |= 1; if (why === 'head office') s.shutBy |= 2; const J = s.posts, say = { wages: 'the works cannot meet the wages', bills: 'the works is shut for its debts', careful: 'the works is shut, with everyone paid', 'worth more empty': 'the works is shut, and the building for rent', 'head office': 'head office has shut the works', decided: 'the owners shut the works' }[why] ?? 'the works is shut';
  const hands = roster(s).map(h => h.pid), e = s.tell(KIND.closed, hands.slice(0, 8), { spot: AT.gate, say, why: [s.worksWhy, ...troubles(s, 700)] }); s.worksWhy = e; tellTown(s, e, hands[0] ?? 0, 'the works is shut', 10, hands.slice(0, 5));
  for (let j = 1; j <= J.n; j++) if (J.trade[j] && !J.shut[j]) { J.shut[j] = 1; if (J.who[j]) { const p = J.who[j]; if (s.people.coming[p] === j) { s.people.coming[p] = 0; J.who[j] = 0; s.look(p, true); } else leaveJob(s, p, 'letgo', [e], '', false); } J.rev[j]++; }
  for (const p of owners()) if (s.here(p) && s.people.post[p]) leaveJob(s, p, 'retired', [e], '', false);
  s.diary.add(morning(s, 60 + roll(110, s.seed, CO_OP, dayOf(s.now))), JOB, WAKE.reopen, 0, 0, ++s.worksRev); yard(s, e);
}
/** While one bus a day is all there is, a day's work on the yard side has to fit between its coming and its going. */
export function fit(s: State, j: number): void {
  const J = s.posts, a = J.start[j], z = J.end[j], first = hm(7, 45), last = hm(17, 35); if (!YARD_SIDE[J.spot[j]] || z > hm(20)) return;
  // Whatever is too long for that is cut short.
  const by = a < first ? first - a : z > last ? Math.max(first - a, last - z) : 0, cut = Math.max(0, z + by - last); J.moved[j] = by; J.cut[j] = cut; J.start[j] += by; J.end[j] += by - cut;
}
/** Fits the books to what the works says it needs. */
export function staff(s: State): void {
  const J = s.posts, P = s.people, list = s.works.openings(s.now, roster(s)), left = new Map<number, number[]>(), code = (t: number, night: number, learner: number): number => t * 4 + night * 2 + learner;
  for (const j of benches(s)) if (!J.shut[j] && !started(s, j)) { const k = code(J.trade[j], J.night[j], J.learner[j]), l = left.get(k) ?? []; l.push(j); left.set(k, l); }
  const drop = (l: number[], n: number): void => { for (const j of l.filter(x => !J.who[x]).slice(0, n)) { J.shut[j] = 1; J.rev[j]++; } };
  for (const o of list) {
    const t = TRADES.indexOf(o.trade) + 1, night = o.shift === 'night' ? 1 : 0, k = code(t, night, o.apprentice ? 1 : 0), l = left.get(k) ?? []; left.delete(k);
    for (const j of l) if (!J.who[j]) J.wage[j] = o.wage;
    if (o.change < 0) { drop(l, l.length); sack(s, t, night, o.apprentice, -o.change); continue; }
    if (o.change === 1 && !o.apprentice && LEAN.has(s.works.policy.owner) && without(s, t, night)) { drop(l, l.length); continue; }
    if (l.length > o.change) drop(l, l.length - o.change);
    for (let i = l.length; i < o.change; i++) {
      const j = J.add(), [a, z] = o.apprentice ? LEARN_SHIFT : night ? NIGHT_SHIFT : DAY_SHIFT; J.lot[j] = s.luck(MADE, dayOf(s.now), k * 16 + i); J.firm[j] = FIRM.works; J.role[j] = o.apprentice ? 0 : 1; J.name[j] = s.words.id(o.apprentice ? `apprentice ${TRADE_ROLE[o.trade]}` : TRADE_ROLE[o.trade]); J.spot[j] = TRADE_SPOT[o.trade]; J.start[j] = a; J.end[j] = z; J.days[j] = WEEKDAYS_ONLY; J.wage[j] = o.wage; J.skill[j] = TRADE_SKILL[o.trade] + 1; J.trade[j] = t; J.night[j] = night; J.learner[j] = o.apprentice ? 1 : 0; if (wayOver(s.mask) === NOTHING) fit(s, j); openUp(s, j, s.worksWhy);
    }
  }
  for (const l of [...left].sort((a, b) => a[0] - b[0]).map(x => x[1])) drop(l, l.length);
  // Anybody owed a place whose place has gone.
  const owed: number[] = []; for (let j = 1; j <= J.n; j++) if (J.shut[j] && J.who[j] && P.coming[J.who[j]] === j) owed.push(J.who[j]); for (const p of owed.sort((a, b) => a - b)) { const c = P.coming[p]; P.coming[p] = 0; J.who[c] = 0; if (!P.post[p]) s.look(p, true); }
}
/** Newest first, with a mark against anybody who keeps missing the boat. When it is only a quiet month, whoever was taken on for the season has the season. */
function sack(s: State, trade: number, night: number, learner: boolean, n: number): void {
  const J = s.posts, P = s.people, l: number[] = [], quiet = LEAN.has(s.works.policy.owner) && s.now - s.events.get(s.worksWhy, 0) > 30 * DAY; for (const j of benches(s)) if (J.trade[j] === trade && J.night[j] === night && !!J.learner[j] === learner && started(s, j) && J.who[j] !== castId('hollis')) { if (J.given[j] > s.now || quiet && s.now - J.since[j] < 120 * DAY) n--; else l.push(j); }
  const stay = (j: number): number => Math.floor((s.now - J.since[j]) / (30 * DAY)) - P.late[J.who[j]] * 8;
  l.sort((a, b) => stay(a) - stay(b) || bits(s.seed, FIRST_BACK, s.lot(J.who[a]), s.now) - bits(s.seed, FIRST_BACK, s.lot(J.who[b]), s.now)); for (const j of l.slice(0, Math.max(0, n))) J.why[j] = leaveJob(s, J.who[j], 'letgo', [s.worksWhy], '', false);
}
/** Owners who send people home when a trade is quiet. They do not want them back the month after: for half a year they manage, unless it turns out they are two short. */
const LEAN = new Set<Owner>(['linus', 'astley', 'outside']);
function without(s: State, trade: number, night: number): boolean {
  const J = s.posts; for (let j = J.n; j > 0; j--) if (J.trade[j] === trade && J.night[j] === night && J.shut[j] && !J.learner[j] && s.kindOf(J.why[j]) === KIND.letgo && s.now - s.events.get(J.why[j], 0) < 180 * DAY) return true; return false;
}
/** The bank is waiting because of these two. Neither of them walks away from that. */
export const onTheDeed = (s: State, p: number): boolean => { const o = s.works.policy.owner, [gus, linus] = owners(); return s.works.waits(dayOf(s.now)) && (o === 'partners' && (p === gus || p === linus) || o === 'linus' && p === linus); };
/** Whoever is left of the owners decides what comes after them. */
export function ownerGone(s: State, p: number, why: number): void {
  const [gus, linus] = owners(), o = s.works.policy.owner; if (!s.works.open || p !== gus && p !== linus || o !== 'partners' && o !== 'linus') return;
  const other = p === gus ? linus : gus, able = s.here(other) && s.age(other) < 82; if (o === 'partners' && p === gus && able) { hand(s, 'linus', linus, why); return; } if (o === 'linus' && p !== linus) return; if (o === 'partners' && p === linus && able) return;
  const by = s.chief[FIRM.works] || gus; for (const to of chance(60, 100, s.seed, CO_OP, s.lot(p)) ? ['cooperative', 'astley', 'outside', 'nobody'] as const : ['astley', 'cooperative', 'outside', 'nobody'] as const) if (hand(s, to, to === 'cooperative' ? by : to === 'astley' ? castId('corvin') : by, why)) return;
}
function hand(s: State, to: 'linus' | 'cooperative' | 'astley' | 'outside' | 'nobody', by: number, why: number): boolean {
  if (!s.works.set(s.now, { owner: to }, by).ok) return false; goesTo(s, to, by, why); return true;
}
/** It is somebody else's now, and everybody hears whose. */
export function goesTo(s: State, to: Owner, by: number, why: number): void {
  s.worksWhy = s.tell(KIND.works, by && s.here(by) ? [by] : [], { spot: AT.office, say: HAS_IT[to], why: [why, s.worksWhy] }); if (to === 'outside') noted(s, 'bays', s.worksWhy); yard(s, s.worksWhy);
}
/** The wake-up: a shut works, and somebody who would like it open. */
export function reopen(s: State): void {
  if (s.works.open || s.worksOpen) return; const P = s.people, n = dayOf(s.now); s.diary.add(morning(s, 130 + roll(260, s.seed, CO_OP, n, 9)), JOB, WAKE.reopen, 0, 0, ++s.worksRev);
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
  s.worksOpen = 1; s.worksWhy = s.tell(KIND.opened, by, { spot: AT.gate, say: to === 'cooperative' ? 'the works is open again, and the hands own it' : to === 'astley' ? 'Astley has opened the works' : 'the works is open again under new people', why: [s.worksWhy] }); noted(s, 'bays', s.worksWhy); s.worked = dayOf(s.now) - 1; yard(s, s.worksWhy); staff(s); muster(s, list);
}
/** Everybody within reach who knows one of the trades and has nothing better, and some who have. */
export function mates(s: State, key: number): number[] {
  const P = s.people, out = new Set<number>(); for (const p of s.seekers) if (P.skills[p] & WORKS_SKILLS) out.add(p);
  for (let i = 0; i < 40; i++) { const p = s.anybody(CO_OP, key, i + 20); if (s.here(p) && P.skills[p] & WORKS_SKILLS && s.age(p) > 25 && s.age(p) < 64) out.add(p); } return [...out].sort((a, b) => a - b);
}
/** Whoever talked it into opening is there on the first Monday. */
export function muster(s: State, who: readonly number[]): void {
  const P = s.people, J = s.posts; for (let j = 1; j <= J.n; j++) {
    if (!J.trade[j] || J.shut[j] || J.who[j] || J.learner[j]) continue; let best = 0, top = 0;
    for (const p of who) { if (P.coming[p] || !s.here(p) || p === s.chief[s.posts.firm[P.post[p]]]) continue; const v = suits(s, p, j, dayOf(s.now)); if (v > top) { top = v; best = p; } } if (best) take(s, j, best, [s.worksWhy]);
  }
}
const WORKS_SKILLS = 1 << SKILL.airframe | 1 << SKILL.engine | 1 << SKILL.electrical | 1 << SKILL.inspect | 1 << SKILL.machine | 1 << SKILL.paint | 1 << SKILL.stores;

// ---- learning a trade
/** Every place to learn is asked for in writing. Every no has its reason. */
export function ask(s: State, p: number, firm: number, skill: number, why: number[] = []): number {
  const A = s.asks, a = A.add(); A.who[a] = p; A.firm[a] = firm; A.skill[a] = skill + 1; A.t[a] = s.now; A.event[a] = s.tell(KIND.applied, [p], { spot: firm === FIRM.works ? AT.office : AT.station, n: a, say: LEARNS[skill] ?? '', why: [...why, s.people.hope[p], looking(s, p), s.lately(s.people.lost[p], 400)] }); return a;
}
export function answer(s: State, a: number, yes: boolean, say: string, why: number[]): number {
  const A = s.asks, p = A.who[a]; A.state[a] = yes ? 1 : 2; A.decided[a] = s.now; A.say[a] = s.words.id(say); A.because[a] = why.find(w => w > 0) ?? 0;
  const e = A.answer[a] = s.tell(yes ? KIND.accepted : KIND.refused, [p], { spot: A.firm[a] === FIRM.works ? AT.office : AT.station, n: a, say, why: [A.event[a], ...why] }); if (s.here(p)) { remember(s, p, e, yes ? 65 : -48, 0); s.people.why[p] = e; } return e;
}
/** Everyone who would jump at a place in this trade. */
function hopefuls(s: State, skill: number, key: number, n: number): number[] {
  const P = s.people, out: number[] = []; const seen = (p: number, any: boolean): void => { if (out.length >= n || out.includes(p) || !s.here(p) || P.post[p] && P.want[p] !== WANT.train && P.want[p] !== WANT.better || P.coming[p]) return; const a = s.age(p); if (a < 16 || a > 27 || P.skills[p] >> skill & 1 || P.limit[p] === 3) return; if (P.aim[p] === skill + 1 || any && !P.aim[p]) out.push(p); };
  for (const p of s.seekers) seen(p, false); for (let i = 0; i < 260 && out.length < n; i++) seen(s.anybody(LEARN, key, i), i > 180); return out.sort((a, b) => a - b);
}
function learners(s: State, j: number): void {
  const J = s.posts, skill = J.skill[j] - 1, own = s.desk(j), l = hopefuls(s, skill, s.luck(LEARN, own, dayOf(s.now)), 5); J.tries[j]++; if (!l.length) { s.diary.add(morning(s, 30, own), JOB, WAKE.hire, j, 0, J.rev[j]); return; }
  for (const p of l) ask(s, p, FIRM.works, skill, [J.why[j]]); s.diary.add(morning(s, 8 + roll(8, s.seed, ANSWER, own, dayOf(s.now)), own), JOB, WAKE.answer, j, 0, J.rev[j], own);
}
/** The forms nobody has answered yet. One from somebody who has died or gone is taken out of the pile. */
function waiting(s: State, firm: number): number[] {
  const A = s.asks, out: number[] = []; for (let a = A.n; a > 0 && s.now - A.t[a] < 90 * DAY; a--) if (!A.state[a] && A.firm[a] === firm) if (s.here(A.who[a])) out.push(a); else { A.state[a] = 3; A.decided[a] = s.now; A.say[a] = s.words.id(s.people.fate[A.who[a]] === DEAD ? 'they died before it was read' : 'they had left before it was read'); }
  return out.reverse();
}
/** The wake-up: the foreman has read them all. */
export function choose(s: State, j: number): void {
  if (!j) { admit(s); return; } const J = s.posts, A = s.asks, skill = J.skill[j] - 1, list = waiting(s, FIRM.works).filter(a => A.skill[a] === skill + 1);
  if (J.shut[j] || J.who[j]) { for (const a of list) answer(s, a, false, s.works.open ? 'no place after all' : 'the works is shut', [s.worksWhy]); return; }
  let best = 0, top = 0; const v = new Map<number, number>(); for (const a of list) { const p = A.who[a], x = s.here(p) ? suits(s, p, j, dayOf(s.now)) : UNFIT, w = x < 0 ? x : x + s.temperOf(p, 4) * 3 + s.temperOf(p, 0); v.set(a, w); if (w > top) { top = w; best = a; } }
  const won = best ? answer(s, best, true, 'taken on to learn', []) : 0; for (const a of list.sort((x, y) => x - y)) { if (a === best) continue; const w = v.get(a)!; if (w === UNREACHED) answer(s, a, false, 'no boat gets them there in time', [s.boatWhy]); else if (w === UNFIT) answer(s, a, false, 'not work they are able to do', []); else answer(s, a, false, s.people.late[A.who[a]] > 2 ? 'late too often this year' : 'the place went to somebody else', [won]); }
  if (!best) { s.diary.add(morning(s, 40, s.desk(j)), JOB, WAKE.hire, j, 0, J.rev[j]); return; }
  const p = A.who[best]; if (s.people.post[p]) leaveJob(s, p, 'quit', [won], 'for the apprenticeship', true, false); take(s, j, p, [won]); s.diary.add(s.now + 3 * YEAR - 20 * DAY + roll(40 * DAY, s.seed, LEARN, s.lot(p), s.desk(j)), JOB, WAKE.qualify, p, j, 0, p);
}
/** The wake-up: an apprentice of three years, or a course at its end. */
export function qualify(s: State, p: number, j: number): void {
  const P = s.people, J = s.posts; if (!s.here(p)) return;
  if (j) {
    if (J.who[j] !== p || !started(s, j) || !J.learner[j]) return; const skill = J.skill[j] - 1, t = J.trade[j] - 1, now = t < 0 ? s.words.list[J.name[j]].replace(/^apprentice /, '') : TRADE_ROLE[TRADES[t]]; if (skill >= 0) P.skills[p] |= 1 << skill; P.aim[p] = 0; P.want[p] = WANT.rest; const e = s.tell(KIND.qualified, [p], { spot: J.spot[j], say: now, why: [P.got[p]] }); remember(s, p, e, 80, s.chief[J.firm[j]]); P.why[p] = e; J.learner[j] = 0; J.name[j] = s.words.id(now);
    if (t >= 0) { J.role[j] = 1; J.wage[j] = s.works.openings(s.now, []).find(o => !o.apprentice && o.trade === TRADES[t])?.wage ?? 330000; if (J.start[j] === LEARN_SHIFT[0] && J.end[j] === LEARN_SHIFT[1]) { J.end[j] = DAY_SHIFT[1]; if (wayOver(s.mask) === NOTHING) fit(s, j); } } replan(s, P.house[p]); return;
  }
  if (!P.course[p]) return; P.course[p] = 0; replan(s, P.house[p]);
  const skill = P.aim[p] - 1; if (skill < 0) return; P.skills[p] |= 1 << skill; P.aim[p] = 0; const e = s.tell(KIND.qualified, [p], { spot: AT.station, say: LEARNS[skill], why: [s.last(p, KIND.accepted), P.hope[p]] }); remember(s, p, e, 60, 0); if (!P.post[p] && !P.retired[p]) { s.look(p, true); P.want[p] = WANT.work; replan(s, P.house[p]); } else if (P.want[p] === WANT.train) P.want[p] = WANT.better;
}
/** Late August. The county runs a few courses, and the forms come in over a fortnight, whenever people get round to it. */
export function courses(s: State): void {
  const P = s.people, d = dayOf(s.now), y = Math.floor(d / 365); s.diary.add(morning(s, 365 - (d % 365 - 232)), JOB, WAKE.courses, 0); s.diary.add(morning(s, 18 + roll(5, s.seed, COURSE, y, 7)), JOB, WAKE.answer, 0);
  for (let p = 64; p <= P.n; p++) if (P.fate[p] === HERE && wantsCourse(s, p) && chance(s.age(p) < 20 ? 70 : 40, 100, s.seed, COURSE, s.lot(p), y)) s.diary.add(s.daytime(d + 1 + roll(14, s.seed, COURSE, s.lot(p), y, 8), s.lot(p)), JOB, WAKE.apply, p, 0, 0, p);
}
const wantsCourse = (s: State, p: number): boolean => { const P = s.people, a = s.age(p); return P.aim[p] > 0 && !((TRAINED_HERE | P.skills[p]) >> P.aim[p] - 1 & 1) && a > 16 && a < 35 && !P.course[p] && !(P.want[p] === WANT.train && P.post[p]); };
/** The wake-up: the form goes in the box, or they go and ask at the works. */
export function applies(s: State, p: number, how: number): void { if (!s.here(p) || how === IF_IDLE && s.people.post[p]) return; if (how) tryWorks(s, p); else if (wantsCourse(s, p)) ask(s, p, FIRM.county, s.people.aim[p] - 1); }
/** One morning in September. There are never enough places, and somebody has to read every form. */
function admit(s: State): void {
  const P = s.people, A = s.asks, y = Math.floor(dayOf(s.now) / 365), by = new Map<number, number[]>(); for (const a of waiting(s, FIRM.county)) by.set(A.skill[a], [...by.get(A.skill[a]) ?? [], a]);
  for (const [aim, l] of [...by].sort((a, b) => a[0] - b[0])) {
    const seats = 2 + roll(4, s.seed, COURSE, aim, y, 1); let k = 0, won = 0;
    for (const x of l.map(a => ({ a, p: A.who[a], v: s.temperOf(A.who[a], 4) * 4 + roll(40, s.seed, COURSE, s.lot(A.who[a]), y, 2) - P.late[A.who[a]] * 6 })).sort((a, b) => b.v - a.v || a.a - b.a)) {
      const spot = homeSpot(s, P.house[x.p]), ok = P.post[x.p] ? !YARD_SIDE[spot] || wayOver(s.mask) === BRIDGE : trip(spot, AT.station, COURSE_IN, COURSE_OUT, s.houses.car[P.house[x.p]] > 0, s.mask).ok;
      if (!ok) answer(s, x.a, false, 'no boat gets them there in time', [s.boatWhy]); else if (k++ >= seats) answer(s, x.a, false, 'no places left', [won]);
      else { won = answer(s, x.a, true, P.post[x.p] ? 'a place on the course, two evenings a week' : 'a place on the course', []); P.want[x.p] = WANT.train; let d = dayOf(s.now) + 5; while (weekday(d) !== 0) d++; s.diary.add(d * DAY, FIRST_STEP, WAKE.enrol, x.p, 0, 0, x.p); }
    }
  }
}
/** The wake-up: midnight before the first class. Nursing and teaching take two winters, the others one. */
export function enrol(s: State, p: number): void {
  const P = s.people, aim = P.aim[p]; if (!s.here(p) || !aim || P.course[p]) return; P.course[p] = 1; const h = P.house[p], d = dayOf(s.now), y = Math.floor(d / 365) + (aim - 1 === SKILL.care || aim - 1 === SKILL.teach ? 2 : 1);
  if (!P.post[p] && s.houses.size[h] > 1) s.look(p, false); replan(s, h, s.now); s.diary.add(morning(s, y * 365 + 160 + roll(12, s.seed, COURSE, s.lot(p), y, 5) - d, s.lot(p)), JOB, WAKE.qualify, p, 0, 0, p);
}
/** Somebody who has set their heart on the works asks at the office, whether or not there is a place. */
function tryWorks(s: State, p: number): void {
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
/** Four times a year each firm looks at its books and its people, some morning early in the month. */
export function quarter(s: State, m: number): void { for (let f = 0; f < FIRMS.length; f++) if (f !== FIRM.works) s.diary.add(morning(s, roll(9, s.seed, TEMPLATE, f, m, 9), f + 1), JOB, WAKE.books, f, m); }
/** The wake-up: too many hands, or too few. A place with nobody left in it starts again from the jobs it had. */
export function books(s: State, f: number): void {
  // The boat board opens and closes these posts. A quarterly review must
  // never copy a pilot's job, especially while the ferry is laid up.
  if (f === FIRM.crossing || f === FIRM.kitchen && !s.worksOpen && kitchenShut(s)) return;
  const J = s.posts, open: number[] = []; let count = 0; for (let j = 1; j <= J.n; j++) if (J.firm[j] === f && !J.shut[j]) { count++; if (!J.who[j]) open.push(j); }
  const want = Math.max(1, Math.round(s.aimed[f] * Math.min(1200, Math.max(400, s.level[f])) / 1000)), over = count - want, slack = Math.max(1, Math.floor(want / 40));
  if (over > slack) { let k = Math.min(over, Math.max(1, Math.floor(want / 25))); for (const j of open) if (k > 0) { J.shut[j] = 1; J.rev[j]++; k--; } if (k > 0) { const l: number[] = []; for (let j = 1; j <= J.n; j++) if (J.firm[j] === f && started(s, j) && J.who[j] !== s.chief[f]) l.push(j); l.sort((a, b) => J.since[b] - J.since[a] || bits(s.seed, FIRST_BACK, s.lot(J.who[a])) - bits(s.seed, FIRST_BACK, s.lot(J.who[b]))); const e = l.length ? s.tell(KIND.policy, s.chief[f] ? [s.chief[f]] : [], { spot: J.spot[l[0]], n: k, say: `fewer hands at the ${NAMES[f]}`, why: [!s.worksOpen && (f === FIRM.kitchen || f === FIRM.scrap) ? s.worksWhy : 0] }) : 0; for (const j of l.slice(0, k)) leaveJob(s, J.who[j], 'letgo', [e], '', false); } }
  else if (over < -slack) for (let k = 0; k < Math.min(-over, 3); k++) { const from: number[] = []; for (const all of [false, true]) if (!from.length) for (let j = 1; j <= J.n; j++) if (J.firm[j] === f && !J.trade[j] && J.wage[j] && (all || J.who[j] !== s.chief[f])) from.push(j); if (!from.length) break; const o = from[roll(from.length, s.seed, TEMPLATE, f, Math.floor(s.now / DAY), k)], j = J.add(); for (const c of ['firm', 'role', 'name', 'spot', 'start', 'end', 'moved', 'cut', 'days', 'wage', 'skill'] as const) J[c][j] = J[c][o]; openUp(s, j, s.worksOpen && (f === FIRM.kitchen || f === FIRM.scrap) ? s.worksWhy : 0); }
}
/** Nobody comes over the yard at noon any more. It keeps going for a year and a half on whoever is left, and then it does not. */
function kitchenShut(s: State): boolean {
  let shut = 0; for (let e = s.worksWhy, n = 0; e && n < 9 && !shut; n++) { if (s.kindOf(e) === KIND.closed) shut = e; e = s.events.get(e, 1) >>> 24 ? s.causes.get(s.events.get(e, 5), 0) : 0; } if (!shut || s.now - s.events.get(shut, 0) < 540 * DAY) return false;
  const J = s.posts, l: number[] = []; for (let j = 1; j <= J.n; j++) if (J.firm[j] === FIRM.kitchen && !J.shut[j]) l.push(j); if (!l.length) return true; const c = s.chief[FIRM.kitchen], e = s.tell(KIND.shut, c && s.here(c) ? [c] : [], { spot: AT.kitchen, n: -LOT.kitchen, say: 'the union kitchen, after eleven dinners in a week', why: [shut] }); used(s, LOT.kitchen, USE.empty, e);
  for (const j of l) { const p = J.who[j]; if (p && s.people.post[p] === j) leaveJob(s, p, s.age(p) > 66 ? 'retired' : 'letgo', [e], '', false); else if (p) { s.people.coming[p] = 0; J.who[j] = 0; if (s.here(p) && !s.people.post[p]) s.look(p, true); } J.shut[j] = 1; J.why[j] = e; J.rev[j]++; } return true;
}
export const NAMES = FIRMS.map(f => ({ works: 'works', crossing: 'crossing', buses: 'bus garage', parcels: 'parcel depot', bait: 'bait shop', grocer: 'grocer', hall: 'hall', school: 'school', clinic: 'clinic', repair: 'repair shop', club: 'lifting club', kitchen: 'union kitchen', scrap: 'scrap yard', astley: 'Astley office', crab: 'crab dock', county: 'county office' })[f]);
