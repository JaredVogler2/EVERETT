// What the rest of the game may ask of the town, and what it may do to it.
import type { Firm, Pid, Pronoun, Skill } from '../cast.ts';
import type { SpotId } from '../places.ts';
import type { WorksPolicy } from '../works/types.ts';

export interface HomeView { id: number; spot: SpotId; name: string; rent: number; owner: Pid | 0; rooms: number }
export interface JobView { firm: Firm; role: string; spot: SpotId; start: number; end: number; wage: number; since: number; apprentice: boolean }
export type TieKind = 'partner' | 'parent' | 'child' | 'sibling' | 'housemate' | 'friend' | 'colleague' | 'neighbour' | 'rival' | 'acquaintance';
/** How `from` holds `to`. The other side keeps its own account. */
export interface Tie { to: Pid; kind: TieKind; trust: number; warmth: number; strain: number; met: number }   // each 0..100, met is an absolute minute
export interface Whereabouts { pid: Pid; spot: SpotId; doing: 'sleeping' | 'home' | 'working' | 'commuting' | 'school' | 'caring' | 'shopping' | 'visiting' | 'out' | 'waiting' | 'away' | 'gone'; since: number; until: number; with: Pid[]; expectedBy: Pid | 0; note?: string }
export type TownEventKind =
  | 'born' | 'died' | 'arrived' | 'left' | 'moved' | 'evicted' | 'partnered' | 'parted' | 'hired' | 'quit' | 'letgo' | 'retired' | 'applied' | 'accepted' | 'refused' | 'qualified' | 'ill' | 'well'
  | 'missed' | 'late' | 'rentshort' | 'promised' | 'kept' | 'broken' | 'gave' | 'told' | 'met' | 'fellout' | 'madeup' | 'closed' | 'opened' | 'review' | 'timetable' | 'policy' | 'works' | 'played';
/** Something that happened. `why` lists earlier event ids that directly caused it. */
export interface TownEvent { id: number; t: number; kind: TownEventKind; who: Pid[]; spot?: SpotId; n?: number; note?: string; why: number[] }
export interface Memory { event: number; t: number; tone: number; with: Pid }      // tone -100..100
export interface Belief { fact: number; value: number; sure: number; from: Pid | 0; root: number; t: number }   // from 0 means they saw it; root is the event the account goes back to
export interface PersonView {
  id: Pid; first: string; last: string; pron: Pronoun; age: number; born: number; died?: number; left?: number;
  home: HomeView | null; household: Pid[]; job: JobView | null; skills: Skill[]; temper: [number, number, number, number, number]; car: boolean;
  /** Household money in cents and this month's shortfall. */
  cash: number; short: number; health: number;
  want: { kind: 'rest' | 'work' | 'better' | 'train' | 'move' | 'mend' | 'care' | 'company' | 'leave'; about: Pid | 0; spot?: SpotId };
  ties: Tie[]; memories: Memory[];
}
export interface Sailing { from: SpotId; at: number; seats: number; days: 'week' | 'all'; running: boolean; /** average riders over the last quarter */ riders: number }
/** Orders from played scenes. Each is checked, journalled and can be refused. */
export type TownCommand =
  | { k: 'works'; set: Partial<WorksPolicy>; by: Pid }
  | { k: 'loan'; cents: number; by: Pid }
  | { k: 'promise'; from: Pid; to: Pid; what: string; due: number }
  | { k: 'settle'; promise: number; kept: boolean }
  | { k: 'tell'; from: Pid; to: Pid; fact: number; sure?: number }
  | { k: 'fact'; subject: Pid; what: string; value: number; seenBy: Pid[] }
  | { k: 'feel'; who: Pid; about: Pid; trust?: number; warmth?: number; strain?: number }
  | { k: 'late'; who: Pid; minutes: number; why?: string } | { k: 'absent'; who: Pid; until: number; at: SpotId }
  | { k: 'hire'; who: Pid; firm: Firm; role: string; start: number; end: number; spot: SpotId; wage: number; apprentice?: boolean } | { k: 'quit'; who: Pid } | { k: 'retire'; who: Pid }
  | { k: 'die'; who: Pid; spot: SpotId } | { k: 'leave'; who: Pid } | { k: 'house'; who: Pid; home: number }
  | { k: 'cash'; who: Pid; cents: number; note: string }
  | { k: 'evidence'; crossing: 'counted' | 'left behind' | 'late' | 'petition'; n: number; by: Pid }
  | { k: 'sailing'; at: number; running: boolean; by: Pid }
  /** What there is for getting over the Cut from now on. `nights` is how many nights a week somebody answers the small boat after eight, 0 to 7, and only means anything with 'call'. */
  | { k: 'crossing'; way: CrossingWay; nights?: number; by: Pid }
  /** Until that minute nothing but a scene kills them or takes them out of Bellwether, and nobody they would have to go with goes either. */
  | { k: 'stay'; who: Pid; until: number }
  | { k: 'remember'; who: Pid; with: Pid; tone: number; note: string };
export type CrossingWay = 'boats' | 'bridge' | 'call' | 'none';
export type TownReply = { ok: true; event: number; id?: number } | { ok: false; why: string };
export interface Census { t: number; living: number; everLived: number; households: number; homes: number; vacant: number; working: number; seeking: number; children: number; retired: number; carless: number; meanTies: number; bridges: number; solitary: number; events: number; pending: number; worksOpen: boolean; /** Ferry and launch departures that run. None unless the crossing is 'boats'. */ sailings: number; crossing: CrossingWay; short: number }

/** Something true, whoever does or does not know it. `root` is the event it is about. */
export interface Fact { id: number; subject: Pid; what: string; value: number; root: number; t: number; weight: number }
export interface Promised { id: number; from: Pid; to: Pid; what: string; made: number; due: number; state: 'open' | 'kept' | 'broken' | 'forgiven'; event: number; answer?: number }
/** Asking to be taught a trade. `why` is what the answer said. */
export interface Application { id: number; who: Pid; firm: Firm; trade: Skill; t: number; state: 'waiting' | 'accepted' | 'refused' | 'withdrawn'; event: number; decided?: number; why?: string; answer?: number }
/** One stretch of somebody's day. */
export interface Stretch { from: number; until: number; spot: SpotId; doing: Whereabouts['doing']; expectedBy: Pid | 0; note?: string }
/** What one person has on their mind right now. It is only what the town really holds, so most lists are empty most of the time. */
export interface Plate {
  /** Promises still open, by them and to them. */
  promises: Promised[];
  /** Work they have said yes to and not begun; `from` is the first day. People here answer on the spot, so an offer is never left open and there is no list of those. */
  starting?: { firm: Firm; role: string; spot: SpotId; start: number; end: number; wage: number; from: number };
  /** Asked to be taught a trade and not heard back. */
  applied: Application[];
  /** Cents behind on the rent. */
  short: number;
  /** In bed or at the clinic, in this household, themselves included. */
  ill: Pid[];
  /** The day they mean to leave Bellwether, or somebody they would go with does. Things can still change their mind. */
  leaving?: { t: number; why: string };
  /** What they have been told in the last sixty days. A story here gets less certain as it travels, never different: `true` is false only when the thing has changed since. */
  heard: { belief: Belief; true: boolean }[];
  /** The last thirty days of anybody they have a tie to, newest first, twelve at most. Not what they were part of themselves, and not who said what to whom. */
  news: TownEvent[];
}

export interface TownApi {
  readonly seed: number; readonly now: number;
  advance(to: number, steps?: number): boolean;
  clone(): TownApi;
  person(id: Pid): PersonView | undefined;
  living(): Pid[];
  whereabouts(id: Pid, t: number): Whereabouts;
  present(spot: SpotId, t: number, limit?: number): Whereabouts[];
  events(q?: { since?: number; until?: number; who?: Pid; kinds?: TownEventKind[]; limit?: number }): TownEvent[];
  event(id: number): TownEvent | undefined;
  beliefs(id: Pid): Belief[];
  sailings(): Sailing[];
  tell(c: TownCommand): TownReply;
  census(): Census;
  digest(): string;
  pack(): object;
  fact?(id: number): Fact | undefined;
  promise?(id: number): Promised | undefined;
  applications?(q?: { who?: Pid; since?: number; limit?: number }): Application[];
  homes?(q?: { vacant?: boolean }): HomeView[];
  day?(id: Pid, t: number): Stretch[];
  plate?(id: Pid): Plate | undefined;
}
