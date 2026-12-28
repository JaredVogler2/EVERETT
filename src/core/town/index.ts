// Bellwether. More than two thousand people with somewhere to be.
//
//   Town.create(seed)      a town on the first morning
//   town.advance(to, 6000) live up to a minute, a few thousand wake-ups at a time
//   town.whereabouts(p, t) where somebody was, is, or by their own habits will be
//   town.tell(command)     what a scene does to them; may be refused
//
// The state is a handful of typed arrays (state.ts, store.ts). A diary of dated
// wake-ups moves it on, always in the same order. Nothing is drawn from a
// running generator, so looking is free and never changes what happens.
import type { Pid } from '../cast.ts';
import { DAY, START } from '../clock.ts';
import type { SpotId } from '../places.ts';
import { Works } from '../works/index.ts';
import { AT, SPOT_IDS, WAKE, WAKES } from './codes.ts';
import { tell } from './commands.ts';
import { dispatch, faces, late, missed, november, schooling, timetable } from './cross.ts';
import { Looker, nextCountDay, T_FROM, T_MISSED, T_NEED, T_THERE, T_TO, T_WAY, T_WHO, T_WHY, WIDE } from './day.ts';
import { create } from './gen.ts';
import { crowd, fabric, placeNo, row, view } from './fabric.ts';
import { alone, arrives, birth, die, fallIll, getWell, leaves, looks, ON_THEIR_OWN, review, split, together } from './life.ts';
import { evict, rentDue, repay } from './money.ts';
import { due } from './orders.ts';
import { readRow, R_PREV } from './plan.ts';
import { State } from './state.ts';
import type { Packed } from './state.ts';
import { playground } from './play.ts';
import { counter } from './shops.ts';
import { changeWatches } from './migrate.ts';
import { changedTimetable, lapsed, rumour } from './talk.ts';
import { Apart } from './apart.ts';
import { because, decisions, history, led, reel, stood, whose } from './trace.ts';
import { CALLS, RUNS, STOP_FROM } from './travel.ts';
import type { Application, Because, Belief, Census, Chosen, Fabric, Fact, Frame, History, HomeView, Led, PersonView, PlaceView, Plate, Promised, Sailing, Stood, Stretch, TownApi, TownCommand, TownEvent, TownEventKind, TownReply, Whereabouts } from './types.ts';
import * as see from './views.ts';
import { ballot } from './hands.ts';
import { words } from './ties.ts';
import { calls } from './walls.ts';
import { applies, begin, books, choose, courses, enrol, qualify, recruit, reopen } from './work.ts';
import { newMonth, pay, sample, week } from './year.ts';

/** Living residents on the first morning. */
export const RESIDENTS = 2130, FIXTURE = 240;

/** A line of the diary whose plans have changed since it was written means nothing. */
function stale(s: State, what: number, who: number, arg: number, rev: number): boolean {
  const P = s.people;
  switch (what) {
    case WAKE.review: case WAKE.ill: case WAKE.well: case WAKE.die: case WAKE.birth: return rev !== P.rBody[who];
    case WAKE.rent: case WAKE.evict: return rev !== s.houses.rRent[who];
    case WAKE.couple: return rev !== P.rHeart[who] || arg < 0 && (P.partner[who] !== -arg || P.house[who] === P.house[-arg]);
    case WAKE.home: case WAKE.part: return rev !== P.rHeart[who];
    case WAKE.leave: return rev !== (arg < 3 ? P.rWork[who] : P.rBody[who]);
    case WAKE.hire: return rev !== s.posts.rev[who];
    case WAKE.reopen: return rev !== s.worksRev;
  }
  return false;
}
type Line = (s: State, who: number, arg: number, rev: number) => void;
/** What each kind of line has somebody do. A table, so that each of them warms up by itself and a new town is quicker off the mark. Made when it is first wanted, because these files know one another. */
const doing = (): Record<number, Line> => ({
  [WAKE.review]: (s, who) => review(s, who),
  [WAKE.month]: (s, who) => newMonth(s, who),
  [WAKE.week]: (s) => week(s),
  [WAKE.payday]: (s, who) => pay(s, who),
  [WAKE.sample]: (s, who) => sample(s, who),
  [WAKE.faces]: (s) => faces(s),
  [WAKE.dispatch]: (s, slot) => dispatch(s, slot),
  [WAKE.november]: (s) => november(s),
  [WAKE.timetable]: (s, who, arg) => timetable(s, arg, who),
  [WAKE.missed]: (s, who, arg, notice) => missed(s, who, arg, notice),
  [WAKE.late]: (s, who, arg, rev) => late(s, who, arg, rev),
  [WAKE.rent]: (s, who) => rentDue(s, who),
  [WAKE.evict]: (s, who) => evict(s, who),
  [WAKE.ill]: (s, who, arg) => fallIll(s, who, arg),
  [WAKE.well]: (s, who, arg) => getWell(s, who, arg),
  [WAKE.die]: (s, who) => { if (!s.stays(who)) die(s, who); },
  [WAKE.birth]: (s, who, arg) => birth(s, who, arg),
  [WAKE.hire]: (s, who) => recruit(s, who),
  [WAKE.start]: (s, who, arg) => begin(s, who, arg),
  [WAKE.answer]: (s, who) => choose(s, who),
  [WAKE.qualify]: (s, who, arg) => qualify(s, who, arg),
  [WAKE.courses]: (s) => { courses(s); schooling(s); },
  [WAKE.apply]: (s, who, arg) => { if (arg === ON_THEIR_OWN) alone(s, who); else applies(s, who, arg); },
  [WAKE.enrol]: (s, who) => enrol(s, who),
  [WAKE.words]: (s, who, arg) => words(s, who, arg),
  [WAKE.books]: (s, who) => books(s, who),
  [WAKE.reopen]: (s) => reopen(s),
  [WAKE.leave]: (s, who, arg) => leaves(s, who, arg),
  [WAKE.home]: (s, who, arg) => looks(s, who, arg),
  [WAKE.couple]: (s, who, arg) => together(s, who, arg),
  [WAKE.part]: (s, who, arg) => split(s, who, arg),
  [WAKE.arrive]: (s, who) => arrives(s, who),
  [WAKE.rumour]: (s, who, arg) => rumour(s, who, arg),
  [WAKE.plan]: (s, who) => due(s, who),
  [WAKE.walls]: (s, who, arg, rev) => calls(s, who, arg, rev),
  [WAKE.shop]: (s, who, arg, rev) => counter(s, who, arg, rev),
  [WAKE.play]: (s, who, arg, rev) => playground(s, who, arg, rev),
  [WAKE.vote]: (s) => ballot(s),
  [WAKE.vow]: (s, who) => { if (s.vows.cents[who]) repay(s, who); else lapsed(s, who); },
});
let does: Record<number, Line> | null = null;
/** One line of the diary comes due. */
function wake(s: State, i: number): void {
  const D = s.diary, what = D.what[i], who = D.who[i], arg = D.arg[i], rev = D.rev[i], t = D.time(i); if (t > s.now) s.now = t; s.fresh = s.events.n; D.take(); if (stale(s, what, who, arg, rev)) return;
  (does ??= doing())[what](s, who, arg, rev);
}

export class Town implements TownApi {
  private s: State;
  private look: Looker;
  constructor(s: State) { this.s = s; this.look = new Looker(s); }
  static create(seed: number, o: { residents?: number } = {}): Town { return new Town(create(seed | 0, Math.max(120, o.residents ?? RESIDENTS))); }
  static unpack(packed: object): Town { return new Town(State.open(packed as Packed, p => Works.unpack(p as ReturnType<Works['pack']>))); }
  get seed(): number { return this.s.seed; }
  get now(): number { return this.s.now; }
  get works(): Works { return this.s.works; }

  /** Lives up to minute `to`, or through `steps` wake-ups, whichever is sooner. True once it has arrived. */
  advance(to: number, steps = Infinity): boolean {
    const s = this.s, D = s.diary; if (!(to >= s.now)) return true; to = Math.floor(to);
    if (!s.relief && to > s.now && steps > 0) { changeWatches(s); this.look.stamp++; }
    let i = D.next(to); if (i) this.look.stamp++;
    // A rules 8 diary may still have missed boats queued by journey index.
    // Keep its existing counts, including this morning's if already made.
    if (to > s.now && (steps > 0 || !i)) {
      if (!s.schoolFrom) s.schoolFrom = nextCountDay(s.now);
      if (!s.boardFrom) s.boardFrom = nextCountDay(s.now);
      // A birthday or interrupted walk may already be in someone's
      // history. Let an imported day finish on its own timetable.
      if (!s.scheduleFrom) s.scheduleFrom = (Math.floor(s.now / DAY) + 1) * DAY;
      if (!s.dispatchFrom) s.dispatchFrom = (Math.floor(s.now / DAY) + 1) * DAY;
    }
    while (i) { if (steps-- <= 0) return false; wake(s, i); i = D.next(to); }
    if (to > s.now) { s.now = to; this.look.stamp++; } return true;
  }
  clone(): Town { return new Town(this.s.copy()); }
  pack(): Packed { return this.s.pack(); }
  digest(): string { return this.s.digest(); }
  tell(c: TownCommand): TownReply {
    const r = tell(this.s, c);
    // A hold revises even the timetable settled at four this morning.
    if (r.ok && c.k === 'held') { this.look = new Looker(this.s); changedTimetable(this.s); }
    else this.look.stamp++;
    return r;
  }

  person(id: Pid): PersonView | undefined { return see.person(this.s, id); }
  living(): Pid[] { return see.living(this.s); }
  whereabouts(id: Pid, t: number): Whereabouts { t = Math.floor(t); return id > 0 && id <= this.s.people.n && this.s.people.row[id] ? this.look.whereabouts(id, t) : { pid: id, spot: 'station', doing: 'gone', since: 0, until: 2147483647, with: [], expectedBy: 0 }; }
  present(spot: SpotId, t: number, limit?: number): Whereabouts[] { return this.look.present(spot, Math.floor(t), limit); }
  events(q?: { since?: number; until?: number; who?: Pid; kinds?: TownEventKind[]; limit?: number }): TownEvent[] { return see.events(this.s, q); }
  event(id: number): TownEvent | undefined { return see.event(this.s, id); }
  beliefs(id: Pid): Belief[] { return see.beliefs(this.s, id); }
  sailings(): Sailing[] { return see.sailings(this.s); }
  census(): Census { return see.census(this.s); }

  // ---- a little more, for the story and for the tools
  fact(id: number): Fact | undefined { return see.fact(this.s, id); }
  promise(id: number): Promised | undefined { return see.promised(this.s, id); }
  applications(q?: { who?: Pid; since?: number; limit?: number }): Application[] { return see.applications(this.s, q); }
  homes(q: { vacant?: boolean } = {}): HomeView[] { const B = this.s.homes, out: HomeView[] = []; for (let h = 1; h <= B.n; h++) if (q.vacant === undefined || q.vacant === !B.house[h]) out.push(see.home(this.s, h)!); return out; }
  /** The town as a place, at any minute up to now. See fabric.ts. */
  fabric(t = this.s.now): Fabric { return fabric(this.s, this.look, this.then(t)); }
  place(id: string, t = this.s.now): PlaceView | undefined { const n = placeNo(this.s, id); return n ? view(this.s, n, crowd(this.s, this.look, this.then(t), true, n)) : undefined; }
  street(spot: SpotId, t = this.s.now, most = 64): PlaceView[] { return row(this.s, this.look, AT[spot], this.then(t), most); }
  /** One person, at any minute up to now. `lot` is what somebody goes by in every history of this town, whatever their number is there, and `whose` finds them by it. */
  stood(who: Pid, t = this.s.now): Stood | undefined { return stood(this.s, who, this.then(t)); }
  lot(who: Pid): number { return who > 0 && who <= this.s.people.n ? this.s.lot(who) : 0; }
  whose(lot: number): Pid | 0 { return whose(this.s, lot); }
  /** Why, and what came of it. See trace.ts. */
  because(what: number | string, o: { to?: string; most?: number; t?: number } = {}): Because { const e = typeof what === 'number' ? what : this.place(what, o.t)?.event; return because(this.s, e ?? -1, o); }
  led(from: number | string, most?: number): Led | undefined { return led(this.s, typeof from === 'number' ? from : decisions(this.s).filter(c => c.key === from).at(-1)?.event ?? 0, most); }
  history(id: string, o?: { since?: number; until?: number; most?: number }): History | undefined { const n = placeNo(this.s, id); return n ? history(this.s, n, o) : undefined; }
  reel(id: string, o?: { from?: number; to?: number; step?: number; most?: number; pages?: number }): Frame[] { const n = placeNo(this.s, id); return n ? reel(this.s, this.look, n, o) : []; }
  chosen(): Chosen[] { return decisions(this.s); }
  /** This history beside another one of the same town. See apart.ts. */
  apart(other: Town): Apart { return new Apart(this.s, other.s); }
  private then(t: number): number { return Math.max(START, Math.min(this.s.now, Math.floor(t))); }
  /** Somebody's whole day, as far as it is known now. */
  day(id: Pid, t: number): Stretch[] { return this.s.people.row[id] ? this.look.timeline(id, Math.floor(t / DAY)) : []; }
  /** Every journey made on a day, and how it went. */
  journeys(t: number): { who: Pid; way: 'out' | 'home'; from: SpotId; to: SpotId; need: number; there: number; missed: number; why: string }[] {
    const day = this.look.day(Math.floor(t / DAY)), R = day.rec, out = []; for (let i = 0; i < day.n; i++) { const o = i * WIDE; out.push({ who: R[o + T_WHO], way: R[o + T_WAY] ? 'home' as const : 'out' as const, from: SPOT_IDS[R[o + T_FROM]], to: SPOT_IDS[R[o + T_TO]], need: R[o + T_NEED], there: R[o + T_THERE], missed: R[o + T_MISSED] ? day.byId[R[o + T_MISSED] - 1]!.at : 0, why: ['', 'came late', 'no seat', 'kept', 'no boat', 'no pilot'][R[o + T_WHY]] }); } return out;
  }
  /** Every boat and bus of a day, with who got on and who did not. */
  runs(t: number): { id: number; from: SpotId; at: number; arrives: number; seats: number; riders: number; left: number }[] { const day = this.look.day(Math.floor(t / DAY)); return [...day.list, ...day.called].map(r => ({ id: r.id, from: SPOT_IDS[STOP_FROM[r.hop]], at: r.at, arrives: r.arr, seats: r.seats, riders: r.id < RUNS ? day.riders[r.id] : day.rowed[r.id - CALLS], left: r.id < RUNS ? day.left[r.id] : 0 })).sort((a, b) => a.at - b.at || a.id - b.id); }
  /** The routines somebody has had, newest first. */
  routines(id: Pid) { const s = this.s, out: ReturnType<typeof readRow>[] = []; for (let r = s.people.row[id] ?? 0; r; r = s.days.get(r, R_PREV)) out.push(readRow(s, r)); return out; }
  /** What somebody has on their mind right now. */
  plate(id: Pid): Plate | undefined { return see.plate(this.s, id); }
  bridges(): Pid[] { return see.bridges(this.s); }
  solitary(): Pid[] { return see.solitary(this.s); }
  money() { return see.money(this.s); }
  /** What is due next. */
  queue(limit = 40): { t: number; what: string; who: number; arg: number; rev: number; stale: boolean }[] { return this.s.diary.list().slice(0, limit).map(d => ({ t: d.t, what: WAKES[d.what - 1], who: d.who, arg: d.arg, rev: d.rev, stale: stale(this.s, d.what, d.who, d.arg, d.rev) })); }
  stats() { const s = this.s, b = s.bytes; return { done: s.diary.done, pending: s.diary.pending, deepest: s.diary.deepest, events: s.events.n, rows: s.days.n, gaps: s.gaps.n, facts: s.facts.n, applications: s.asks.n, promises: s.vows.n, words: s.words.list.length, posts: s.posts.n, houses: s.houses.n, bytes: b.tables + b.logs + b.diary, ...b }; }
}
export type { Packed };
export type * from './types.ts';
