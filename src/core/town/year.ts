// The calendar: what comes round every week, month and year whatever anybody does.
import { DAY, dayOf, START, YEAR } from '../clock.ts';
import { roll, word } from '../dice.ts';
import { BODY, BOAT, FIRST, HERE, hm, JOB, MONEY, monthNo, monthStart, WAKE, weekday } from './codes.ts';
import { Day, holiday } from './day.ts';
import { COUNTED } from './state.ts';
import type { State } from './state.ts';
import { month } from './money.ts';
import { drift } from './life.ts';
import { levels, morning, payday, quarter, worksWeek } from './work.ts';
import { count, hearing, paper } from './cross.ts';
import { RUNS } from './travel.ts';
import { greens } from './play.ts';
import { street } from './shops.ts';
import { gale, upkeep } from './walls.ts';

const COUNT_DAY = word('count day');
const lastWorkday = (m: number): number => { let d = monthStart(m + 1) / DAY - 1; while (weekday(d) > 4) d--; return d; };
/** Somewhere in the middle of a month, on an ordinary weekday. */
const countDay = (s: State, m: number): number => { let d = monthStart(m) / DAY + 5 + roll(17, s.seed, COUNT_DAY, m); while (weekday(d) > 4 || holiday(d)) d++; return d; };
export const nextBirthday = (born: number, after: number): number => { let d = dayOf(born) + (Math.floor((after - born) / YEAR) + 1) * 365; if (d * DAY + hm(8) <= after) d += 365; while (d * DAY + hm(8) - YEAR > after) d -= 365; return d * DAY + hm(8); };
/** The first evening's diary. */
export function startDiary(s: State): void {
  const P = s.people, D = s.diary, m = monthNo(START); for (let p = 1; p <= P.n; p++) if (P.fate[p] === HERE) D.add(nextBirthday(P.born[p], START), BODY, WAKE.review, p, 0, P.rBody[p], p);
  D.add(monthStart(m + 1), FIRST, WAKE.month, m + 1); D.add((dayOf(START) + 1) * DAY + hm(6), JOB, WAKE.week, 0); D.add(lastWorkday(m) * DAY + hm(16), MONEY, WAKE.payday, m); D.add(countDay(s, m + 1) * DAY + hm(4), BOAT, WAKE.sample, m + 1);
  D.add(hearing(Math.floor(START / YEAR)), BOAT, WAKE.november, 0); D.add(morning(s, 365 - 286 + 232), JOB, WAKE.courses, 0);
  s.worked = dayOf(START) - 1;
  // The last count before the story starts: today's boats, worked out from the routines everybody has just been given.
  const today = new Day(s, dayOf(START)); for (let r = 0; r < RUNS; r++) { s.riders[r * 12] = today.riders[r]; s.left[r * 12] = today.left[r]; } s.tally[COUNTED] = 1;
}
export function newMonth(s: State, m: number): void {
  s.diary.add(monthStart(m + 1), FIRST, WAKE.month, m + 1); levels(s); month(s); if (m % 3 === 0) quarter(s, m); drift(s); if (m % 12 === 9) paper(s); upkeep(s, m); street(s, m); greens(s, m);
}
export function week(s: State): void { s.diary.add(s.now + 7 * DAY, JOB, WAKE.week, 0); gale(s); worksWeek(s); }
export function pay(s: State, m: number): void { s.diary.add(lastWorkday(m + 1) * DAY + hm(16), MONEY, WAKE.payday, m + 1); payday(s); }
export function sample(s: State, m: number): void { s.diary.add(countDay(s, m + 1) * DAY + hm(4), BOAT, WAKE.sample, m + 1); count(s); }
