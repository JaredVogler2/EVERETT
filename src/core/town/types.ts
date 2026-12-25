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
  | { k: 'remember'; who: Pid; with: Pid; tone: number; note: string };
export type TownReply = { ok: true; event: number; id?: number } | { ok: false; why: string };
export interface Census { t: number; living: number; everLived: number; households: number; homes: number; vacant: number; working: number; seeking: number; children: number; retired: number; carless: number; meanTies: number; bridges: number; solitary: number; events: number; pending: number; worksOpen: boolean; sailings: number; short: number }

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
}
