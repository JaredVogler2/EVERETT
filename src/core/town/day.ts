// One day, minute by minute. Nothing here is remembered: any day that has been
// can be worked out again from the routines in force before dawn that morning,
// with a second roll call for the last launch if a pilot fell ill later,
// and any day to come can be guessed at from the ones in force now. Looking
// never changes a thing.
import { DAY, YEAR } from '../clock.ts';
import { bits, chance, roll, word } from '../dice.ts';
import { CAST, FERRY_CHANGE, LAUNCH_CHANGE, type Pid } from '../cast.ts';
import type { SpotId } from '../places.ts';
import { AT, DO, DOINGS, FIRM, HERE, hm, KIND, SPOT_IDS, weekday, WEEKDAYS_ONLY } from './codes.ts';
import { BOOKS } from './firms.ts';
import { ABSENT, CLINIC, G_EVENT, G_FROM, G_KIND, G_OTHER, G_SPOT, G_UNTIL, gapAt, HELD, hauntSays, ILL, MOURNING, NO_FIRM, OWN, R_BOSS, R_CARE, R_FRIEND, R_HOME, R_HOMEPREV, R_FROM, R_HOURS, R_JOB, R_PID, R_PLACE, R_PREV, R_WAITS, rowAt, SCHOOL_IN, SCHOOL_OUT, SEEKS, SHOPS, STUDIES } from './plan.ts';
import { LOT, LOTS, USE } from './lots.ts';
import { grounds, outing, treat } from './play.ts';
import type { Outing } from './play.ts';
import type { Log } from './store.ts';
import { useAt } from './walls.ts';
import { CAUTION, PATIENCE } from './state.ts';
import type { State } from './state.ts';
import { aimFor, ALL_RUNNING, BACK, BOAT, BOATS, BRIDGE, BUS, CALL, CALLED, CALLS, CALL_SEATS, CAR, COMES, DARK, DOWN, DRIVE_MINUTES, FERRY_MINUTES, FOOT, isBus, LAUNCH, LAUNCH_MINUTES, LAUNCH_OVER, lastRun, LIGHT, nextRun, nightsOf, NOTHING, onFoot, OVER, pier, ROAD, ROAD_MINUTES, ROUND, ROUND_BACK, RUNS, runs, SPAN, STATION_SIDE, STOP_FROM, STOP_TO, toPier, trail, UP, walk, wayOver, YARD_SIDE } from './travel.ts';
import type { Run } from './travel.ts';
import type { Whereabouts } from './types.ts';

/** When people get up who have slept in their coats. */
const UP_AT = hm(6, 20);
/** How many nights back to look for somebody who was stuck. */
const BACK_TO = 2;
const open = (s: State, lot: number, t: number): boolean => useAt(s, lot, t) === USE.used;
// A dated assignment never changes. Index it once per town. A former
// pilot still belongs in the list when someone asks about last year.
interface Routines {
  rows: number; quiet: Uint8Array; crew: number[];
  /** People who have ever had an assignment involving the other bank.
   * Keep former riders for historical timetables and overnight shifts. */
  riders: number[]; listed: Set<number>;
}
const indexed = new WeakMap<Log, Routines>();
function routines(s: State): Routines {
  const D = s.days;
  let index = indexed.get(D);
  if (!index) indexed.set(D, index = { rows: 0, quiet: new Uint8Array(0), crew: [], riders: [], listed: new Set() });
  if (index.rows === D.n) return index;
  if (index.quiet.length <= D.n) {
    const next = new Uint8Array(D.n * 5 / 4 + 1024 | 0);
    next.set(index.quiet);
    index.quiet = next;
  }
  const { quiet, crew, riders, listed } = index, was = crew.length, n = riders.length;
  while (index.rows < D.n) {
    const r = ++index.rows, home = D.get(r, R_HOME), spot = s.homes.spot[home];
    const job = D.get(r, R_JOB), mode = job >>> 21 & 7, place = D.get(r, R_PLACE);
    // Home on this side, nothing over the water, no need of a seat.
    quiet[r] = !home || !YARD_SIDE[spot] && mode !== BOAT && mode !== BUS && !(place >>> 23 && YARD_SIDE[place >>> 6 & 63]) ? 1 : 0;
    const p = D.get(r, R_PID);
    if (!quiet[r] && !listed.has(p)) { listed.add(p); riders.push(p); }
    if ((job >>> 16 & 31) === FIRM.crossing && !crew.includes(p)) crew.push(p);
  }
  // Offer seats and relief work in the same order as a whole-town roll call.
  if (riders.length > n) riders.sort((a, b) => a - b);
  if (crew.length > was) crew.sort((a, b) => a - b);
  return index;
}
/** A day, and the nights before it. */
export function dayOn(s: State, d: number, back = BACK_TO): Day { return new Day(s, d, undefined, back ? dayOn(s, d - 1, back - 1) : null); }
/** Everything decided by four in the morning counts for the day. */
const DAWN = 239;
/** The first day whose four o'clock count hasn't happened yet. */
export const nextCountDay = (t: number): number => Math.ceil((t - DAWN) / DAY) * DAY;
/** Christmas, the day after, and New Year's Day. */
export const holiday = (d: number): boolean => { const y = d % 365; return y === 358 || y === 359 || y === 0; };
export const term = (d: number): boolean => { const y = d % 365; return !(y >= 190 && y < 243 || y >= 355 || y < 3 || y >= 97 && y < 104) && weekday(d) < 5; };
/** Which boats were meant to run on a day. */
export function maskAt(s: State, t: number): number { const B = s.boats; let b = B.n; while (b > 0 && B.get(b, 0) > t) b--; return b ? B.get(b, 1) : ALL_RUNNING; }

// ---- who travelled, and who got a seat
export const T_WHO = 0, T_WAY = 1, T_FROM = 2, T_TO = 3, T_HOP1 = 4, T_HOP2 = 5, T_PLAN = 6, T_READY1 = 7, T_RUN1 = 8, T_READY2 = 9, T_RUN2 = 10, T_THERE = 11, T_MISSED = 12, T_WHY = 13, T_NEXT = 14, T_NEED = 15, WIDE = 16;
/** Why somebody was left on the pier. */
export const CAME_LATE = 1, NO_SEAT = 2, KEPT = 3, NO_BOAT = 4, NO_PILOT = 5;
const SEAT = word('seat'), MARGIN = word('margin'), SLIP = word('slip'), SLIP_BY = word('slip.by'), STAY = word('kept on'), STAY_BY = word('kept on.by'), SHOP_DAY = word('shop day'), SHOP_AT = word('shop at'), HAUNT_STAY = word('haunt.stay');
const WALK_OUT = 17;
type Trip = 'work' | 'school' | 'visit' | 'regular';

export class Day {
  /** Off-duty crew called in for one watch, worked out from that morning's records. */
  cover?: Map<number, Watch>;
  /** The published sailings remain in byId to explain a missed boat.
   * list contains only departures that actually ran. */
  dispatch = 0;
  noPilot = false;
  pilotWhy = 0;
  readonly d: number; readonly list: Run[]; readonly byId: (Run | undefined)[] = [];
  n = 0; rec = new Int32Array(WIDE * 256); first: Int32Array;
  riders = new Int32Array(RUNS); left = new Int32Array(RUNS);
  /** The board that morning, and which way over it was. */
  readonly mask: number; readonly way: number;
  /** Every time the small boat put off, and how many were in it. */
  readonly called: Run[] = []; readonly rowed: number[] = [];
  /** Journeys made to sit at somebody's table, and whose. */
  readonly toSee = new Map<number, number>();
  /** The places there were to play, worked out the first time anybody asks. */
  private swings: number[] | null = null;
  play(s: State): readonly number[] { return this.swings ??= grounds(s, this.d); }
  private pool: number[][] = [[], [], [], [], [], []];
  private stage: number[] = [];
  private slow: boolean[] = [];
  /** Never set out, or turned round: there is nobody to bring home. */
  private off: boolean[] = [];
  /** Missed the walk to work, so there is no trip in either direction. */
  private absent?: Set<number>;
  stayed(p: number): boolean { return this.absent?.has(p) ?? false; }

  /** The night before, for whoever was over there when the last boat had gone. The day starts where they slept. */
  readonly last: Day | null;
  // The timetable looks back two nights. Remember if anyone actually
  // brought a crossing, a missed shift or a night away into this day.
  private carried = false;

  // Only dispatch-day watches are assigned while reconstructing
  // earlier nights. Copy the header, preserving the original calendar.
  private night(last: Day | null): Day {
    return Object.assign(Object.create(Day.prototype), this, { last, swings: null, cover: this.dispatch ? this.cover : undefined });
  }
  /** Drop older nights only if they changed none of this day's trips. */
  firstNight(): Day | null { return this.carried ? null : this.night(null); }
  /** Both nights are already in hand. Keep the chain exactly two long. */
  previous(): Day | null {
    const first = this.last?.firstNight();
    return first ? this.night(first) : null;
  }
  /** Whether there are dinners at the union kitchen, and whether Bay Four has its lights on. */
  readonly dinners: boolean; readonly four: boolean;
  /** `mask` is for trying out a timetable nobody has voted for yet. */
  constructor(s: State, d: number, mask = maskAt(s, d * DAY + DAWN), last: Day | null = null) {
    this.last = last;
    const P = s.people, D = s.days, B = s.homes, known = d * DAY + DAWN, wd = weekday(d), was = (wd + 6) % 7, off = holiday(d), offWas = holiday(d - 1), school = term(d);
    this.dinners = open(s, LOT.kitchen, known); this.four = open(s, LOT.bayFour, known);
    this.d = d; this.mask = mask; this.way = wayOver(mask); this.list = s.held[0] === d ? this.stood(s, runs(mask, wd > 4)) : runs(mask, wd > 4); this.first = new Int32Array(P.n + 1); const apart = this.way !== BRIDGE;
    for (const r of this.list) this.byId[r.id] = r;
    const { quiet, riders } = routines(s), plain = this.way !== CALL;
    // On call, anyone can cross to see a friend, then need a ride back
    // the next day. Count everybody while such a night is in view.
    let all = !plain;
    for (let prior = last; prior && !all; prior = prior.last) all = prior.way === CALL;
    const count = all ? P.n : riders.length;
    for (let j = 0; j < count; j++) {
      const p = all ? j + 1 : riders[j];
      if (P.fate[p] !== HERE && P.gone[p] <= known) continue; const r = rowAt(s, p, known); if (!r) continue;
      const S = D.sheet(r), o = D.start(r); if (plain && quiet[r] && S[o + R_FROM] <= known - DAY) {
        if (!last?.first[p]) continue;
        this.carried = true;
      }
      const home = S[o + R_HOME]; if (!home) continue;
      const spot = B.spot[home], old = S[o + R_FROM] <= known - DAY ? r : rowAt(s, p, known - DAY), bed = last ? last.slept(s, p, spot, r) : 0;
      if (bed) this.carried = true;
      // Last night's shift coming home. It is a journey of its own, whatever else they do that day.
      let night = false;
      const overnight = old && (D.get(old, R_HOURS) >>> 11 & 4095) >= DAY;
      if (overnight && last?.never(p)) this.carried = true;
      else if (overnight && nightBefore(s, p, d, old, null)) {
        const h = D.get(old, R_HOURS), mode = D.get(old, R_JOB) >>> 21 & 7; night = true;
        if (mode === BOAT || mode === BUS) this.home(s, p, D.get(old, R_PLACE) & 63, spot, (h >>> 11 & 4095) - DAY, D.get(old, R_JOB) >>> 16 & 31, h >>> 30 > 1, FROM_NIGHT);
      }
      const job = S[o + R_JOB], hours = S[o + R_HOURS], place = S[o + R_PLACE], mode = job >>> 21 & 7, start = hours & 2047, end = hours >>> 11 & 4095, days = hours >>> 23 & 127, weak = hours >>> 30 > 1, on = days >> wd & 1 && !(off && days === WEEKDAYS_ONLY) && !(night && end < DAY);
      if (on) {
        const rides = !(job >>> 26 & OWN) && (mode === BOAT || mode === BUS);
        if ((rides || bed && !this.near(bed, place & 63)) && !gapAt(s, p, d * DAY + start, known)) { const go = bed && this.near(bed, place & 63) || this.out(s, p, bed || spot, place & 63, start, job >>> 24 & 3, D.get(r, R_CARE) > 0, weak, 'work'); if (end < DAY && go && rides) this.home(s, p, place & 63, spot, end, job >>> 16 & 31, weak); }
      } else if (bed) this.home(s, p, bed, spot, UP_AT, NO_FIRM, weak);
      // Nobody who has just come off a night goes over for the shopping. They are asleep.
      else if (!night) {
        const a = (d * DAY - P.born[p]) / YEAR, ht = place >>> 6 & 63;
        if (school && a >= 4 && (a < 16 || job >>> 26 & STUDIES) && apart && YARD_SIDE[spot]) {
          // The school checks attendance at nine. A child who is still in bed
          // then needs neither a seat going over nor one coming home.
          const check = s.schoolFrom && d * DAY >= s.schoolFrom;
          if (check && gapAt(s, p, d * DAY + hm(9), known)) continue;
          if (this.out(s, p, spot, AT.school, SCHOOL_IN, 0, false, false, check ? 'school' : 'regular')) this.home(s, p, AT.school, spot, SCHOOL_OUT, NO_FIRM);
          continue; // Don't replace a missed school run with a visit.
        }
        // Nobody goes over for their lunch on a day when somebody small has to be fetched at ten past three.
        if (place >>> 23 >> wd & 1 && a >= 16 && apart && YARD_SIDE[ht] !== YARD_SIDE[spot] && (this.dinners || ht !== AT.kitchen) && !gapAt(s, p, d * DAY + hm(12), known) && !waiting(s, p, d)) { this.over(s, p, spot, ht, place >>> 12 & 2047, 45 + roll(150, s.seed, HAUNT_STAY, s.lot(p), d), weak); }
        else if (job >>> 26 & SHOPS && YARD_SIDE[spot] && apart && shops(s, home, d) && !gapAt(s, p, d * DAY + hm(12), known)) this.over(s, p, spot, AT.grocer, wd > 4 || roll(2, s.seed, SHOP_AT, s.door(home)) ? hm(8, 40) : hm(12, 40), 60, weak);
      }
      // Knocking for the boat to go and see somebody, now that anybody can.
      if (this.way === CALL && !this.first[p] && D.get(r, R_FRIEND) && !(on && (end > hm(19) || YARD_SIDE[place & 63] !== YARD_SIDE[spot]))) this.call(s, p, D.get(r, R_FRIEND), spot, on ? end + 25 + walk(place & 63, spot) : 0, known, weak);
    }
    const launch = this.byId[LAUNCH_OVER];
    if (s.dispatchFrom && d * DAY >= s.dispatchFrom && this.way === BOATS && launch) this.dispatch = launch.at;
    this.run(s);
    if (this.noPilot) this.list = this.list.filter(r => r.id !== LAUNCH_OVER && r.id !== LAUNCH);
  }
  /** The bus somebody is holding the door of. Whoever is off the boat by then is on it. */
  private kind: Run | null = null;
  /** The board, on the one day it was not kept to. A boat that leaves late comes back late. */
  private stood(s: State, l: readonly Run[]): Run[] {
    const B = s.held, late = (r: Run): number => r.id === B[1] - 1 || B[1] && r.id === B[1] + 7 ? B[2] : r.id === B[5] - 1 ? B[6] : 0, out = l.map(r => { const m = late(r); return m ? { ...r, at: r.at + m, arr: r.arr + m } : r; }).sort((a, b) => a.at - b.at || a.id - b.id);
    this.kind = B[6] ? out.find(r => r.id === B[5] - 1) ?? null : null; return out;
  }
  /** Somebody on the other bank, on an evening the boat is answered or a Sunday afternoon. */
  private call(s: State, p: number, friend: number, from: number, free: number, known: number, weak: boolean): void {
    const D = s.days, d = this.d, wd = weekday(d), theirs = rowAt(s, friend, known), h = theirs ? D.get(theirs, R_HOME) : 0, to = h ? s.homes.spot[h] : 0; if (!h || YARD_SIDE[to] === YARD_SIDE[from] || (d * DAY - s.people.born[p]) / YEAR < 16) return;
    const dusk = evening(s, p, d) === 2, at = dusk ? Math.max(hm(18, 50) + roll(50, s.seed, VISIT_AT, s.lot(p), d), free) : wd === 6 && !free && roll(100, s.seed, VISIT_DAY, s.lot(p), d) < 34 ? hm(12, 50) + roll(40, s.seed, VISIT_DAY, s.lot(p), d, 1) : 0, hours = D.get(theirs, R_HOURS);
    if (!at || at > hm(20, 45) || evening(s, friend, d) || hours >>> 23 >> wd & 1 && (hours >>> 11 & 4095) > at - 40 && (hours & 2047) < at + 120 || gapAt(s, p, d * DAY + at, known) || gapAt(s, friend, d * DAY + at, known)) return;
    this.over(s, p, from, to, at, 80 + roll(70, s.seed, VISIT_AT, s.lot(p), d, 1), weak); const i = this.find(p, 0); if (i >= 0) this.toSee.set(i, friend);
  }
  private add(p: number, way: number, from: number, to: number, need: number): number {
    if ((this.n + 1) * WIDE > this.rec.length) { const r = new Int32Array(this.rec.length * 2); r.set(this.rec); this.rec = r; }
    const i = this.n++, o = i * WIDE, R = this.rec; R[o + T_WHO] = p; R[o + T_WAY] = way; R[o + T_FROM] = from; R[o + T_TO] = to; R[o + T_NEED] = need; R[o + T_THERE] = -1; R[o + T_PLAN] = -1;
    R[o + T_NEXT] = this.first[p]; this.first[p] = i + 1; this.stage[i] = 0; this.slow[i] = this.off[i] = false; return i;
  }
  /** Minutes on foot, by whatever there is to walk on that day. */
  foot(a: number, b: number): number { return onFoot(a, b, this.mask); }
  /** Whether you can walk from one to the other. */
  near(a: number, b: number): boolean { return YARD_SIDE[a] === YARD_SIDE[b] || this.way === BRIDGE; }
  /** What crosses from this bank. */
  hop(from: number): number { return this.way === NOTHING ? (YARD_SIDE[from] ? ROUND_BACK : ROUND) : YARD_SIDE[from] ? BACK : OVER; }
  /** The next thing that crosses from this bank, for somebody with no plan. */
  next(from: number, t: number): Run | null { if (this.way !== CALL) return nextRun(this.list, this.hop(from), t); const at = this.answers(t + COMES); return at < 0 ? null : { id: CALLS, hop: this.hop(from), at, arr: at + FERRY_MINUTES, seats: CALL_SEATS }; }
  /** The first minute from this one that anybody would come for you in the small boat, or -1 if that is tomorrow. */
  answers(t: number): number { const w = weekday(this.d), n = nightsOf(this.mask); return t < LIGHT ? (n >> (w + 6) % 7 & 1 ? t : LIGHT) : t < DARK || n >> w & 1 ? t : -1; }
  /** Being free by nine does not help if the walk to the first stop
   * began at eight. Only absences known at dawn affect the queue. */
  private away(s: State, p: number, from: number, hop: number, ready: number, trip: Trip): boolean {
    if (!s.people.gap[p] || trip === 'regular') return false;
    const start = this.d * DAY;
    if (trip !== 'school' && (!s.boardFrom || start < s.boardFrom)) return false;
    if (!gapAt(s, p, start + ready - this.foot(from, STOP_FROM[hop]), start + DAWN)) return false;
    if (trip === 'work') (this.absent ??= new Set()).add(p);
    return true;
  }
  /** Set off for somewhere to be there by a certain minute. */
  private out(s: State, p: number, from: number, to: number, need: number, early: number, child: boolean, weak = false, trip: Trip = 'regular'): boolean {
    const L = this.list, across = !this.near(from, to), key = this.d;
    if (across && this.way === CALL) return this.knock(s, p, from, to, need, early, weak, trip);
    let hop = -1, hop2 = -1, aim: Run | null, first: Run | null = null;
    if (across) {
      hop = this.hop(from); const by = need - walk(STOP_TO[hop], to);
      aim = aimFor(L, hop, by, early);
      if (aim && STATION_SIDE[from]) { first = lastRun(L, DOWN, aim.at - 2); if (first && aim.at - first.arr <= 45) { hop2 = hop; hop = DOWN; } else first = null; }
      else if (STATION_SIDE[to]) hop2 = UP;
    } else { hop = STATION_SIDE[to] ? UP : DOWN; const rest = YARD_SIDE[from] === YARD_SIDE[to] ? 0 : this.foot(STOP_TO[hop], to); aim = lastRun(L, hop, need - (rest || 1)); if (!aim || need - rest - aim.arr > 40) return true; }
    if (!aim) { const i = this.add(p, 0, from, to, need); this.rec[i * WIDE + T_WHY] = NO_BOAT; return false; }
    const board = first ?? aim, careful = temper(s, p, CAUTION), slip = 10 + (9 - temper(s, p, PATIENCE)) * 2 + (child ? 9 : 0) - careful;
    const late = chance(slip, 1000, s.seed, SLIP, s.lot(p), key), ready = late ? board.at + 1 + roll(9, s.seed, SLIP_BY, s.lot(p), key) : board.at - 3 - (careful >> 1) - roll(5, s.seed, MARGIN, s.lot(p), key);
    if (this.away(s, p, from, hop, ready, trip)) return false;
    const i = this.add(p, 0, from, to, need), o = i * WIDE, r = this.rec;
    r[o + T_HOP1] = hop + 1; r[o + T_HOP2] = hop2 + 1; r[o + T_PLAN] = aim.id; this.slow[i] = weak;
    this.enter(i, ready); return true;
  }
  /** Down to the pier to knock for the small boat. There are six seats, so everybody who goes daily has a time of their own to be there. */
  private knock(s: State, p: number, from: number, to: number, need: number, early: number, weak: boolean, trip: Trip): boolean {
    const hop = this.hop(from), by = need - walk(STOP_TO[hop], to) - FERRY_MINUTES - COMES, key = this.d;
    const late = chance(10 + (9 - temper(s, p, PATIENCE)) * 2, 1000, s.seed, SLIP, s.lot(p), key); let ready = late ? by + 1 + roll(9, s.seed, SLIP_BY, s.lot(p), key) : by - 2 - roll(5, s.seed, MARGIN, s.lot(p), key) - (trip !== 'visit' ? roll(100, s.seed, SEAT, s.lot(p)) + early * 20 : 0);
    if (this.answers(ready) !== ready) { if (by < LIGHT || ready >= DARK) { const i = this.add(p, 0, from, to, need); this.rec[i * WIDE + T_WHY] = NO_BOAT; return false; } ready = LIGHT; }
    const station = STATION_SIDE[from], bus = station ? lastRun(this.list, DOWN, ready - 1) : null;
    const first = !station ? ready : bus && ready - bus.arr <= 45 ? bus.at - 2 - roll(4, s.seed, MARGIN, s.lot(p), key, 2) : ready - WALK_OUT;
    const feeder = station && s.boardFrom && this.d * DAY >= s.boardFrom;
    if (this.away(s, p, from, feeder ? DOWN : hop, feeder ? first : ready, trip)) return false;
    const i = this.add(p, 0, from, to, need), o = i * WIDE, r = this.rec; this.slow[i] = weak;
    if (station) { r[o + T_HOP1] = DOWN + 1; r[o + T_HOP2] = hop + 1; this.enter(i, first); return true; }
    r[o + T_HOP1] = hop + 1; r[o + T_HOP2] = STATION_SIDE[to] ? UP + 1 : 0; this.enter(i, ready); return true;
  }
  /** A few hours on the other bank, if there is a boat there and a boat home. Nobody sets out who cannot get back, or not before dark. */
  private over(s: State, p: number, from: number, to: number, need: number, stay: number, weak: boolean): void {
    if (this.way === CALL) { const end = need + stay; if (this.answers(end + 20) === end + 20 && this.out(s, p, from, to, need, 0, false, weak, 'visit')) this.home(s, p, to, from, end, NO_FIRM, weak); return; }
    const L = this.list, hop = YARD_SIDE[from] ? BACK : OVER, w = walk(to, STOP_FROM[OVER + BACK - hop]), go = lastRun(L, hop, need - walk(STOP_TO[hop], to)); if (!go) return;
    const boat = nextRun(L, OVER + BACK - hop, go.arr + stay + w + 6) ?? lastRun(L, OVER + BACK - hop, 2 * DAY); if (!boat || boat.at - w - 6 < go.arr + 30 || boat.at - go.arr > stay + 270) return;
    if (this.out(s, p, from, to, need, 0, false, weak, 'visit')) this.home(s, p, to, from, boat.at - w - 6, NO_FIRM, weak);
  }
  /** Finish somewhere and try to get home. */
  private home(s: State, p: number, from: number, to: number, end: number, firm: number, weak = false, way = 1): void {
    const L = this.list, across = !this.near(from, to); let hop: number, hop2 = -1;
    if (across) { hop = this.hop(from); if (STATION_SIDE[to]) hop2 = UP; else if (STATION_SIDE[from]) { hop2 = hop; hop = DOWN; } } else hop = STATION_SIDE[to] ? UP : DOWN;
    const i = this.add(p, way, from, to, end), o = i * WIDE, r = this.rec, w = this.foot(from, STOP_FROM[hop]);
    const water = hop2 >= 0 && !isBus(hop2) ? hop2 : hop; let kept = firm !== NO_FIRM && chance(firm === 0 ? 55 : 18, 1000, s.seed, STAY, s.lot(p), this.d) ? 10 + roll(35, s.seed, STAY_BY, s.lot(p), this.d) : 0;
    // Nobody is asked to stay past the last boat. Almost nobody.
    if (kept && across && !(this.way === CALL ? this.answers(end + kept + w + 3) > 0 : nextRun(L, water, end + kept + w + 3)) && !chance(6, 100, s.seed, STAY_BY, s.lot(p), this.d, 1)) kept = 0;
    const aim = nextRun(L, water, end + (hop2 === water ? WALK_OUT + w : w));
    r[o + T_HOP1] = hop + 1; r[o + T_HOP2] = hop2 + 1; r[o + T_PLAN] = aim ? aim.id : -1; r[o + T_WHY] = kept ? KEPT : 0; this.slow[i] = weak;
    this.enter(i, end + kept + w + roll(3, s.seed, MARGIN, s.lot(p), this.d, 1));
  }
  /** Standing at a stop at a certain minute. A bus is only worth waiting for if it beats walking. */
  private enter(i: number, ready: number): void {
    const o = i * WIDE, R = this.rec, k = this.stage[i], hop = R[o + (k ? T_HOP2 : T_HOP1)] - 1;
    R[o + (k ? T_READY2 : T_READY1)] = ready;
    if (isBus(hop)) { const b = nextRun(this.list, hop, ready); if (!b || !this.slow[i] && b.arr >= ready + WALK_OUT) { this.onward(i, -1, ready + WALK_OUT, hop); return; } }
    this.pool[hop].push(i);
  }
  private onward(i: number, run: number, arr: number, hop: number): void {
    const o = i * WIDE, R = this.rec, k = this.stage[i]; R[o + (k ? T_RUN2 : T_RUN1)] = run < 0 ? -1 : run + 1;
    if (k === 0 && R[o + T_HOP2]) { this.stage[i] = 1; const on = arr + walk(STOP_TO[hop], STOP_FROM[R[o + T_HOP2] - 1]), b = this.kind; this.enter(i, b && b.hop === R[o + T_HOP2] - 1 && arr <= b.at && on > b.at ? b.at : on); } else R[o + T_THERE] = arr + this.foot(STOP_TO[hop], R[o + T_TO]);
  }
  private at(i: number): number { return this.rec[i * WIDE + (this.stage[i] ? T_READY2 : T_READY1)]; }
  private run(s: State): void {
    if (this.way !== CALL) {
      for (const r of this.list) {
        // Keep the morning's plans and trip numbers. By ten the pilot
        // must have reached the landing. One crew takes both legs.
        if (this.dispatch && r.id === LAUNCH_OVER) relief(s, this);
        this.leave(s, r);
      }
      return;
    }
    // One small boat, wherever it was last, and the buses in between.
    let k = 0, side = OVER, free = 0;
    for (;;) {
      const bus = this.list[k]; let run: Run | null = null;
      for (const hop of [OVER, BACK]) {
        let first = 1e9; for (const i of this.pool[hop]) if (!this.off[i] && this.at(i) < first) first = this.at(i); if (first === 1e9) continue;
        const at = this.answers(Math.max(first + COMES, free + (side === hop ? 2 : COMES))); if (at >= 0 && (!run || at < run.at)) run = { id: CALLS + this.called.length, hop, at, arr: at + FERRY_MINUTES, seats: CALL_SEATS };
      }
      if (bus && (!run || bus.at <= run.at)) { this.leave(s, bus); k++; continue; } if (!run) return;
      this.called.push(run); this.byId[run.id] = run; this.leave(s, run); side = run.hop === OVER ? BACK : OVER; free = run.arr;
    }
  }
  /** Something puts off, with whoever is there. */
  private leave(s: State, r: Run): void {
    const R = this.rec, key = this.d, was = this.pool[r.hop]; if (!was.length) return;
    const here: number[] = [], rest: number[] = []; for (const i of was) if (!this.off[i]) (this.at(i) <= r.at ? here : rest).push(i);
    this.pool[r.hop] = rest;
    // Everybody on the pier is looked at once: earliest first, and lots drawn for the same minute.
    if (here.length > r.seats) here.sort((a, b) => this.at(a) - this.at(b) || bits(s.seed, SEAT, s.lot(R[a * WIDE]), key, r.id) - bits(s.seed, SEAT, s.lot(R[b * WIDE]), key, r.id) || a - b);
    const tied = this.noPilot && (r.id === LAUNCH_OVER || r.id === LAUNCH);
    const n = tied ? 0 : Math.min(here.length, r.seats); this.riders[row(r)] += n; if (r.id >= CALLS) this.rowed.push(n);
    for (let k = 0; k < here.length; k++) { const i = here[k]; if (k < n) this.onward(i, r.id, r.arr, r.hop); else { this.lost(i, r, tied ? NO_PILOT : NO_SEAT); this.again(i, r); } }
    for (let k = rest.length - 1; k >= 0; k--) { const i = rest[k], o = i * WIDE; if (R[o + T_PLAN] === r.id && !R[o + T_MISSED]) { this.lost(i, r, R[o + T_WHY] || CAME_LATE); if (this.hopeless(i, r)) { this.pool[r.hop].splice(k, 1); this.turn(i); } } }
  }
  private lost(i: number, r: Run, why: number): void { const o = i * WIDE; if (r.id < CALLS || !this.rec[o + T_MISSED]) this.left[row(r)]++; if (!this.rec[o + T_MISSED]) { this.rec[o + T_MISSED] = r.id + 1; this.rec[o + T_WHY] = why; } }
  /** No seat. Walk if it can be walked, wait if waiting is any use, otherwise turn round. */
  private again(i: number, r: Run): void { if (isBus(r.hop) && !this.slow[i]) this.onward(i, -1, r.at + WALK_OUT, r.hop); else if (!this.hopeless(i, r)) this.pool[r.hop].push(i); else this.turn(i); }
  private turn(i: number): void { const j = i + 1; if (j < this.n && this.rec[j * WIDE + T_WHO] === this.rec[i * WIDE + T_WHO] && this.rec[j * WIDE + T_WAY] === 1) this.off[j] = true; }
  private hopeless(i: number, r: Run): boolean { const o = i * WIDE; if (this.rec[o + T_WAY]) return false; const n = r.id >= CALLS ? { arr: r.arr + COMES + FERRY_MINUTES } : nextRun(this.list, r.hop, r.at + 1); return !n || n.arr > this.rec[o + T_NEED] + 150; }
  /** Whether they were over there when the last boat had gone. Somebody who turned round in the morning was not. */
  stuck(i: number): boolean { return i >= 0 && !this.off[i] && this.rec[i * WIDE + T_THERE] < 0; }
  /** Whether they set out, and never got there. */
  never(p: number): boolean { const i = this.find(p, 0); return this.stayed(p) || i >= 0 && this.rec[i * WIDE + T_THERE] < 0; }
  /** Where they slept, if it was on the wrong side. 0 if they were at home. `next` is their row for the morning after. */
  slept(s: State, p: number, home: number, next: number): number { let j = this.find(p, 1); if (j < 0) j = this.find(p, FROM_NIGHT); if (j < 0) return YARD_SIDE[home] && this.way !== BRIDGE ? this.landed(s, next) : 0; const r = this.stuck(j) ? rowAt(s, p, this.d * DAY + DAWN) : 0; if (!r || !(s.days.get(r, R_HOURS) >>> 23 & 127) && this.rec[j * WIDE + T_WHY] !== NO_PILOT) return 0; const at = this.rec[j * WIDE + T_FROM]; return YARD_SIDE[at] === YARD_SIDE[home] ? 0 : YARD_SIDE[at] ? AT.office : AT.shelter; }
  /** Off a train with everything they have, and nothing going over until the morning. */
  private landed(s: State, r: number): number {
    const D = s.days, at = this.d * DAY; let first = 0; for (; r && D.get(r, R_FROM) > at + DAWN; r = D.get(r, R_PREV)) if (D.get(r, R_HOME)) first = r; if (!first || r && D.get(r, R_HOME)) return 0;
    let b = this.next(AT.station, D.get(first, R_FROM) - at + walk(AT.station, STOP_FROM[this.hop(AT.station)])); while (b && b.id < CALLS && this.riders[b.id] >= b.seats) b = this.next(AT.station, b.at + 1); return b ? 0 : AT.shelter;
  }
  /** This person's journey that day, or -1. */
  find(p: number, way: number): number { for (let i = this.first[p]; i; i = this.rec[(i - 1) * WIDE + T_NEXT]) if (this.rec[(i - 1) * WIDE + T_WAY] === way) return i - 1; return -1; }
}
/** The way home from last night's shift, which is not the way home from today. */
const FROM_NIGHT = 2;
/** Whether they worked the night that ended this morning. `old` is what they did for a living then. */
function nightBefore(s: State, p: number, d: number, old: number, last: Day | null): boolean {
  const h = s.days.get(old, R_HOURS), days = h >>> 23 & 127; return (h >>> 11 & 4095) >= DAY && !last?.never(p) && (days >> (weekday(d) + 6) % 7 & 1) === 1 && !(holiday(d - 1) && days === WEEKDAYS_ONLY) && !gapAt(s, p, (d - 1) * DAY + (h & 2047), d * DAY + DAWN - DAY);
}
/** Where a run is counted. The small boat is counted for the day, each way. */
const row = (r: Run): number => r.id < CALLS ? r.id : CALLED + r.hop;
const temper = (s: State, p: number, i: number): number => s.people.temper[p] >> i * 4 & 15;
/** Two days a week, different ones for different kitchens. */
const shops = (s: State, home: number, d: number): boolean => { const a = roll(7, s.seed, SHOP_DAY, s.door(home)), w = weekday(d); return w === a || w === (a + 3) % 7; };

// ---- the shape of somebody's day. Later entries lie on top of earlier ones.
const MOST = 72;
const A = new Int32Array(MOST), Z = new Int32Array(MOST), SPOT = new Uint8Array(MOST), ACT = new Uint8Array(MOST), FOR = new Int32Array(MOST), SAY = new Int32Array(MOST), TO = new Uint8Array(MOST);
let n = 0;
const put = (a: number, z: number, spot: number, act: number, who = 0, say = 0, to = 255): void => { if (z > a && n < MOST) { A[n] = a; Z[n] = z; SPOT[n] = spot; ACT[n] = act; FOR[n] = who; SAY[n] = say; TO[n++] = to; } };
/** Small phrases, by number. Above 100 it is a boat or bus that was missed; above 1000, where they like to go. */
/** What somebody on a course says is the name of the course. */
const ON_COURSE = 22, STANDING_IN = 26;
const SAYS = ['', 'no boat that would get there in time', 'gave up and went home', 'asleep under the coats in the yard office', 'lunch at the union kitchen', 'ill in bed', 'at the clinic', 'kept late', 'staying with the family', 'the after-school club', 'with the minder', 'at the county office, asking about work', 'the week’s shopping', 'on the long way around by the bridge', 'looking in on them', 'the school holidays', 'last night’s shift', 'nobody has come yet', 'no boat back for a while', 'the launch, as a favor', 'the school gate', 'come to fetch somebody', '', 'asleep on the bench in the bus shelter', 'on the swings', 'by the swings, holding the coats'];
const WAKE = word('wake'), BED = word('bed'), LEAD = word('lead'), EVENING = word('evening'), VISIT_AT = word('visit at'), VISIT_DAY = word('visit day'), PLAY = word('play'), ASKS = word('asks'), TEND = word('tend'), LUNCH = word('lunch');
const bedAt = (s: State, p: number, a: number, d: number): number => a < 5 ? hm(19) + roll(30, s.seed, BED, s.lot(p)) : a < 12 ? hm(19, 45) + a * 4 + roll(20, s.seed, BED, s.lot(p)) : a < 18 ? hm(21, 45) + roll(50, s.seed, BED, s.lot(p)) : hm(21, 50) + roll(100, s.seed, BED, s.lot(p)) + roll(25, s.seed, BED, s.lot(p), d);
const wakeAt = (s: State, p: number, a: number, d: number): number => (a < 12 ? hm(6, 40) : a > 64 ? hm(5, 50) : hm(6, 50)) + roll(65, s.seed, WAKE, s.lot(p)) + roll(12, s.seed, WAKE, s.lot(p), d) + (weekday(d) > 4 ? 35 : 0);
/** 0 stays in, 1 goes to their usual place, 2 goes to see somebody. Asked of a guest and a host alike, so it never has to be asked twice. */
const evening = (s: State, p: number, d: number): number => { const r = roll(100, s.seed, EVENING, s.lot(p), d); return r < 64 ? 0 : r < 80 ? 1 : 2; };

/** On foot, and over the footbridge if it is on the other side. Returns when they are there. */
function steps(a: number, from: number, to: number, who: number, say = 0): number {
  if (YARD_SIDE[from] === YARD_SIDE[to]) { const z = a + walk(from, to); put(a, z, from, DO.commuting, who, say, to); return z; }
  const on = a + toPier(from), half = on + (SPAN >> 1), off = on + SPAN, z = off + toPier(to); put(a, on, from, DO.commuting, who, say, pier(from)); put(on, half, pier(from), DO.commuting, who, say); put(half, off, pier(to), DO.commuting, who, say); put(off, z, pier(to), DO.commuting, who, say, to); return z;
}
/** What they are sitting in. */
const aboard = (r: Run): number => r.hop > BACK ? AT.bus : r.id === LAUNCH || r.id === LAUNCH_OVER || r.id >= CALLS ? AT.launch : AT.ferry;
/** The way there or back on foot, by car or the long way round. */
function wayBy(mode: number, from: number, to: number, a: number, who: number): number {
  if (mode !== CAR && mode !== ROAD) return steps(a, from, to, who); const m = mode === CAR ? DRIVE_MINUTES : ROAD_MINUTES;
  if (mode === ROAD) { put(a, a + 5, from, DO.commuting, who, 13); put(a + 5, a + m - 3, AT.station, DO.commuting, who, 13); put(a + m - 3, a + m, YARD_SIDE[to] ? AT.gate : to, DO.commuting, who, 13); } else put(a, a + m, from, DO.commuting, who, 0, to);
  return a + m;
}
/** One traveller's journey laid out as walking, waiting and riding. Returns when it was over. */
function wayOf(day: Day, i: number, who: number, kid = 0, z = 0): number {
  const R = day.rec, o = i * WIDE, from = R[o + T_FROM], to = R[o + T_TO], missed = R[o + T_MISSED], say = missed ? 100 + missed : 0;
  let at = from, t = 0;
  for (let k = 0; k < 2; k++) {
    const hop = R[o + (k ? T_HOP2 : T_HOP1)] - 1; if (hop < 0) break;
    const stop = STOP_FROM[hop], ready = R[o + (k ? T_READY2 : T_READY1)], ran = R[o + (k ? T_RUN2 : T_RUN1)];
    steps(ready - day.foot(at, stop), at, stop, who); t = ready;
    if (ran === -1) {                                                      // on foot after all
      const there = STOP_TO[hop], lost = missed && day.byId[missed - 1]!.hop === hop ? day.byId[missed - 1]!.at : ready;
      if (lost > ready) put(ready, lost, stop, DO.waiting, who, 0);
      t = Math.max(ready, lost); put(t, t + WALK_OUT, stop, DO.commuting, who, lost > ready ? say : 0, there); t += WALK_OUT; at = there;
    } else if (ran > 0) {
      const r = day.byId[ran - 1]!, gone = missed && day.byId[missed - 1]!.hop === hop ? day.byId[missed - 1]!.at : 0;
      wait(day, ready, r.at, stop, who, gone, say); put(r.at, r.arr, aboard(r), DO.commuting, who, gone ? say : 0); t = r.arr; at = STOP_TO[hop];
    } else return -t;                                                      // still standing there
    if (kid) return round(t, at, to, z, kid, FOOT, who);
  }
  const end = R[o + T_THERE]; if (end >= 0) steps(t, at, to, who); return end;
}
function wait(day: Day, a: number, z: number, stop: number, who: number, gone: number, say: number): void {
  const inside = stop === AT.landing ? AT.shelter : stop === AT.yardPierHead && z < hm(19) && day.dinners ? AT.kitchen : stop === AT.yardPierHead ? AT.yardPierRoot : stop;
  if (z - a < 25) { put(a, z, stop, DO.waiting, who, gone && gone <= a ? say : 0); if (gone > a) put(gone, z, stop, DO.waiting, who, say); return; }
  put(a, a + 6, stop, DO.waiting, who, gone && gone <= a ? say : 0); put(a + 6, z - 4, inside, DO.waiting, who, gone ? say : 0); put(z - 4, z, stop, DO.waiting, who, gone ? say : 0);
}
/** The minute a traveller sets off for the stop. */
const leaves = (day: Day, i: number): number => { const o = i * WIDE; return day.rec[o + T_READY1] - day.foot(day.rec[o + T_FROM], STOP_FROM[day.rec[o + T_HOP1] - 1]); };
/** Nothing else on: only the day at home underneath. */
const idle = (a: number, z: number): boolean => { for (let i = 3; i < n; i++) if (A[i] < z && Z[i] > a && ACT[i] !== DO.home && !(ACT[i] === DO.caring && !SAY[i])) return false; return true; };
/** Out somewhere and home again on foot, if there is room for it in the day. */
function trip(day: Day, from: number, to: number, a: number, z: number, act: number, who: number, say: number, waits: number): boolean {
  const w = day.foot(from, to); if (!day.near(from, to) || !idle(a - w, z + w)) return false;
  steps(a - w, from, to, who); put(a, z, to, act, who, say); steps(z, to, from, waits); return true;
}
// ---- somebody small to fetch
/** Round by the school or the hall for them, and home together. `z` is when the two of them leave there. */
function round(t: number, at: number, home: number, z: number, kid: number, mode: number, who: number): number {
  const by = z > SCHOOL_OUT + 17 ? AT.hall : AT.school, there = wayBy(mode, at, by, t, kid); put(there, z, by, DO.waiting, kid, by === AT.hall ? 21 : 20); return wayBy(mode === ROAD ? CAR : mode, by, home, z, who);
}
/** One of the small ones at school that day who wait for `p`, as things stood that morning. 0 if there is nobody. */
export function waiting(s: State, p: number, d: number): number {
  const D = s.days, known = d * DAY + DAWN, r0 = rowAt(s, p, known), home = r0 ? D.get(r0, R_HOME) : 0; if (!home || !D.get(r0, R_CARE) || !term(d) || YARD_SIDE[s.homes.spot[home]] && wayOver(maskAt(s, known)) !== BRIDGE) return 0; let kid = 0;
  for (let r = s.homes.row[home]; r && D.get(r, R_FROM) > known - 8 * YEAR; r = D.get(r, R_HOMEPREV)) { if (D.get(r, R_CARE) !== p || D.get(r, R_FROM) > known) continue; const q = D.get(r, R_PID), a = Math.floor((d * DAY - s.people.born[q]) / YEAR); if (a > 2 && a < 10 && (!kid || q < kid) && rowAt(s, q, known) === r && !gapAt(s, q, d * DAY + hm(9), known)) kid = q; }
  return kid;
}
/** When somebody could be at the school or the hall on the way home from work. 0 if they are not at work, -1 if they never got away. */
function passes(s: State, day: Day, p: number): { at: number; lost: number; mode: number } {
  const D = s.days, R = day.rec, d = day.d, known = d * DAY + DAWN, r = rowAt(s, p, known), hours = r ? D.get(r, R_HOURS) : 0, start = hours & 2047, end = hours >>> 11 & 4095, days = hours >>> 23 & 127, not = { at: 0, lost: 0, mode: FOOT };
  if (!(days >> weekday(d) & 1) || start >= hm(17) || holiday(d) && days === WEEKDAYS_ONLY || gapAt(s, p, d * DAY + start, known)) return not; if (day.never(p)) return not;
  const i = end >= DAY ? -1 : day.find(p, 1), work = D.get(r, R_PLACE) & 63, mode = D.get(r, R_JOB) >>> 21 & 7, car = mode === CAR || mode === ROAD; let from = work, t = end, lost = 0;
  if (i >= 0) { const o = i * WIDE, m = R[o + T_MISSED], hop = R[o + T_HOP1] - 1, ran = R[o + T_RUN1], ready = R[o + T_READY1]; lost = m ? day.byId[m - 1]!.at : 0; if (!ran || !R[o + T_HOP2] && R[o + T_THERE] < 0) return { at: -1, lost: lost || ready, mode: FOOT }; from = STOP_TO[hop]; t = ran < 0 ? Math.max(ready, lost) + WALK_OUT : day.byId[ran - 1]!.arr; if (lost < end) lost = 0; }
  const by = (to: number): number => t + (i < 0 && car ? mode === CAR ? DRIVE_MINUTES : ROAD_MINUTES : day.foot(from, to)), gate = by(AT.school); return { at: gate <= SCHOOL_OUT + 15 ? gate : Math.max(SCHOOL_OUT + 16, by(AT.hall)), lost, mode: i < 0 && car ? CAR : FOOT };
}
/**
 * Who comes for the small ones of a house today, and when they all leave for home. The one who always does, unless they are stuck
 * somewhere and somebody else is home first. `who` is 0 when nobody comes, and then whoever runs the club takes them.
 */
export interface Fetch { who: number; leave: number; /** When it went without the one who should have come. */ lost: number; mode: number; /** Straight from work. */ straight: boolean }
export function fetched(s: State, day: Day, care: number): Fetch {
  const D = s.days, known = day.d * DAY + DAWN, r = rowAt(s, care, known), a = passes(s, day, care), home = D.get(r, R_HOME), spot = s.homes.spot[home], w = day.foot(spot, AT.school);
  // In bed, or away. Everybody knew that this morning, so the small ones walk home with next door's.
  if (gapAt(s, care, day.d * DAY + SCHOOL_OUT, known)) return { who: 0, leave: SCHOOL_OUT + 4, lost: 0, mode: FOOT, straight: false };
  // They would have been there in time. Nobody has planned for anything else, so somebody is left sitting in the hall.
  if (a.lost && a.lost <= hm(18, 25)) {
    const q = D.get(r, R_WAITS), o = q ? rowAt(s, q, known) : 0; const oh = o ? D.get(o, R_HOURS) : 0; if (o && D.get(o, R_HOME) === home && day.d * DAY - s.people.born[q] > 18 * YEAR && oh >>> 30 < 3 && !(oh >>> 23 >> weekday(day.d) & 1 && (oh & 2047) >= hm(17)) && !gapAt(s, q, day.d * DAY + hm(18), known)) { const b = passes(s, day, q), at = b.at < 0 || b.lost ? 0 : Math.max(b.at ? b.at + (b.mode === CAR ? DRIVE_MINUTES : day.foot(AT.hall, spot)) : 0, a.lost + 20) + day.foot(spot, AT.hall); if (at && at < hm(20, 28) && (a.at < 0 || at < a.at)) return { who: q, leave: at + 2, lost: a.lost, mode: FOOT, straight: false }; }
    if (a.at < 0 || a.at > hm(20, 30)) return { who: 0, leave: hm(20, 30), lost: a.lost, mode: FOOT, straight: false };
  }
  // Whoever works into the evening does not leave them at the hall for it. When the club is over somebody walks them home, and the minder sits with them.
  else if (a.at < 0 || a.at > hm(18, 45)) return { who: 0, leave: hm(18, 30), lost: 0, mode: FOOT, straight: false };
  return a.at + (a.mode === CAR ? DRIVE_MINUTES : w) + w + 12 < SCHOOL_OUT ? { who: care, leave: SCHOOL_OUT + 4, lost: 0, mode: FOOT, straight: false } : { who: care, leave: Math.max(SCHOOL_OUT + 4, a.at + 2), lost: a.lost, mode: a.mode, straight: true };
}
/** Up to the school with them and back again, or up there on its own and back with them. */
function gate(day: Day, from: number, a: number, z: number, there: number, back: number, by: Outing | null = null): void {
  const w = day.foot(from, AT.school); if (!idle(a - w, z + w)) return; steps(a - w, from, AT.school, there); put(a, z, AT.school, DO.waiting, there, 20); if (!by) { steps(z, AT.school, from, back); return; }
  // Home by way of the swings.
  const at = LOTS[by.lot].spot; put(steps(z, AT.school, at, back), by.z, at, DO.caring, back, 25); steps(by.z, at, from, back);
}

/** When somebody gets in from today's work, if they went. */
function backAt(s: State, day: Day, r: number, p: number, kid = 0): number {
  const D = s.days, hours = D.get(r, R_HOURS), end = hours >>> 11 & 4095, mode = D.get(r, R_JOB) >>> 21 & 7, i = end >= DAY ? -1 : day.find(p, 1); if (day.never(p)) return 0;
  if (kid) { const f = fetched(s, day, p); if (f.who === p && f.straight) return f.leave + (f.mode === CAR ? DRIVE_MINUTES : day.foot(f.leave > SCHOOL_OUT + 17 ? AT.hall : AT.school, s.homes.spot[D.get(r, R_HOME)])); }
  if (i >= 0) { const t = day.rec[i * WIDE + T_THERE]; return t < 0 ? 1430 : t; }
  return end + (mode === CAR ? DRIVE_MINUTES : mode === ROAD ? ROAD_MINUTES : day.foot(D.get(r, R_PLACE) & 63, s.homes.spot[D.get(r, R_HOME)]));
}

/** Lay out day `d` for somebody whose routine as of the minute asked about is `now`. Fills the arrays above. */
function lay(s: State, look: Looker, p: number, d: number, now: number, t: number): void {
  n = 0;
  const P = s.people, D = s.days, known = d * DAY + DAWN, start0 = d * DAY, home = D.get(now, R_HOME), spot = s.homes.spot[home], wd = weekday(d);
  const wholeDay = s.scheduleFrom && start0 >= s.scheduleFrom;
  // The register, the minder and the school boat all use the age at
  // midnight. Turning three at 8:25 cannot put you straight into school.
  const age = Math.floor(((wholeDay ? Math.max(start0, P.born[p]) : t) - P.born[p]) / YEAR);
  const bed = bedAt(s, p, age, d), wake = wakeAt(s, p, age, d);
  put(bedAt(s, p, age, d - 1) - DAY, wake, spot, DO.sleeping); put(wake, bed, spot, DO.home); put(bed, DAY + wakeAt(s, p, age, d + 1), spot, DO.sleeping);
  const row = rowAt(s, p, known), day = look.day(d);
  if (row && D.get(row, R_HOME)) {
    const cover = day.cover?.get(p);
    const from = s.homes.spot[D.get(row, R_HOME)], job = D.get(row, R_JOB), hours = D.get(row, R_HOURS), place = D.get(row, R_PLACE), mode = cover ? FOOT : job >>> 21 & 7, flags = job >>> 26 & 63;
    const start = cover?.start ?? (hours & 2047), end = cover?.end ?? (hours >>> 11 & 4095), days = hours >>> 23 & 127, work = cover?.spot ?? (place & 63), boss = D.get(row, R_BOSS), care = D.get(row, R_CARE), waits = D.get(row, R_WAITS), friend = D.get(row, R_FRIEND);
    const old = rowAt(s, p, known - DAY), night = old !== 0 && nightBefore(s, p, d, old, day.last);
    const has = days !== 0, on = !!cover || has && (days >> wd & 1) === 1 && !(holiday(d) && days === WEEKDAYS_ONLY) && !(night && end < DAY), gone = on && (day.stayed(p) || gapAt(s, p, start0 + start, known) !== 0), nights = has && end >= DAY, taught = has && (job >>> 16 & 31) === NO_FIRM && !(flags & OWN), ht = place >>> 6 & 63, htAt = place >>> 12 & 2047;
    const small = care && age >= 16 ? waiting(s, p, d) : 0, works = on && !gone, back = cover ? end + day.foot(work, from) : works ? backAt(s, day, row, p, small) : 0, free = !back;                       // no boat, no shift
    const bed = day.last ? day.last.slept(s, p, from, row) : 0;
    // A small one at home, whatever else there is to do.
    if (free && age >= 18 && care && P.born[care] + 4 * YEAR > start0) put(hm(8, 45), hm(17), spot, DO.caring, care);
    // Work.
    if (works) {
      const i = day.find(p, 0); let there: number;
      if (i >= 0) there = wayOf(day, i, boss || waits); else if (bed) there = start; else { const m = mode === CAR ? DRIVE_MINUTES : mode === ROAD ? ROAD_MINUTES : day.foot(from, work); there = wayBy(mode, from, work, start - m - 2 - roll(5, s.seed, LEAD, s.lot(p), d), boss); }
      if (i >= 0 && day.rec[i * WIDE + T_WHY] === NO_BOAT) put(wake, bed, from, DO.home, boss, 1);
      else if (there < 0) turned(day, i, from, boss, waits);
      else {
        const quit = nights ? -1 : day.find(p, 1), z = quit >= 0 && day.rec[quit * WIDE + T_WHY] === KEPT ? leaves(day, quit) : end;
        // The relief waits ashore. Arriving five minutes early must not put
        // somebody on a boat that is still halfway across the Cut.
        if ((cover || handover(s, day, work, start)) && there < start) { put(there, start, AT.landing, DO.waiting, boss); there = start; }
        if (taught) put(there, z, work, DO.school, waits, ON_COURSE); else put(there, z, work, DO.working, boss, cover ? STANDING_IN : 0); if (z > end) put(end, z, handover(s, day, work, end) ? AT.landing : work, DO.working, waits, 7);
        if (YARD_SIDE[work] && start < hm(12) && end > hm(14)) { const l = hm(12, 15) + roll(20, s.seed, LUNCH, s.lot(p)); if (work !== AT.kitchen && day.dinners) put(l, l + 30, AT.kitchen, DO.out, 0, 4); }
        if (end < DAY) homeward(s, day, p, from, work, mode, z, waits, small, taught ? DO.school : DO.working); else put(z, z + 30, work, DO.commuting, waits);
      }
    }
    // Last night's shift, and the sleep after it.
    let over = !old;
    if (old) {
      const oh = D.get(old, R_HOURS), oend = oh >>> 11 & 4095, od = oh >>> 23 & 127, ow = D.get(old, R_PLACE) & 63, om = D.get(old, R_JOB) >>> 21 & 7;
      if (night) {
        const z = oend - DAY; put((oh & 2047) - DAY, z, ow, DO.working, D.get(old, R_BOSS));
        const h = homeward(s, day, p, from, ow, om, z, waits, 0, DO.working, FROM_NIGHT); put(h, h + 25, spot, DO.home); put(h + 25, h + 25 + hm(7) + roll(50, s.seed, BED, s.lot(p), d), spot, DO.sleeping, 0, 16);
      } else over = od > 0 && oend < DAY;
    }
    // Stranded over there last night.
    if (bed && (over || day.last?.noPilot && !night)) {
      const i = on ? day.find(p, 0) : -1, j = day.find(p, 1);
      const up = i >= 0 ? leaves(day, i) : on || j < 0 ? UP_AT : leaves(day, j);
      const local = works && day.near(bed, work);
      if (wholeDay && local) {
        // A driver who slept in the shelter waits ashore like anyone
        // else. They relieve the morning crew only at the change of shift.
        const door = work === AT.bus ? AT.shelter : afloat(work) || work === AT.wheelhouse ? AT.landing : work;
        const leave = door === bed ? start : start - day.foot(bed, door);
        put(-200, Math.min(up, leave), bed, DO.sleeping, waits, YARD_SIDE[bed] ? 3 : 23);
        put(up, leave, bed, DO.waiting, boss);
        if (door !== bed) steps(leave, bed, door, boss);
      } else {
        put(-200, up, bed, DO.sleeping, waits, YARD_SIDE[bed] ? 3 : 23);
        if (local) put(UP_AT, start, work, DO.away, boss);
        else if (!on && j >= 0) wayOf(day, j, waits);
      }
    }
    // School, and whoever takes the small ones there and fetches them.
    if (small) { const f = fetched(s, day, p), w = day.foot(from, AT.school); if (free || start > SCHOOL_IN + w + 60) gate(day, from, SCHOOL_IN - 6, SCHOOL_IN - 2, small, waits); if (f.who === p && !f.straight) gate(day, from, SCHOOL_OUT - 2 - roll(7, s.seed, LEAD, s.lot(p), d), f.leave, small, small, treat(s, day, p, d)); }
    else if (waits && age >= 18) { const i = day.find(waits, 1); if (i >= 0 && day.rec[i * WIDE + T_MISSED]) { const kid = waiting(s, waits, d), f = kid ? fetched(s, day, waits) : null; if (f && f.who === p) trip(day, from, AT.hall, f.leave - 2, f.leave, DO.waiting, kid, 21, kid); } }
    // A Saturday morning, or a week when there is no school. They stand by the swings with the others who are standing by the swings.
    else if (care && age >= 16 && !term(d) && s.people.born[care] + 10 * YEAR > start0 && s.people.born[care] + 3 * YEAR <= start0) { const o = treat(s, day, p, d); if (o) trip(day, from, LOTS[o.lot].spot, o.a, o.z, DO.caring, care, 25, waits); }
    if (age >= 3 && age < 19 && !on && (age < 16 || flags & STUDIES)) child(s, day, p, d, age, from, care, boss, known);
    else if (age < 3 && term(d) && care) {
      const cr = rowAt(s, care, known), ch = D.get(cr, R_HOURS), big = waiting(s, care, d); if (cr && ch >>> 23 & 127 && (ch >>> 23 >> wd & 1)) put(hm(8, 10), Math.max(hm(15), Math.min(hm(18, 15), backAt(s, day, cr, care, big) - 4)), from, DO.caring, care, 10);
      // Not left alone while the others are taken to school.
      else if (big && !gapAt(s, care, start0 + hm(9), known)) { const y = rowAt(s, care, known - DAY); if (!y || (D.get(y, R_HOURS) >>> 11 & 4095) < DAY) gate(day, from, SCHOOL_IN - 6, SCHOOL_IN - 2, care, care); gate(day, from, SCHOOL_OUT - 2 - roll(7, s.seed, LEAD, s.lot(care), d), SCHOOL_OUT + 4, care, care, treat(s, day, care, d)); }
    }
    // A bit of the other bank, and then the wait for a boat back.
    if (age >= 16) {
      const i = day.find(p, 0), f = day.toSee.get(i) ?? 0;
      if (i >= 0 && (f || !on)) {
        const there = wayOf(day, i, f), j = day.find(p, 1);
        if (there > 0 && j >= 0) {
          const to = day.rec[i * WIDE + T_TO], z = leaves(day, j);
          if (f) put(there, z, to, DO.visiting, f);
          else {
            const done = to === AT.grocer ? Math.min(z, there + 35) : there;
            put(there, done, to, DO.shopping, 0, 12);
            const at = done > there ? AT.hall : to;
            const full = Math.min(z, done + 100 + roll(60, s.seed, HAUNT_STAY, s.lot(p), d));
            put(done, z - full > 40 ? full : z, at, DO.out, 0, 1000 + at);
            if (z - full > 40) put(full, z, at, DO.waiting, 0, 18);
          }
          const home = wayOf(day, j, waits);
          if (home < 0 && day.rec[j * WIDE + T_WHY] === NO_PILOT) spendNight(day, j, to, waits, -home);
        }
      }
    }
    // Somebody who cannot manage alone, in another house.
    if (care && age >= 16) { const cr = rowAt(s, care, known), ch = cr ? D.get(cr, R_HOME) : 0; if (ch && ch !== D.get(row, R_HOME) && day.near(from, s.homes.spot[ch])) { const k = roll(3, s.seed, TEND, s.lot(p)), cs = s.homes.spot[ch], at = free ? hm(10, 30) : nights ? hm(15, 30) : Math.max(hm(18, 30), back + 15 + day.foot(from, cs)); if (wd === k || wd === k + 3) trip(day, from, cs, at, at + 95, DO.caring, care, 14, waits); } }
    // Asking for work, the shopping, and their own time, wherever nothing else is on.
    if (flags & SEEKS && free && (wd === 1 || wd === 3)) { const at = hm(9, 30) + roll(90, s.seed, ASKS, s.lot(p), d); trip(day, from, AT.station, at, at + 40, DO.waiting, 0, 11, waits); }
    if (flags & SHOPS && shops(s, D.get(row, R_HOME), d) && day.near(from, AT.grocer)) {
      const w = day.foot(from, AT.grocer), at = w + (free ? hm(9, 40) + roll(110, s.seed, SHOP_AT, s.lot(p), d) : nights ? hm(16, 10) : back + 6), stay = 18 + roll(14, s.seed, SHOP_AT, s.lot(p), d, 1);
      if (at < hm(18, 50) && !trip(day, from, AT.grocer, at, at + stay, DO.shopping, 0, 12, waits) && free) trip(day, from, AT.grocer, hm(14, 50) + w, hm(14, 50) + w + stay, DO.shopping, 0, 12, waits);
    }
    if (age >= 3 && age < 13 && !on && !term(d)) { const o = outing(s, day, p, d, age, from, care, known); if (o) trip(day, from, LOTS[o.lot].spot, o.a, o.z, DO.out, o.by, 24, waits); }
    if (age >= 7 && age < 18 && !on && !term(d) && roll(100, s.seed, PLAY, s.lot(p), d) < 55) trip(day, from, HANGOUTS[roll(HANGOUTS.length, s.seed, PLAY, s.lot(p), d, 2)], hm(10), hm(12) + roll(120, s.seed, PLAY, s.lot(p), d, 1), DO.out, 0, 0, waits);
    if (age >= 18 && place >>> 23 >> wd & 1 && htAt < hm(18) && (day.dinners || ht !== AT.kitchen)) trip(day, from, ht, htAt, htAt + 45 + roll(80, s.seed, HAUNT_STAY, s.lot(p), d), DO.out, 0, 1000 + ht, waits);
    // An hour out of doors before supper, on their own bank: more of them when there is nothing to get up for in the morning. Home again before anybody can come to see them.
    if (age >= 10 && !(care && s.people.born[care] + 10 * YEAR > start0) && roll(100, s.seed, STROLL, s.lot(p), d) < [26, 26, 26, 26, 26, 62, 48][wd]) {
      const [first, span] = wd === 5 ? [hm(13, 40), 250] : wd === 6 ? [hm(16, 40), 80] : [hm(15, 45), 125], to = strollTo(s, p, d, from), w = day.foot(from, to), at = Math.max(first + roll(span, s.seed, STROLL, s.lot(p), d, 1), back ? back + 18 + w : 0), z = Math.min(at + 25 + roll(50, s.seed, STROLL, s.lot(p), d, 2), hm(18, 40) - w);
      if (z - at >= 15) trip(day, from, to, at, z, DO.out, 0, 1000 + to, waits);
    }
    // The evening: in, out, or at somebody's table.
    const out = age >= 16 && (free || !nights && end <= hm(19)) ? evening(s, p, d) : 0;
    if (out === 1) { const late = htAt >= hm(18) ? ht : STATION_SIDE[from] ? AT.station : 0, at = Math.max(htAt >= hm(18) ? htAt : hm(19), back ? back + 12 + day.foot(from, late) : 0); if (late && day.near(from, late) && at < hm(20, 45)) trip(day, from, late, at, at + 70 + roll(60, s.seed, HAUNT_STAY, s.lot(p), d, 1), DO.out, 0, 1000 + late, waits); }
    else if (out && friend) visit(s, day, p, friend, d, from, Math.max(hm(18, 50) + roll(50, s.seed, VISIT_AT, s.lot(p), d), back ? back + 25 : 0), hm(22), waits, known);
    if (wd === 6 && age >= 10 && friend && free && roll(100, s.seed, VISIT_DAY, s.lot(p), d) < 34) visit(s, day, p, friend, d, from, hm(12, 50) + roll(40, s.seed, VISIT_DAY, s.lot(p), d, 1), hm(16, 30), waits, known);
  }
  // The day they change address, or first have one here.
  for (let r = now; r && D.get(r, R_FROM) > start0; r = D.get(r, R_PREV)) {
    const q = D.get(r, R_PREV), h0 = q ? D.get(q, R_HOME) : 0; if (h0 === D.get(r, R_HOME)) continue; const m = D.get(r, R_FROM) - start0; let i = n - 1; while (i > 0 && !(A[i] <= m && Z[i] > m)) i--;
    const sp = h0 ? s.homes.spot[h0] : AT.station; if (sp !== spot && (ACT[i] === DO.home || ACT[i] === DO.sleeping || ACT[i] === DO.caring && !SAY[i])) goes(day, sp, spot, m, 0, D.get(r, R_WAITS)); break;
  }
  // Days that went some other way.
  const G = s.gaps, mode = row ? D.get(row, R_JOB) >>> 21 & 7 : 0, waits = row ? D.get(row, R_WAITS) : 0; let some = 0;
  for (let g = P.gap[p]; g && some < TODAY.length; g = G.get(g, 0)) { if (G.get(g, 7) <= start0 - DAY) break; const a = G.get(g, G_FROM); if (a <= t && G.get(g, G_UNTIL) > start0 && a < start0 + DAY) { TODAY[some++] = g; if (G.get(g, G_KIND) === ABSENT) break; } }
  while (some-- > 0) {
    const g = TODAY[some], a = G.get(g, G_FROM) - start0, z = G.get(g, G_UNTIL) - start0, k = G.get(g, G_KIND), other = G.get(g, G_OTHER), at = G.get(g, G_SPOT);
    // From wherever they were when it began, if there was any time to get anywhere.
    const go = (to: number): number => {
      let b = a;
      if (b <= 0) return b;
      while (b < z && afloat(there0(b))) {
        // An injured pilot can step off the moored launch. A passenger
        // already crossing has to reach the other landing first.
        if (day.noPilot && b >= LAUNCH_CHANGE && b <= day.dispatch && there0(b) === AT.launch && ACT[stretchAt(b)] === DO.working) break;
        b++;
      }
      const was = there0(b);
      if (!wholeDay) return was === to ? b : Math.min(z, goes(day, was, to, b, mode, other || waits));
      if (b < z) {
        // The map reports the nearest corner, which can still be several
        // minutes away on a long road. Reach it before changing direction.
        const i = stretchAt(b), from = SPOT[i], end = TO[i];
        if (end !== 255 && Z[i] - A[i] === walk(from, end)) {
          const corner = from === was ? A[i] : A[i] + walk(from, was);
          const turn = Math.min(z, b + Math.abs(corner - b));
          put(b, turn, was, DO.commuting, other || waits);
          b = turn;
        }
      }
      return was === to || b >= z ? b : Math.min(z, goes(day, was, to, b, mode, other || waits));
    };
    if (k === ILL) { const b = go(spot); put(b, z, spot, DO.home, other, 5); for (let q = Math.max(d - 1, Math.floor((a + start0) / DAY)); q <= d + 1; q++) { const o = (q - d) * DAY; put(Math.max(b, o + hm(20, 30)), Math.min(z, o + DAY + hm(9)), spot, DO.sleeping, other, 5); } }
    else if (k === CLINIC) put(s.kindOf(G.get(g, G_EVENT)) === KIND.ill ? go(at) : a, z, at, DO.away, other, 6);
    else if (k === MOURNING) put(go(spot), z, spot, DO.home, other, 8);
    else if (k === HELD) put(a, z, at, DO.waiting, other, 7);
    else if (k === ABSENT) put(a, z, at, DO.away, other);
    // Up again in the middle of something they never set out for, so they stay in until it would have been over.
    if (z < bed && (k === ILL || k === MOURNING)) { let m = z; while (m < bed && there0(m) !== spot) m++; put(z, m, spot, DO.home); }
    // And home again afterwards.
    if (z < DAY && (k === CLINIC || k === HELD || k === ABSENT) && at !== spot) {
      const b = goes(day, at, spot, z, mode, waits);
      if (wholeDay && k === CLINIC) {
        // Resume the day at home. Keep a later shift if its walk to
        // work is still ahead. A missed shift cannot resume at bedtime.
        let m = b;
        while (m < DAY) {
          const i = stretchAt(m);
          if (SPOT[i] === spot && (ACT[i] === DO.home || ACT[i] === DO.sleeping)) break;
          let until = Z[i];
          for (let j = i + 1; j < n; ++j) if (A[j] > m) until = Math.min(until, A[j]);
          m = Math.min(DAY, until);
        }
        put(b, Math.min(m, bed), spot, DO.home);
        put(Math.max(b, bed), m, spot, DO.sleeping);
      } else put(b, Math.max(b, bed), spot, DO.home);
    }
  }
  // Whoever builds wings builds them out on the floor while Bay Four is dark.
  if (!day.four) for (let i = 3; i < n; i++) if (ACT[i] === DO.working || ACT[i] === DO.commuting) { if (SPOT[i] === AT.bayFour) SPOT[i] = AT.floor; if (TO[i] === AT.bayFour) TO[i] = AT.floor; }
}
const TODAY = new Int32Array(12);
/** Whatever they were still in the middle of at midnight goes on after it: a walk home, a child at the hall, a wait on a pier for a boat that comes in the morning. */
const LATE: [number, number, number, number, number, number, number][] = [];
function layOut(s: State, look: Looker, p: number, d: number, now: number, t: number): void {
  LATE.length = 0; const D = s.days, eve = d * DAY - 1, r = t < d * DAY + hm(9) ? rowAt(s, p, eve) : 0, known = rowAt(s, p, eve - DAY + 1 + DAWN); let stuck = -1;
  // A shift that goes on past midnight is walked home from by the day it ends on.
  if (r && D.get(r, R_HOME) && !(known && (D.get(known, R_HOURS) >>> 11 & 4095) >= DAY)) { lay(s, look, p, d - 1, r, eve); for (let i = 3; i < n; i++) if (Z[i] >= DAY && ACT[i] !== DO.sleeping && ACT[i] !== DO.home) LATE.push([A[i] - DAY, Z[i] - DAY, SPOT[i], ACT[i], FOR[i], SAY[i], TO[i]]); let q = n - 1; while (q > 0 && !(A[q] < DAY && Z[q] >= DAY)) q--; if (ACT[q] === DO.waiting && SAY[q] === 1 && !look.day(d).near(SPOT[q], s.homes.spot[D.get(now, R_HOME)])) stuck = SPOT[q]; }
  lay(s, look, p, d, now, t); if (!LATE.length) return; const home = s.homes.spot[D.get(now, R_HOME)];
  if (stuck >= 0 && !(look.day(d).last?.slept(s, p, home, rowAt(s, p, d * DAY + DAWN)))) { const bed = YARD_SIDE[stuck] ? AT.office : AT.shelter; put(-200, UP_AT, bed, DO.sleeping, 0, YARD_SIDE[stuck] ? 3 : 23); goes(look.day(d), bed, home, UP_AT, FOOT, 0); return; }
  for (const x of LATE) if (x[1] > 0) put(...x);
}
/** Where the day so far has them at a minute. */
function stretchAt(m: number): number {
  let i = n - 1;
  while (i > 0 && !(A[i] <= m && Z[i] > m)) i--;
  return i;
}
function there0(m: number): number {
  const i = stretchAt(m);
  if (TO[i] === 255) return SPOT[i];
  const way = trail(SPOT[i], TO[i]);
  return way[Math.min(way.length - 1, Math.floor((m - A[i]) * way.length / Math.max(1, Z[i] - A[i])))];
}
/** Halfway over is no place to turn round. */
const afloat = (spot: number): boolean => spot === AT.ferry || spot === AT.launch || spot === AT.bus;
/** From one place to another, setting off now, by whatever still runs. Returns when they are there. */
function goes(day: Day, from: number, to: number, a: number, mode: number, who: number): number {
  if (day.near(from, to) || mode === CAR || mode === ROAD) return wayBy(mode, from, to, a, who);
  const stop = STOP_FROM[day.hop(from)], on = steps(a, from, stop, who); let r = day.next(from, on); while (r && r.id < CALLS && day.riders[r.id] >= r.seats) r = day.next(from, r.at + 1);
  if (!r) { put(on, DAY, YARD_SIDE[from] ? AT.office : AT.shelter, DO.waiting, who, 1); return DAY; }
  wait(day, on, r.at, stop, who, 0, 0); put(r.at, r.arr, aboard(r), DO.commuting, who); return steps(r.arr, STOP_TO[r.hop], to, who);
}
/** Too late to be any use, so home again. */
function turned(day: Day, i: number, from: number, boss: number, waits: number): void {
  const R = day.rec, o = i * WIDE, second = R[o + T_RUN1] !== 0 && R[o + T_HOP2] > 0, stop = STOP_FROM[R[o + (second ? T_HOP2 : T_HOP1)] - 1], ready = R[o + (second ? T_READY2 : T_READY1)], gone = R[o + T_MISSED] ? day.byId[R[o + T_MISSED] - 1]!.at : ready, turn = Math.max(ready, gone) + 10;
  put(ready, turn, stop, DO.waiting, boss, 1); steps(turn, stop, from, waits, 2);
}
/** Where people stand about before supper. Half of them go where they always go, and nobody walks to the far end of town for it. */
const ABOUT = [AT.landing, AT.lanterns, AT.square, AT.frontSouth, AT.fishTables, AT.lampTower, AT.riseTop, AT.club, AT.hall], STROLL = word('stroll');
function strollTo(s: State, p: number, d: number, from: number): number {
  if (YARD_SIDE[from]) return AT.gate; if (STATION_SIDE[from]) return AT.station; if (from === AT.marshRow && s.lot(p) % 3 === 0) return AT.marshRow;
  const usual = ABOUT[s.lot(p) % ABOUT.length], other = ABOUT[roll(ABOUT.length, s.seed, STROLL, s.lot(p), d, 3)]; const to = roll(2, s.seed, STROLL, s.lot(p), d, 4) ? usual : other; return walk(from, to) <= 12 ? to : walk(from, other) <= 12 ? other : AT.frontSouth;
}
const HANGOUTS = [AT.square, AT.landing, AT.fishTables, AT.repair, AT.club, AT.riseTop, AT.lampTower, AT.frontSouth, AT.hall];
const handover = (s: State, day: Day, spot: number, at: number): boolean => !!s.relief && day.d * DAY >= s.relief && (spot === AT.launch ? at === LAUNCH_CHANGE : (spot === AT.wheelhouse || spot === AT.ferry) && at === FERRY_CHANGE);
function homeward(s: State, day: Day, p: number, from: number, work: number, mode: number, z: number, waits: number, small = 0, till: number = DO.working, way = 1): number {
  const j = day.find(p, way), f = small ? fetched(s, day, p) : null, kid = f && f.who === p && f.straight ? small : 0, by = kid ? f!.leave : 0;
  if (j < 0) { const m = mode === BOAT || mode === BUS ? FOOT : mode; return kid ? round(z, work, from, by, kid, m, waits) : wayBy(m, work, from, z, waits); }
  const off = leaves(day, j); if (off > z) {
    if (handover(s, day, work, z)) put(z, off, AT.landing, DO.waiting, waits);
    else put(z, off, work, till, waits);
  }
  const t = wayOf(day, j, waits, kid, by); if (t > 0) return t;
  return spendNight(day, j, work, waits, -t);
}
function spendNight(day: Day, j: number, work: number, waits: number, ready: number): number {
  const o = j * WIDE, R = day.rec;
  const tied = R[o + T_WHY] === NO_PILOT;
  const stop = STOP_FROM[R[o + (tied && R[o + T_RUN1] ? T_HOP2 : T_HOP1)] - 1];
  const bed = YARD_SIDE[work] ? AT.office : AT.shelter;
  const lost = tied ? day.byId[R[o + T_MISSED] - 1]!.at : 0;
  const over = Math.max(hm(21, 20), 10 + Math.max(ready, lost));
  if (lost) put(ready, lost, stop, DO.waiting, waits);
  put(Math.max(ready, lost), over, stop, DO.waiting, waits, R[o + T_MISSED] ? 100 + R[o + T_MISSED] : 1);
  put(steps(over, stop, bed, waits), DAY + UP_AT, bed, DO.sleeping, waits, YARD_SIDE[work] ? 3 : 23); return DAY;
}
function visit(s: State, day: Day, p: number, friend: number, d: number, from: number, at: number, by: number, waits: number, known: number): void {
  const D = s.days, r = rowAt(s, friend, known), h = r ? D.get(r, R_HOME) : 0; if (!h || at > by - 45) return;
  const to = s.homes.spot[h], hours = D.get(r, R_HOURS), end = hours >>> 11 & 4095, theirs = hours >>> 23 >> weekday(d) & 1;
  if (!day.near(from, to) || evening(s, friend, d) || theirs && (end > at - 40 && (hours & 2047) < by)) return;
  trip(day, from, to, at, Math.min(by, at + 80 + roll(70, s.seed, VISIT_AT, s.lot(p), d, 1)), DO.visiting, friend, 0, waits);
}
function child(s: State, day: Day, p: number, d: number, age: number, from: number, care: number, teacher: number, known: number): void {
  if (!term(d) || gapAt(s, p, d * DAY + hm(9), known)) return;
  const i = day.find(p, 0), w = day.foot(from, AT.school), walks = day.near(from, AT.school);
  if (i >= 0) { const there = wayOf(day, i, teacher); if (there < 0) { if (day.rec[i * WIDE + T_WHY] !== NO_BOAT) turned(day, i, from, teacher, care); return; } put(there, SCHOOL_OUT, AT.school, DO.school, teacher); } else if (!walks) return; else { steps(SCHOOL_IN - 6 - w, from, AT.school, teacher); put(SCHOOL_IN - 6, SCHOOL_OUT, AT.school, DO.school, teacher); }
  if (!walks) {
    const j = day.find(p, 1); if (j < 0) return;
    // When the last ferry has gone by then, somebody runs the children home.
    if (day.rec[j * WIDE + T_THERE] < 0 && day.way === BOATS) { const a = steps(SCHOOL_OUT + 5, AT.school, AT.landing, care) + 5; put(SCHOOL_OUT, SCHOOL_OUT + 5, AT.school, DO.out); put(a - 5, a, AT.landing, DO.waiting, care); put(a, a + LAUNCH_MINUTES, AT.launch, DO.commuting, care, 19); steps(a + LAUNCH_MINUTES, AT.yardPierHead, from, care); return; }
    put(SCHOOL_OUT, leaves(day, j), AT.school, DO.waiting, care); wayOf(day, j, care); return;
  }
  // Small ones are fetched, or wait at the club until somebody's boat is in.
  let z = SCHOOL_OUT + 4;
  if (age < 10 && care) {
    const r = rowAt(s, care, known), f = r ? fetched(s, day, care) : null; if (f) {
      z = f.leave; if (z > SCHOOL_OUT + 17) { put(SCHOOL_OUT, z, AT.hall, DO.school, f.who || care, 9); if (f.lost) put(Math.max(hm(18, 30), f.lost), z, AT.hall, DO.waiting, f.who || care, 17); }
      const o = z === SCHOOL_OUT + 4 && f.who === care ? outing(s, day, p, d, age, from, care, known) : null; if (o) { const to = LOTS[o.lot].spot; put(SCHOOL_OUT, z, AT.school, DO.waiting, care); put(steps(z, AT.school, to, care), o.z, to, DO.out, care, 24); steps(o.z, to, from, care); return; }
      const at = z > SCHOOL_OUT + 17 ? AT.hall : AT.school; if (at === AT.school) put(SCHOOL_OUT, z, at, DO.waiting, care); const in_ = wayBy(f.straight ? f.mode : FOOT, at, from, z, f.who || care); if (!f.who && !f.lost) { const cr = rowAt(s, care, known); put(in_, Math.max(in_, Math.min(bedAt(s, p, age, d), backAt(s, day, cr, care))), from, DO.home, care, 10); } return;
    }
  }
  if (age > 9 && age < 13) { const o = outing(s, day, p, d, age, from, care, known); if (o) { const to = LOTS[o.lot].spot; put(SCHOOL_OUT, z, AT.school, DO.out); put(steps(z, AT.school, to, care), o.z, to, DO.out, care, 24); steps(o.z, to, from, care); return; } }
  if (age > 12 && roll(100, s.seed, PLAY, s.lot(p), d) < 45) { const to = HANGOUTS[roll(HANGOUTS.length, s.seed, PLAY, s.lot(p), d, 2)], on = z + walk(AT.school, to), end = hm(17, 10) + roll(60, s.seed, PLAY, s.lot(p), d, 1); put(SCHOOL_OUT, z, AT.school, DO.out); steps(z, AT.school, to, care); put(on, end, to, DO.out, care); steps(end, to, from, care); return; }
  put(SCHOOL_OUT, z, AT.school, DO.waiting, care); steps(z, AT.school, from, care);
}

// ---- the watch list
interface Watch { spot: number; start: number; end: number; days: number }
const helm = (spot: number): boolean => spot === AT.wheelhouse || spot === AT.launch;
const watches: Watch[] = [
  ...CAST.flatMap(({ work: j }) => j?.firm === 'crossing' ? [{ spot: AT[j.spot], start: j.start, end: j.end, days: WEEKDAYS_ONLY }] : []),
  ...BOOKS.filter(([f]) => f === 'crossing').map(([, , spot, start, end, days]) => ({ spot: AT[spot], start, end, days })),
].filter(w => helm(w.spot) || w.spot === AT.ferry).sort((a, b) => a.start - b.start);

/** A vacancy or a known absence. Ask the other crew, once each, only if
 * they can walk down from home. Never promise somebody who needs to be on
 * the very boat they are meant to take out. Use dated routines throughout. */
function relief(s: State, day: Day): void {
  const d = day.d, midnight = d * DAY, known = midnight + DAWN;
  if (!s.relief || midnight < s.relief || day.way !== BOATS) return;
  const D = s.days, wd = weekday(d), missing = watches.filter(w => w.days >> wd & 1);
  // The late watch starts at two. At one there is still time for a
  // substitute to walk down. Leave earlier assignments where they were.
  const late = day.dispatch ? missing.find(w => w.spot === AT.launch && w.start === LAUNCH_CHANGE) : undefined;
  const back = late ? day.byId[LAUNCH]!.arr : 0;
  const sick = (p: number): number => gapAt(s, p, midnight + back - 1, midnight + hm(13));
  // A pilot can also leave town between the morning count and departure.
  // Check the dated household row, including for someone who later returned.
  const awayBy = (p: number, by: number): number => {
    const r = rowAt(s, p, midnight + by);
    return r && !D.get(r, R_HOME) ? D.get(r, R_FROM) : 0;
  };
  const left = (p: number, when: number): number => {
    for (let c = s.people.tale[p]; c; c = s.cast.get(c, 2)) {
      const e = s.cast.get(c, 1), t = s.events.get(e, 0);
      if (t < when) break;
      if (t === when && (s.kindOf(e) === KIND.left || s.kindOf(e) === KIND.died)) return e;
    }
    return 0;
  };
  let pilot = 0;
  const available: { p: number; spot: number; earliest: number; latest: number }[] = [];
  for (const p of routines(s).crew) {
    if (!missing.length) break;
    const r = rowAt(s, p, known);
    if (!r || (D.get(r, R_JOB) >>> 16 & 31) !== FIRM.crossing || !D.get(r, R_HOME)) continue;
    const spot = D.get(r, R_PLACE) & 63;
    if (!helm(spot) && spot !== AT.ferry) continue;
    const hours = D.get(r, R_HOURS), start = hours & 2047, end = hours >>> 11 & 4095, days = hours >>> 23 & 127;
    if (days >> wd & 1 && !(holiday(d) && days === WEEKDAYS_ONLY)) {
      const away = gapAt(s, p, midnight + start, known);
      if (away || day.never(p)) {
        if (away && late && spot === late.spot && start < late.end && end > late.start) day.pilotWhy = s.gaps.get(away, G_EVENT);
        continue;
      }
      // A shorter shift ordered for a scene still occupies the wheel.
      const at = missing.findIndex(w => w.spot === spot && start < w.end && end > w.start);
      if (at >= 0) {
        if (missing[at] === late) {
          const g = sick(p), away = awayBy(p, hm(13));
          if (g || away) { day.pilotWhy = g ? s.gaps.get(g, G_EVENT) : left(p, away); continue; }
          if (start <= day.dispatch && end >= back) pilot = p;
        }
        missing.splice(at, 1);
      }
      continue;
    }
    if (day.first[p] || D.get(r, R_CARE) || YARD_SIDE[s.homes.spot[D.get(r, R_HOME)]] || gapAt(s, p, known)) continue;
    // Leave ten hours between this watch and the one either side of it.
    const old = rowAt(s, p, known - DAY), yesterday = old ? D.get(old, R_HOURS) : 0;
    const earliest = yesterday >>> 23 >> weekday(d - 1) & 1 ? (yesterday >>> 11 & 4095) + hm(10) - DAY : 0;
    const latest = days >> weekday(d + 1) & 1 ? DAY + start - hm(10) : DAY;
    available.push({ p, spot, earliest, latest });
  }
  // A pilot standing in on the late launch cannot also cover the first
  // ferry next morning. Only reconstruct yesterday when that could arise.
  // No weekend watch runs that late, so this stops at the previous Sunday.
  let last: Day | undefined;
  const rested = (p: number, w: Watch): boolean => {
    if (!helm(w.spot) || w.start >= hm(9) || weekday(d - 1) > 4) return true;
    if (!last) { last = dayOn(s, d - 1); if (!last.dispatch) relief(s, last); }
    return (last.cover?.get(p)?.end ?? 0) + hm(10) <= DAY + w.start;
  };
  for (const w of missing) {
    const at = available.findIndex(a => helm(a.spot) === helm(w.spot) && a.earliest <= w.start && a.latest >= w.end && (w !== late || !sick(a.p) && !awayBy(a.p, hm(13))) && rested(a.p, w));
    if (at >= 0) {
      const p = available.splice(at, 1)[0].p;
      (day.cover ??= new Map()).set(p, w);
      if (w === late) pilot = p;
    }
  }
  if (day.dispatch) {
    const g = pilot && gapAt(s, pilot, midnight + day.dispatch);
    const gone = pilot && awayBy(pilot, day.dispatch);
    day.noPilot = !pilot || !!g || !!gone;
    if (pilot) day.pilotWhy = gone ? left(pilot, gone) : g ? s.gaps.get(g, G_EVENT) : 0;
  }
}

// ---- asking
export interface Snap { t: number; stamp: number; spot: Uint8Array; act: Uint8Array; since: Int32Array; until: Int32Array; who: Int32Array; say: Int32Array }
/** Answers questions about any minute. Keeps a few recent answers to hand; none of them are part of the town. */
export class Looker {
  private s: State;
  private days: Day[] = []; private stamps: number[] = [];
  private snaps: Snap[] = [];
  /** Raised whenever the town changes, so that guesses about tomorrow are made afresh. */
  stamp = 0;
  constructor(s: State) { this.s = s; }
  /** A day with the last-launch watch unresolved can still be
   * used later if no crew member got a new address, assignment or
   * absence. The weekday and passengers are fixed at four. */
  private watches = new WeakMap<Day, number[]>();
  private valid(i: number) {
    if (this.stamps[i] === -1) return true;
    const day = this.days[i], same = this.stamps[i] === this.stamp;
    if (same) {
      if (this.s.now > day.d * DAY + day.dispatch && this.watches.has(day)) this.stamps[i] = -1;
      return true;
    }
    const before = this.watches.get(day);
    if (!before) return false;
    const crew = routines(this.s).crew, P = this.s.people;
    if (day.first.length !== P.n + 1 || before.length !== 2 * crew.length) return false;
    for (let k = 0; k < crew.length; k++) {
      const p = crew[k];
      if (before[k * 2] !== P.row[p] || before[k * 2 + 1] !== P.gap[p]) return false;
    }
    this.stamps[i] = this.s.now > day.d * DAY + day.dispatch ? -1 : this.stamp;
    return true;
  }
  day(d: number): Day {
    const D = this.days, midnight = d * DAY;
    const settled = this.s.now > midnight + DAWN;
    for (let i = 0; i < D.length; i++) if (D[i].d === d && this.valid(i)) return D[i];
    let prior: Day | null = null;
    if (settled && BACK_TO === 2) {
      const previous = D.find((a, i) => a.d === d - 1 && this.valid(i) && this.stamps[i] === -1);
      prior = previous?.previous() ?? null;
      if (!prior) {
        const first = D.find((a, i) => a.d === d - 2 && this.valid(i) && this.stamps[i] === -1)?.firstNight();
        if (first) prior = new Day(this.s, d - 1, undefined, first);
      }
    }
    const made = prior ? new Day(this.s, d, undefined, prior) : dayOn(this.s, d);
    if (!made.dispatch) relief(this.s, made);
    for (let i = D.length - 1; i >= 0; i--) if (D[i].d === d) { D.splice(i, 1); this.stamps.splice(i, 1); }
    // A double shift, an absence or a departure may still change the
    // launch. Without that service the day is settled as usual at four.
    D.unshift(made);
    this.stamps.unshift(this.s.now > midnight + (made.dispatch || DAWN) ? -1 : this.stamp);
    if (settled && this.stamps[0] !== -1) {
      const P = this.s.people;
      this.watches.set(made, routines(this.s).crew.flatMap(p => [P.row[p], P.gap[p]]));
    }
    if (D.length > 10) { D.pop(); this.stamps.pop(); }
    return made;
  }
  /** Works out one person at one minute into slot `at` of the answer. */
  private place(p: number, t: number, o: Snap): void {
    const s = this.s, r = rowAt(s, p, t), home = r ? s.days.get(r, R_HOME) : 0;
    if (!home) {
      const left = r ? s.days.get(r, R_FROM) : 0;
      o.spot[p] = AT.station; o.act[p] = DO.gone; o.since[p] = left; o.until[p] = 2147483647; o.who[p] = 0; o.say[p] = 0; return;
    }
    const d = Math.floor(t / DAY), m = t - d * DAY; layOut(s, this, p, d, r, t);
    const i = stretchAt(m);
    let since = A[i], until = Z[i]; for (let k = i + 1; k < n; k++) { if (Z[k] <= m) { if (Z[k] > since) since = Z[k]; } else if (A[k] < until) until = A[k]; }
    let spot = SPOT[i]; if (TO[i] !== 255) { const way = trail(SPOT[i], TO[i]), long = Z[i] - A[i]; spot = way[Math.min(way.length - 1, Math.floor((m - A[i]) * way.length / Math.max(1, long)))]; }
    o.spot[p] = spot; o.act[p] = ACT[i]; o.since[p] = d * DAY + since; o.until[p] = d * DAY + until; o.who[p] = FOR[i]; o.say[p] = SAY[i];
  }
  private cached(t: number): Snap | undefined {
    // A settled minute can predate a new neighbour's entry in the
    // register. Rebuild it to include their absence before arrival.
    return this.snaps.find(x => x.t === t && x.act.length > this.s.people.n &&
      (x.stamp === this.stamp || x.stamp === -1));
  }
  /** Everybody at one minute. */
  at(t: number): Snap {
    const s = this.s, settled = t <= s.now, hit = this.cached(t); if (hit) return hit;
    const size = s.people.n + 1, o: Snap = { t, stamp: settled && s.now >= Math.floor(t / DAY) * DAY + DAWN + 1 && t < s.now ? -1 : this.stamp, spot: new Uint8Array(size), act: new Uint8Array(size), since: new Int32Array(size), until: new Int32Array(size), who: new Int32Array(size), say: new Int32Array(size) };
    for (let p = 1; p < size; p++) if (s.people.row[p]) this.place(p, t, o); else o.act[p] = DO.gone;
    this.snaps.unshift(o); if (this.snaps.length > 4) this.snaps.pop(); return o;
  }
  /** One person at one minute, without asking after everybody else: what they are doing, and 256 times where. */
  one(p: number, t: number): number {
    if (!this.s.people.row[p]) return DO.gone;
    const at = this.placeOne(p, t);
    return at.act[p] | at.spot[p] << 8;
  }
  private placeOne(p: number, t: number): Snap {
    const all = this.cached(t);
    if (all) return all;
    const size = this.s.people.n + 1; if (!this.spare || this.spare.act.length < size) this.spare = { t: 0, stamp: 0, spot: new Uint8Array(size + 200), act: new Uint8Array(size + 200), since: new Int32Array(size + 200), until: new Int32Array(size + 200), who: new Int32Array(size + 200), say: new Int32Array(size + 200) };
    this.place(p, t, this.spare);
    return this.spare;
  }
  private spare: Snap | null = null;
  /** Private addresses have a number above the town's public rooms. */
  static readonly HOUSE = 512;
  /** Which room could somebody have a conversation in? A district can
   * contain hundreds of kitchens. Use the address of the person being
   * visited. Two people in transit need not even be on the same bus. */
  conversation(p: number, t: number): number {
    if (!this.s.people.row[p]) return 0;
    const here = this.placeOne(p, t), act = here.act[p], spot = here.spot[p];
    if (act === DO.away || act === DO.gone || act === DO.sleeping || act === DO.commuting) return 0;
    const s = this.s, D = s.days;
    if (act === DO.home || act === DO.visiting || act === DO.caring) {
      const host = act === DO.home ? p : here.who[p] || p, r = rowAt(s, host, t);
      const home = r && D.get(r, R_HOME);
      return home ? home * Looker.HOUSE + spot + 1 : 0;
    }
    return spot + 1;
  }
  /** Whether somebody was in town at a minute, and not dead or gone. */
  there(p: number, t: number): boolean { const r = rowAt(this.s, p, t); return r > 0 && this.s.days.get(r, R_HOME) > 0; }
  view(o: Snap, p: number, t: number, most = 8): Whereabouts {
    const act = o.act[p], spot = o.spot[p], out: Whereabouts = { pid: p, spot: SPOT_IDS[spot], doing: DOINGS[act], since: o.since[p], until: o.until[p], with: [], expectedBy: 0 };
    if (act === DO.gone) return out;
    const exp = o.who[p]; if (exp && this.there(exp, t)) out.expectedBy = exp;
    const say = this.says(p, o.say[p], spot, t); if (say) out.note = say;
    out.with = this.company(o, p, t, most); return out;
  }
  private says(p: number, k: number, spot: number, t: number): string {
    if (k === STANDING_IN) return 'standing in for the other crew';
    if (k >= 1000) return hauntSays(this.s.seed, this.s.lot(p), k - 1000, t % DAY);
    if (k > 100) { const day = this.day(Math.floor(t / DAY)), r = day.byId[k - 101]; if (!r) return '';
      if (day.noPilot && (r.id === LAUNCH || r.id === LAUNCH_OVER)) return 'no pilot for the late launch';
      const h = Math.floor(r.at / 60) % 12 || 12, m = r.at % 60; return r.id >= CALLS ? 'no room in the boat' : r.hop > DOWN ? 'missed the bus around' : `missed the ${h}:${m < 10 ? '0' : ''}${m}${r.hop > BACK ? ' bus' : ''}`; }
    return k === ON_COURSE ? this.s.words.list[this.s.days.get(rowAt(this.s, p, t), R_JOB) & 0xffff] : SAYS[k];
  }
  /** Who was close enough to be with: the same rooms at home, the same bench or deck anywhere else. */
  private company(o: Snap, p: number, t: number, most: number): Pid[] {
    const s = this.s, D = s.days, act = o.act[p], spot = o.spot[p], near: [number, number][] = [], indoors = act === DO.sleeping || act === DO.home || act === DO.caring || act === DO.visiting;
    const mine = rowAt(s, p, t), home = D.get(mine, R_HOME), firm = D.get(mine, R_JOB) >>> 16 & 31;
    const table = act === DO.visiting || act === DO.caring ? (o.who[p] ? D.get(rowAt(s, o.who[p], t) || mine, R_HOME) : home) : home;
    if (indoors) {
      for (let r = s.homes.row[table]; r; r = D.get(r, R_HOMEPREV)) { const q = D.get(r, R_PID); if (q === p || D.get(r, R_FROM) > t || rowAt(s, q, t) !== r) continue; if (o.spot[q] === spot && (o.act[q] === DO.sleeping || o.act[q] === DO.home || o.act[q] === DO.caring) && !near.some(x => x[1] === q)) near.push([0, q]); }
      if (act !== DO.sleeping) for (let q = 1; q < o.act.length; q++) if (q !== p && (o.act[q] === DO.visiting || o.act[q] === DO.caring) && o.who[q] && o.spot[q] === spot && D.get(rowAt(s, o.who[q], t) || 0, R_HOME) === table && !near.some(x => x[1] === q)) near.push([1, q]);
    } else {
      for (let q = 1; q < o.act.length; q++) {
        if (q === p || o.spot[q] !== spot) continue; const a = o.act[q]; if (a === DO.gone || a === DO.sleeping || a === DO.home || a === DO.visiting || a === DO.caring) continue;
        const r = rowAt(s, q, t), f = D.get(r, R_JOB) >>> 16 & 31, same = D.get(r, R_HOME) === home; if (act === DO.working && !same && (a !== DO.working || f !== firm)) continue; if (act === DO.school && a !== DO.school && (a !== DO.working || spot !== AT.school)) continue;
        near.push([same ? 0 : f === firm && f !== NO_FIRM ? 1 : a === act ? 2 : 3, q]);
      }
      near.sort((x, y) => x[0] - y[0] || bits(s.seed, SEAT, s.lot(p), s.lot(x[1])) - bits(s.seed, SEAT, s.lot(p), s.lot(y[1])) || x[1] - y[1]);
    }
    return near.slice(0, most).map(x => x[1]);
  }
  whereabouts(p: number, t: number): Whereabouts { return this.view(this.at(t), p, t); }
  present(spot: SpotId, t: number, limit = 64): Whereabouts[] {
    const o = this.at(t), at = AT[spot], list: number[] = [], s = this.s;
    for (let p = 1; p < o.act.length; p++) if (o.spot[p] === at && o.act[p] !== DO.gone) list.push(p);
    // People you would see come first, people behind their own front doors last.
    const rank = (p: number) => o.act[p] === DO.sleeping ? 2 : o.act[p] === DO.home ? 1 : 0;
    list.sort((a, b) => rank(a) - rank(b) || bits(s.seed, SEAT, s.lot(a), at) - bits(s.seed, SEAT, s.lot(b), at) || a - b);
    return list.slice(0, limit).map(p => this.view(o, p, t, 4));
  }
  /** One person's whole day, for the inspector. */
  timeline(p: number, d: number): { from: number; until: number; spot: SpotId; doing: Whereabouts['doing']; expectedBy: Pid; note?: string }[] {
    const out: ReturnType<Looker['timeline']> = []; const one: Snap = { t: 0, stamp: 0, spot: new Uint8Array(p + 1), act: new Uint8Array(p + 1), since: new Int32Array(p + 1), until: new Int32Array(p + 1), who: new Int32Array(p + 1), say: new Int32Array(p + 1) };
    for (let t = d * DAY; t < (d + 1) * DAY; t++) {
      this.place(p, t, one); const last = out[out.length - 1], spot = SPOT_IDS[one.spot[p]], doing = DOINGS[one.act[p]], note = this.says(p, one.say[p], one.spot[p], t);
      if (last && last.spot === spot && last.doing === doing && (last.note ?? '') === note) last.until = t + 1; else out.push({ from: t, until: t + 1, spot, doing, expectedBy: one.who[p], ...(note ? { note } : {}) });
    }
    return out;
  }
}
