// The crossing as a service. Once a month somebody stands on the pier and
// counts. Whoever is left behind makes somebody else late. Once a year, on the
// second Tuesday in November, the county looks at the numbers.
import { castId } from '../cast.ts';
import { DAY, dayOf, YEAR } from '../clock.ts';
import { bits, chance, roll, word } from '../dice.ts';
import { AT, BOAT, FIRM, HEART, HERE, hm, KIND, WAKE, weekday } from './codes.ts';
import { NEAR_WORK } from './life.ts';
import { Day, dayOn, fetched, holiday, KEPT, NO_PILOT, NO_SEAT, T_MISSED, T_NEED, T_RUN1, T_RUN2, T_THERE, T_WAY, T_WHO, T_WHY, term, waiting, WIDE } from './day.ts';
import { addGap, gapAt, HELD, R_CARE, replan, rowAt, SCHOOL_OUT, tonight } from './plan.ts';
import { homeSpot } from './roof.ts';
import { worn } from './orders.ts';
import { COUNTED, OUTSIDE } from './state.ts';
import type { State } from './state.ts';
import { news } from './talk.ts';
import { among, feel, remember } from './ties.ts';
import { ALL_RUNNING, BACK, BOAT as BY_BOAT, BOATS, boardOf, BRIDGE, BUS_SEATS, CALL, CALLS, DOWN, FIRST_OVER, FROM_YARD, LAUNCH, LAUNCH_OVER, NOTHING, RUNS, STOP_FROM, trip, wayOver, YARD_SIDE } from './travel.ts';
import { crossings } from './walls.ts';
import { declines, fit, leaveJob, openUp, started, take } from './work.ts';

const BUDGET = word('county budget'), CUT = word('cut'), STUCK = word('stranded'), RELIEF = word('relief'), ROTA = word('who answers'), SENIOR = word('who was first');
export const clockShort = (m: number): string => `${Math.floor(m / 60) % 12 || 12}:${m % 60 < 10 ? '0' : ''}${m % 60}`;
/** The club at the hall is meant to be over by half past six. */
const CLUB_SHUT = hm(18, 45);
/** The day as it was worked out this morning. Worked out again after a copy, to the same answer. */
const kept = new WeakMap<State, { day: Day; gaps: number; rows: number }>();
export function dayFor(s: State, d: number): Day {
  // A boat can be held before four. Absences can still change that count.
  if (s.now < d * DAY + hm(4)) return dayOn(s, d);
  const k = kept.get(s);
  if (k?.day.d === d && (!k.day.dispatch || k.gaps === s.gaps.n && k.rows === s.days.n)) return k.day;
  const day = dayOn(s, d); kept.set(s, { day, gaps: s.gaps.n, rows: s.days.n }); return day;
}

/** Something about today has changed. */
export const again = (s: State): void => { kept.delete(s); };
/** Four in the morning on a day somebody is going to count. */
export function count(s: State): void {
  const d = dayOf(s.now), day = dayFor(s, d), n = s.tally[COUNTED]++ % 12, J = s.posts, P = s.people, lost = new Int32Array(7), hands = new Int32Array(7);
  for (let r = 0; r < RUNS; r++) { s.riders[r * 12 + n] = day.riders[r]; s.left[r * 12 + n] = day.left[r]; }
  for (let i = 0; i < day.n; i++) {
    const o = i * WIDE, p = day.rec[o + T_WHO], m = day.rec[o + T_MISSED], j = P.post[p]; if (j && J.trade[j] && day.rec[o + T_WAY] === 0 && day.rec[o + T_THERE] > day.rec[o + T_NEED]) lost[J.trade[j] - 1] += day.rec[o + T_THERE] - day.rec[o + T_NEED];
    // Waiting for the small boat to come round again is only how it is, until it makes somebody late or takes an hour out of their evening.
    if (m > CALLS && (day.rec[o + T_THERE] >= 0 && day.rec[o + T_THERE] <= day.rec[o + T_NEED] + (day.rec[o + T_WAY] ? 60 : 0))) continue;
    if (m) {
      const at = day.byId[m - 1]!.at;
      if (!day.dispatch || at < day.dispatch) s.diary.add(d * DAY + at, BOAT, WAKE.missed, p, i, 0, p);
    }
  }
  if (day.dispatch) s.diary.add(d * DAY + day.dispatch, BOAT, WAKE.dispatch, n);
  s.diary.add(d * DAY + hm(23), BOAT, WAKE.faces, 0); for (let j = 1; j <= J.n; j++) if (J.trade[j] && started(s, j)) hands[J.trade[j] - 1]++; for (let k = 0; k < 7; k++) s.slack[k] = Math.floor(s.slack[k] / 2) + (hands[k] ? Math.floor(lost[k] / hands[k] / 2) : 0);
}
/** A late sick call can cost both sailings and the bus after them.
 * Settle the same monthly slot and send only the notices still due.
 * Earlier passenger lists and trip numbers are already history. */
export function dispatch(s: State, slot: number): void {
  const d = dayOf(s.now), day = dayFor(s, d), R = day.rec;
  if (!day.dispatch) return;
  const tied = day.noPilot ? s.tell(KIND.timetable, [], {
    spot: AT.landing, n: day.dispatch, say: 'no pilot for the late launch tonight', why: [day.pilotWhy],
  }) : 0;
  for (let r = 0; r < RUNS; r++) {
    if ((day.byId[r]?.at ?? 0) < day.dispatch) continue;
    s.riders[r * 12 + slot] = day.riders[r];
    s.left[r * 12 + slot] = day.left[r];
  }
  for (let i = 0; i < day.n; i++) {
    const o = i * WIDE, m = R[o + T_MISSED];
    if (!m) continue;
    const at = day.byId[m - 1]!.at, p = R[o + T_WHO];
    if (at >= day.dispatch) s.diary.add(d * DAY + at, BOAT, WAKE.missed, p, i, R[o + T_WHY] === NO_PILOT ? tied : 0, p);
  }
}
/** The same faces on the same boat, the same bus, and at the school gate when the bell goes. That is how people here get to know each other. Told late in the evening, when it is known who was taken ill at breakfast and never came. */
export function faces(s: State): void {
  const P = s.people, d = dayOf(s.now), day = dayFor(s, d), l: number[][] = [], there = (p: number, m: number): boolean => P.fate[p] === HERE && !gapAt(s, p, d * DAY + m);
  for (let i = 0; i < day.n; i++) for (const at of [T_RUN1, T_RUN2]) { const r = day.rec[i * WIDE + at] - 1, p = day.rec[i * WIDE + T_WHO]; if (r >= 0 && there(p, day.byId[r]?.at ?? hm(12))) (l[r] ??= []).push(p); }
  l.forEach((who, r) => among(s, who.sort((a, b) => a - b), d, r)); if (!term(d) || s.tally[COUNTED] % 3) return; const asked = new Set<number>(), gate: number[] = [];
  for (let q = 1; q <= P.n; q++) { if (P.fate[q] !== HERE || s.age(q) < 3 || s.age(q) > 9) continue; const r = rowAt(s, q, s.now), p = r ? s.days.get(r, R_CARE) : 0; if (!p || asked.has(p)) continue; asked.add(p); if (!waiting(s, p, d)) continue; const f = fetched(s, day, p); if (f.who && f.leave === SCHOOL_OUT + 4 && there(q, SCHOOL_OUT) && there(f.who, SCHOOL_OUT)) gate.push(f.who); }
  among(s, gate.sort((a, b) => a - b), d, RUNS);
}
/** Whoever is newest on that boat, by the job they took or the street they moved to. Before them there was a seat. */
function newest(s: State, day: Day, run: number): number {
  const R = day.rec, P = s.people; let e = 0; for (let i = 0; i < day.n; i++) { const o = i * WIDE, p = R[o + T_WHO]; if (R[o + T_RUN1] === run + 1 || R[o + T_RUN2] === run + 1) e = Math.max(e, P.got[p], s.houses.why[P.house[p]]); } return s.lately(e, 400);
}
/** The wake-up: it has gone without them. */
export function missed(s: State, p: number, i: number, notice = 0): void {
  const d = dayOf(s.now), day = dayFor(s, d), R = day.rec, o = i * WIDE, P = s.people; if (R[o + T_WHO] !== p || P.fate[p] !== HERE) return;
  const run = day.byId[R[o + T_MISSED] - 1]!, why = R[o + T_WHY], j = P.post[p], what = run.id >= CALLS ? 'the small boat' : run.hop > DOWN ? 'the bus around' : `the ${clockShort(run.at)}${run.hop > BACK ? ' bus' : ''}`, there = R[o + T_THERE], need = R[o + T_NEED];
  const e = s.tell(KIND.missed, [p], { spot: STOP_FROM[run.hop], n: run.at, say: why === NO_SEAT ? `${what}, no room` : why === NO_PILOT ? `${what}, no pilot` : why === KEPT ? `${what}, kept late` : what, why: [why === NO_SEAT ? newest(s, day, run.id) : 0, why === NO_SEAT ? s.boatWhy : notice, j ? P.got[p] : 0] });
  // Left standing by a full boat often enough, people live nearer or work somewhere else. There is only one bus round, so they do it sooner.
  if (why === NO_SEAT && j) { const r = roll(100, s.seed, STUCK, s.lot(p), d, 1), once = run.hop > DOWN; if (r < (once ? 25 : 7)) s.diary.add(s.saturday((d + 7) * DAY, s.lot(p)), HEART, WAKE.home, p, NEAR_WORK, P.rHeart[p]); else if (r < (once ? 60 : 11) && s.posts.wage[j] > 0 && s.chief[s.posts.firm[j]] !== p) { P.why[p] = e; leaveJob(s, p, 'quit', [e], once ? 'no seat on the bus around' : 'no room on the boat home'); return; } }
  if ((why !== NO_SEAT || run.id >= CALLS) && P.early[p] < 2 && chance(60, 100, s.seed, STUCK, s.lot(p), d)) { P.early[p]++; replan(s, P.house[p], tonight(s.now)); }
  if (R[o + T_WAY] === 0) { P.late[p] = Math.min(12, P.late[p] + 1); const by = there < 0 ? hm(23, 30) : there; if (by - need >= 12 || there < 0) s.diary.add(d * DAY + Math.max(by, run.at + 1), BOAT, WAKE.late, p, e, i, p); if (j && P.late[p] >= 5 && s.chief[s.posts.firm[j]] !== p && chance(50, 100, s.seed, CUT, s.lot(p), d)) { leaveJob(s, p, 'letgo', [e], 'late once too often'); } return; }
  // Somebody small may be waiting at the hall.
  const kid = waiting(s, p, d), f = kid ? fetched(s, day, p) : null, by = f && f.lost && f.leave > CLUB_SHUT ? f.leave : there < 0 ? hm(22, 45) : 0; if (by) s.diary.add(d * DAY + Math.max(run.at + 1, by), BOAT, WAKE.late, p, e, i, p);
}
/** The wake-up: here they are at last. Who has been waiting? */
export function late(s: State, p: number, e: number, i: number): void {
  const d = dayOf(s.now), day = dayFor(s, d), R = day.rec, o = i * WIDE, P = s.people, J = s.posts, j = P.post[p], there = R[o + T_THERE], need = R[o + T_NEED]; if (P.fate[p] !== HERE) return;
  if (R[o + T_WAY] === 0) {
    if (!j || s.posts.start[j] !== need) return; const boss = s.chief[J.firm[j]], n = there < 0 ? 0 : there - need;
    let q = 0; for (let x = 1, low = 5e9; x <= J.n; x++) if (x !== j && J.firm[x] === J.firm[j] && J.skill[x] === J.skill[j] && J.end[x] % 1440 === J.start[j] % 1440 && started(s, x) && !P.ill[J.who[x]]) { const v = bits(s.seed, RELIEF, s.desk(x), d); if (v < low) { low = v; q = J.who[x]; } }
    const l = s.tell(KIND.late, q ? [p, q] : boss && boss !== p ? [p, boss] : [p], { spot: J.spot[j], n, say: there < 0 ? 'never got there' : q ? 'and nobody to take over' : s.words.list[J.name[j]], why: [e] }); if (boss !== p) feel(s, boss, p, -3, 0, 3);
    if (q) { feel(s, q, p, -4, -3, 8); remember(s, q, l, -26, p); addGap(s, q, s.now + 1, s.now + 6 + (there < 0 ? 90 : 0), HELD, J.spot[j], l, p); if (there < 0 || n > 39) worn(s, q, p, l, there < 0 ? 90 : n); } return;
  }
  const small = waiting(s, p, d), kid = small && s.here(small) ? small : 0, f = kid ? fetched(s, day, p) : null, m = P.partner[p], mate = m && P.house[m] === P.house[p] ? m : 0;
  if (there < 0) { const left = f && !f.who ? kid : 0, l = s.tell(KIND.late, left ? [p, left] : mate ? [p, mate] : [p], { spot: YARD_SIDE[J.spot[j] || 0] ? AT.office : AT.shelter, say: 'did not get home', why: [e] }); if (left) remember(s, left, l, -44, p); if (mate) feel(s, mate, p, -2, -2, 7); return; }
  if (!f || !f.lost || f.leave <= CLUB_SHUT) return; const n = f.leave - hm(18, 30);
  // Whoever else could go has gone. That is an evening they had other ideas about.
  if (f.who && f.who !== p) { const l = s.tell(KIND.late, [p, f.who, kid], { spot: AT.hall, n, say: 'somebody else had to fetch them', why: [e] }); feel(s, f.who, p, -1, -1, 5); remember(s, kid, l, -14, p); return; }
  const l = s.tell(KIND.late, [p, kid], { spot: AT.hall, n, say: 'nobody to collect them', why: [e] }); remember(s, kid, l, -34, p); remember(s, p, l, -30, kid); feel(s, kid, p, -4, -1, 4);
}

// ---- November
/** People each way on one sailing and the one that brings the boat back, over the last ten counts. */
export function carried(s: State, i: number, over = 10): number { const n = Math.min(over, s.tally[COUNTED]); if (!n) return 0; let sum = 0; for (let k = 1; k <= n; k++) { const c = (s.tally[COUNTED] - k) % 12; sum += s.riders[i * 12 + c] + s.riders[(i === LAUNCH ? LAUNCH_OVER : i === 0 ? FIRST_OVER : 8 + i) * 12 + c]; } return Math.round(sum / n); }
/** Everybody whose working day depends on a sailing that does not run, or would without it. */
function hung(s: State, i: number, mask: number): number[] {
  const P = s.people, J = s.posts, out: number[] = []; for (let p = 1; p <= P.n; p++) { if (P.fate[p] !== HERE || !P.house[p]) continue; const j = P.post[p], spot = homeSpot(s, P.house[p]); if (!j) { if (P.seek[p] && YARD_SIDE[spot] && s.temperOf(p, 1) > 6) out.push(p); continue; } if (YARD_SIDE[spot] === YARD_SIDE[J.spot[j]]) continue; const a = trip(spot, J.spot[j], J.start[j], J.end[j], false, mask), b = trip(spot, J.spot[j], J.start[j], J.end[j], false, mask | 1 << i); if (b.ok && (!a.ok || a.idle > b.idle + 40)) out.push(p); } return out;
}
/** Second Tuesday in November, seven o'clock, the hall. */
export const hearing = (year: number): number => { let d = year * 365 + 304; while (weekday(d) !== 1) d++; return (d + 7) * DAY + hm(19); };
/** How many would be left standing on a pier on an ordinary day, if these were the boats. */
const crush = (s: State, mask: number): number => { let d = dayOf(s.now); while (weekday(d) > 4 || holiday(d)) d++; const day = new Day(s, d, mask); let n = 0; for (let r = 0; r < 16; r++) n += day.left[r]; return n; };
/** Brought back in the last eight years. Nobody wants that meeting again. */
const lately = (s: State, i: number): boolean => { const B = s.boats; for (let b = B.n; b > 0 && s.now - B.get(b, 0) < 8 * YEAR; b--) if (B.get(b, 1) >> i & 1 && !((b > 1 ? B.get(b - 1, 1) : ALL_RUNNING) >> i & 1)) return true; return false; };
/** What people brought to the table is half forgotten by next year, and wholly after three. */
function forget(s: State): void {
  const A = s.asking, l: number[] = []; for (let k = 0; k < 4; k++) A[k] >>= 1; for (let k = 4; k < 24; k++) { if (A[k] && s.events.get(A[k], 0) > s.now - 3 * YEAR && A[0] + A[1] + A[2] + A[3]) l.push(A[k]); A[k] = 0; } l.slice(-6).forEach((e, i) => { A[4 + i] = e; });
}
export function november(s: State): void {
  const y = Math.floor(s.now / YEAR); s.diary.add(hearing(y + 1), BOAT, WAKE.november, 0); const need = s.budget = 13 + roll(15, s.seed, BUDGET, y), proof = s.asking, events: number[] = []; for (let k = 4; k < 24; k++) if (proof[k]) events.push(proof[k]);
  const way = wayOver(s.mask); if (way === BRIDGE || way === CALL) { s.asking.fill(0); return; }
  const weigh = Math.floor(proof[0] / 4) + proof[1] + proof[2] + proof[3] + s.petition, since = s.now - s.cutAt, now = crush(s, s.mask), who = s.people.fate[castId('priya')] === HERE ? [castId('priya')] : [], back: { i: number; n: number }[] = [];
  if (way === NOTHING) { without(s, y, need, weigh, since, who, [...events, s.boatWhy]); return; }
  for (let i = 0; i <= LAUNCH; i++) if (!(s.mask >> i & 1)) back.push({ i, n: hung(s, i, s.mask).length + Math.max(0, now - crush(s, s.mask | 1 << i)) }); back.sort((a, b) => b.n - a.n || a.i - b.i);
  const say = (i: number, n: number, end: string): string => `the ${clockShort(FROM_YARD[i])}: ${n} a day, ${end}`, why = [...events, s.boatWhy]; let e = 0, mask = s.mask, i = -1;
  if (back.length && back[0].n * 2 + weigh >= need && since > YEAR * 3 / 4) { i = back[0].i; mask |= 1 << i; e = s.tell(KIND.review, who, { spot: AT.hall, n: back[0].n, say: `the ${clockShort(FROM_YARD[i])} to run again: ${back[0].n} people would use it`, why }); }
  else {
    // The quietest boat, unless the people on it would only be left behind by the next one.
    const list = [2, 3, 5, 6].filter(k => s.mask >> k & 1 && !lately(s, k)).map(k => ({ i: k, n: carried(s, k) + Math.floor(weigh / 2) + (k === LAUNCH && s.works.policy.night ? 14 : 0) })).sort((a, b) => a.n - b.n || a.i - b.i), poor = list.filter(x => x.n < need), low = poor.find(x => crush(s, s.mask & ~(1 << x.i)) <= now + 5);
    if (low && since > YEAR * 14 / 5 && chance(55, 100, s.seed, CUT, y, 1)) { i = low.i; mask &= ~(1 << i); e = s.tell(KIND.review, who, { spot: AT.hall, n: carried(s, i), say: say(i, carried(s, i), 'to stop'), why }); }
    else if (s.packed(4) > 5 && chance(60, 100, s.seed, CUT, y, 2)) e = s.tell(KIND.review, who, { spot: AT.hall, n: s.packed(4) + 3, say: `the ${clockShort(FROM_YARD[4])}: ${s.packed(4) + 3} left on the pier most nights, and no money for another boat`, why });
    else { const at = low ?? list[0]; e = s.tell(KIND.review, who, { spot: AT.hall, n: at ? carried(s, at.i) : 0, say: at ? say(at.i, carried(s, at.i), !low && poor.length ? 'it stays, the others are full' : 'it stays') : 'nothing to change', why }); }
  }
  forget(s); if (i < 0) return; s.petition = 0; let on = (y + 1) * 365 + 2; while (weekday(on) !== 0) on++; s.diary.add(on * DAY, BOAT, WAKE.timetable, e, i * 2 + (mask >> i & 1), 0, i);
}
/** The wake-up, or a scene: the board on the pier is changed. `arg` is a sailing, twice over, and one more if it is to run. */
export function timetable(s: State, arg: number, why: number, by = 0): number {
  if (arg >= NEW_BOARD) return crossing(s, BOATS, 0, 0, [why], arg - NEW_BOARD); if (wayOver(s.mask) !== BOATS) return 0;
  const mask = arg & 1 ? s.mask | 1 << (arg >> 1) : s.mask & ~(1 << (arg >> 1)); if (mask === s.mask) return 0; const i = arg >> 1, on = (arg & 1) === 1, P = s.people, was = s.mask, row = s.boats.add();
  const e = s.tell(KIND.timetable, by ? [by] : [], { spot: AT.landing, n: FROM_YARD[i], say: on ? `the ${clockShort(FROM_YARD[i])} runs again` : `no ${clockShort(FROM_YARD[i])}`, why: [why] }); s.boats.set(row, 0, s.now); s.boats.set(row, 1, mask); s.boats.set(row, 2, e); s.mask = mask; s.boatWhy = e; s.cutAt = s.now;
  const stuck: number[] = []; for (let h = 1; h <= s.houses.n; h++) if (s.houses.home[h] && s.houses.size[h]) replan(s, h, s.now); if (on) return e;
  for (let p = 1; p <= P.n; p++) { const j = P.post[p]; if (P.fate[p] !== HERE || !j) continue; const spot = homeSpot(s, P.house[p]); if (YARD_SIDE[spot] === YARD_SIDE[s.posts.spot[j]]) continue; const a = trip(spot, s.posts.spot[j], s.posts.start[j], s.posts.end[j], false, was), b = trip(spot, s.posts.spot[j], s.posts.start[j], s.posts.end[j], false, mask); if (a.ok && (!b.ok || b.idle > a.idle + 40)) stuck.push(p); }
  s.petition += stuck.length; for (const p of stuck) { remember(s, p, e, -42, 0); P.why[p] = e; const j = P.post[p], h = P.house[p], b = trip(homeSpot(s, h), s.posts.spot[j], s.posts.start[j], s.posts.end[j], s.houses.car[h] > 0, mask); if (b.ok) continue; const r = roll(100, s.seed, STUCK, s.lot(p), s.now); if (r < 24 && s.houses.cash[h] > 320000) { s.houses.cash[h] -= 260000; s.account[OUTSIDE] += 260000; s.houses.car[h] = 1; replan(s, h, s.now); } else if (r < 52) { P.why[p] = e; s.diary.add(s.saturday((dayOf(s.now) + 5) * DAY, s.lot(p)), HEART, WAKE.home, p, NEAR_WORK, P.rHeart[p]); } else leaveJob(s, p, 'quit', [e], 'no boat home any more'); }
  return e;
}
/** October, if anybody is still stranded: a paper by the ferry with their names on it. */
export function paper(s: State): void {
  if (wayOver(s.mask) !== BOATS) return; let best = -1, l: number[] = []; for (let i = 0; i <= LAUNCH; i++) if (!(s.mask >> i & 1)) { const x = hung(s, i, s.mask); if (x.length > l.length) { l = x; best = i; } } if (best < 0 || l.length < 4) return; s.petition = l.length;
  s.tell(KIND.told, l.slice(0, 7), { spot: AT.landing, n: l.length, say: `a paper by the ferry for the ${clockShort(FROM_YARD[best])}`, why: [s.boatWhy] });
}

// ---- some other way over
/** A year without a boat. Now and then the county finds the money for one, and then it runs all day: everything but the 6:40 and the late launch. */
const SOME = 0b0111110, NEW_BOARD = 64, FOUND = word('found the money');
function without(s: State, y: number, need: number, weigh: number, since: number, who: number[], why: number[]): void {
  const P = s.people, J = s.posts; let n = 0; for (let p = 1; p <= P.n; p++) { const h = P.house[p], j = P.post[p]; if (P.fate[p] !== HERE || !h) continue; const spot = homeSpot(s, h); if (!j) { if (P.seek[p] && YARD_SIDE[spot]) n++; continue; } if (YARD_SIDE[spot] !== YARD_SIDE[J.spot[j]] && trip(spot, J.spot[j], J.start[j], J.end[j], false, SOME).ok) n++; }
  for (let j = 1; j <= J.n; j++) if (!J.shut[j] && !J.who[j] && YARD_SIDE[J.spot[j]]) n++;
  // A ferry has to be bought and a crew found, so it takes more than being needed. Everything anybody has brought to the table helps.
  const odds = Math.min(80, Math.floor((n - need) / 5) + weigh - s.petition + Math.floor(s.petition / 5)), yes = since > YEAR * 3 / 4 && chance(Math.max(3, odds), 100, s.seed, FOUND, y), e = s.tell(KIND.review, who, { spot: AT.hall, n, say: yes ? `a ferry again, five times a day: ${n} people would use it` : `still no boat. ${n} people would use one`, why }); forget(s);
  if (!yes) return; s.petition = 0; let on = (y + 1) * 365 + 2; while (weekday(on) !== 0) on++; s.diary.add(on * DAY, BOAT, WAKE.timetable, e, NEW_BOARD + SOME, 0, 0);
}
/** The nights somebody has promised to answer. The first ones to be covered stay covered. */
const nightsFor = (s: State, n: number): number => [0, 1, 2, 3, 4, 5, 6].sort((a, b) => bits(s.seed, ROTA, a) - bits(s.seed, ROTA, b) || a - b).slice(0, n).reduce((m, k) => m | 1 << k, 0);
/** The boats as they last ran. */
const lastBoats = (s: State): number => { const B = s.boats; for (let b = B.n; b > 0; b--) if (wayOver(B.get(b, 1)) === BOATS) return B.get(b, 1); return ALL_RUNNING; };
/** What Bellwether has for getting over the Cut, from tomorrow morning. A scene decides it, or a hearing brings the boats back. */
export function crossing(s: State, way: number, nights: number, by: number, why: number[] = [], sailings = lastBoats(s)): number {
  const was = s.mask, old = wayOver(was), H = s.houses, row = s.boats.add(), mask = way === BOATS ? sailings : boardOf(way, nightsFor(s, nights));
  const say = way === BOATS ? 'the ferry runs again' : way === BRIDGE ? 'a footbridge at the spit' : way === NOTHING ? 'no boats now. One bus a day goes around by the rail bridge' : `a small boat for whoever knocks${nights === 7 ? ', any hour' : nights ? `, and after dark ${nights === 1 ? 'one night' : `${nights} nights`} a week` : ', until dark'}`;
  const e = s.tell(KIND.timetable, by ? [by] : [], { spot: AT.landing, n: way === CALL ? nights : 0, say, why: [s.boatWhy, ...why] }); s.boats.set(row, 0, s.now); s.boats.set(row, 1, mask); s.boats.set(row, 2, e); s.mask = mask; s.boatWhy = e; s.cutAt = s.now; s.petition = 0;
  if (old !== way) crossings(s, e); if (old === BOATS && way !== BOATS) paidOff(s, e); hours(s); for (let h = 1; h <= H.n; h++) if (H.home[h] && H.size[h]) replan(s, h, s.now);
  if (way === BOATS && old !== BOATS) signOn(s, e, was); if (by) news(s, e, by, way === BOATS ? 'the ferry is back' : 'the ferry has stopped', 10, [by]); strand(s, was, e);
  schooling(s);
  return e;
}
/** With no boat there is no way to school and back, so families on the yard side keep their children in and look for somewhere in town. */
export function schooling(s: State): void {
  if (wayOver(s.mask) !== NOTHING) return; const H = s.houses, on = (dayOf(s.now) + 7) * DAY;
  for (let h = 1; h <= H.n; h++) if (H.home[h] && H.size[h] && YARD_SIDE[homeSpot(s, h)] && s.members(h).some(p => s.age(p) > 3 && s.age(p) < 16)) { const p = H.head[h]; s.diary.add(s.saturday(on, s.lot(p)), HEART, WAKE.home, p, NEAR_WORK, s.people.rHeart[p]); }
}
/** No ferry, no crew. */
function paidOff(s: State, e: number): void {
  const J = s.posts, P = s.people; for (let j = 1; j <= J.n; j++) { if (J.firm[j] !== FIRM.crossing || J.shut[j]) continue; const p = J.who[j]; J.shut[j] = 1; if (p && P.post[p] === j) leaveJob(s, p, 'letgo', [e], '', false); else if (p) { P.coming[p] = 0; J.who[j] = 0; if (!P.post[p]) s.look(p, true); } J.rev[j]++; J.why[j] = e; }
}
/** The ferry wants a crew again. The old one is asked first. */
function signOn(s: State, e: number, was: number): void {
  const J = s.posts, P = s.people, E = s.events; let gone = 0; for (let b = s.boats.n; b > 0 && !gone; b--) if (wayOver(s.boats.get(b, 1)) !== BOATS && (b === 1 || wayOver(s.boats.get(b - 1, 1)) === BOATS)) gone = s.boats.get(b, 2);
  const crew: { p: number; role: number }[] = []; for (let i = gone + 1; gone && i <= E.n && E.get(i, 0) === E.get(gone, 0); i++) if (s.kindOf(i) === KIND.letgo) crew.push({ p: s.cast.get(E.get(i, 4), 0), role: E.get(i, 3) });
  for (let j = 1; j <= J.n; j++) { if (J.firm[j] !== FIRM.crossing || !J.shut[j] || J.why[j] !== gone) continue; J.shut[j] = 0; const k = crew.findIndex(c => c.role === J.name[j] && s.here(c.p) && !P.coming[c.p] && s.age(c.p) < 68 && P.limit[c.p] < 2 && trip(homeSpot(s, P.house[c.p]), J.spot[j], J.start[j], J.end[j], s.houses.car[P.house[c.p]] > 0, s.mask).ok); if (k >= 0) take(s, j, crew.splice(k, 1)[0].p, [e]); else openUp(s, j, e); }
}
/** With one bus a day, the yard side starts work after it comes and stops before it goes. Put back when there is something better. */
function hours(s: State): void { const J = s.posts, one = wayOver(s.mask) === NOTHING; for (let j = 1; j <= J.n; j++) { if (J.moved[j] || J.cut[j]) { J.start[j] -= J.moved[j]; J.end[j] -= J.moved[j] - J.cut[j]; J.moved[j] = J.cut[j] = 0; } if (one) fit(s, j); } }
/** People a day the small boat and the bus round can really take to work and bring home. */
const ROOM = [Infinity, Infinity, 50, BUS_SEATS];
/** Who cannot get to work and back any more, or only by standing about half the day, and what each of them does about it. */
function strand(s: State, was: number, e: number): void {
  const P = s.people, J = s.posts, H = s.houses, way = wayOver(s.mask), worse: number[] = [], crowd: number[] = [], cannot = new Set<number>();
  for (let p = 1; p <= P.n; p++) {
    const j = P.post[p], h = P.house[p]; if (P.fate[p] !== HERE || !j) continue; const spot = homeSpot(s, h); if (YARD_SIDE[spot] === YARD_SIDE[J.spot[j]]) continue;
    const a = trip(spot, J.spot[j], J.start[j], J.end[j], false, was), b = trip(spot, J.spot[j], J.start[j], J.end[j], false, s.mask), c = trip(spot, J.spot[j], J.start[j], J.end[j], H.car[h] > 0, s.mask);
    if (!c.ok) cannot.add(p); else if (c.mode === BY_BOAT) crowd.push(p); if (!c.ok || a.ok && (!b.ok || b.idle > a.idle + 40)) worse.push(p);
  }
  // Six seats, or thirty. Whoever has been there longest is there first.
  crowd.sort((x, y) => J.since[P.post[x]] - J.since[P.post[y]] || bits(s.seed, SENIOR, s.lot(x)) - bits(s.seed, SENIOR, s.lot(y))); for (const p of crowd.slice(Math.min(crowd.length, ROOM[way]))) { cannot.add(p); if (!worse.includes(p)) worse.push(p); }
  s.petition += worse.length; const say = way === CALL ? 'six seats, and everybody wants one' : way === NOTHING ? 'no way there but one bus' : 'no boat home any more';
  for (const p of worse) { remember(s, p, e, -42, 0); P.why[p] = e; if (cannot.has(p)) copes(s, p, e, say); }
}
/** Somebody has a new front door. If there is no way from it to their work and back, that has to come out somewhere. */
export function tooFar(s: State, p: number, e: number): void {
  const P = s.people, J = s.posts, h = P.house[p], can = (j: number): boolean => trip(homeSpot(s, h), J.spot[j], J.start[j], J.end[j], s.houses.car[h] > 0, s.mask).ok;
  if (P.coming[p] && !can(P.coming[p])) declines(s, p); if (P.post[p] && !can(P.post[p])) copes(s, p, e, 'no way there from the new place');
}
/** A car, somewhere nearer, or something else to do. */
function copes(s: State, p: number, e: number, say: string): void {
  const P = s.people, H = s.houses, h = P.house[p], r = roll(100, s.seed, STUCK, s.lot(p), s.now);
  if (r < 24 && H.cash[h] > 320000 && !H.car[h]) { H.cash[h] -= 260000; s.account[OUTSIDE] += 260000; H.car[h] = 1; replan(s, h, s.now); } else if (r < 52) s.diary.add(s.saturday((dayOf(s.now) + 7) * DAY, s.lot(p)), HEART, WAKE.home, p, NEAR_WORK, P.rHeart[p]); else leaveJob(s, p, 'quit', [e], say);
}

